#!/usr/bin/env python3.13
"""
扫描 scraped_products/ 和 public/products/ 下所有图片：
1. 用 macOS Vision 定位中文字符区域（包围盒）
2. 用 OpenCV inpainting 把文字区域修复为背景
3. 覆盖保存（原地修改）
"""
import cv2
import numpy as np
import objc
import Vision
from pathlib import Path
from PIL import Image

SCRAPED = Path(__file__).parent / "scraped_products"
PUBLIC  = Path(__file__).parent / "public" / "products"

# 包围盒 padding 比例（扩大一点，盖住文字阴影/边缘）
BOX_PADDING = 0.008
# inpainting 半径（像素）
INPAINT_RADIUS = 5


def detect_chinese_boxes(img_path: Path) -> list[tuple]:
    """
    用 macOS Vision 检测中文文字区域。
    返回列表：[(x, y, w, h), ...]  像素坐标，原点左上角
    """
    with open(img_path, "rb") as f:
        raw = f.read()
    ns_data = objc.lookUpClass("NSData").dataWithBytes_length_(raw, len(raw))

    req = Vision.VNRecognizeTextRequest.alloc().init()
    req.setRecognitionLanguages_(["zh-Hans", "zh-Hant", "en-US"])
    req.setRecognitionLevel_(Vision.VNRequestTextRecognitionLevelAccurate)
    req.setUsesLanguageCorrection_(False)
    req.setMinimumTextHeight_(0.005)

    handler = Vision.VNImageRequestHandler.alloc().initWithData_options_(ns_data, None)
    ok, _ = handler.performRequests_error_([req], None)
    if not ok:
        return []

    with Image.open(img_path) as im:
        img_w, img_h = im.size

    boxes = []
    for obs in req.results() or []:
        text = obs.topCandidates_(1)[0].string()
        # 只处理含中文的识别区域
        if not any("一" <= c <= "鿿" for c in text):
            continue

        # Vision 包围盒：归一化坐标，原点在图片左下角
        b = obs.boundingBox()
        nx, ny = b.origin.x, b.origin.y
        nw, nh = b.size.width, b.size.height

        # 加 padding
        nx = max(0.0, nx - BOX_PADDING)
        ny = max(0.0, ny - BOX_PADDING)
        nw = min(1.0 - nx, nw + 2 * BOX_PADDING)
        nh = min(1.0 - ny, nh + 2 * BOX_PADDING)

        # 转为像素坐标（翻转 Y 轴：Vision 原点在左下，图像原点在左上）
        px = int(nx * img_w)
        py = int((1.0 - ny - nh) * img_h)   # 翻转
        pw = int(nw * img_w)
        ph = int(nh * img_h)

        # 边界裁剪
        px = max(0, px); py = max(0, py)
        pw = min(pw, img_w - px)
        ph = min(ph, img_h - py)

        if pw > 2 and ph > 2:
            boxes.append((px, py, pw, ph, text))

    return boxes


def remove_text_inpaint(img_path: Path, boxes: list) -> bool:
    """
    用 OpenCV inpainting 把 boxes 区域的文字修复掉。
    返回 True 表示处理并保存了文件。
    """
    img = cv2.imread(str(img_path))
    if img is None:
        return False

    h, w = img.shape[:2]
    mask = np.zeros((h, w), dtype=np.uint8)

    for (px, py, pw, ph, _) in boxes:
        mask[py : py + ph, px : px + pw] = 255

    # Telea inpainting — 效果最好的快速修复算法
    result = cv2.inpaint(img, mask, INPAINT_RADIUS, cv2.INPAINT_TELEA)
    cv2.imwrite(str(img_path), result, [cv2.IMWRITE_JPEG_QUALITY, 95])
    return True


def process_image(img_path: Path) -> dict:
    boxes = detect_chinese_boxes(img_path)
    if not boxes:
        return {"status": "clean", "removed": 0}

    texts = [b[4] for b in boxes]
    ok = remove_text_inpaint(img_path, boxes)
    return {
        "status": "processed" if ok else "error",
        "removed": len(boxes),
        "texts": texts,
    }


def main():
    # 收集所有要处理的图片
    all_images = (
        list(SCRAPED.rglob("images/*.jpg"))
        + list(PUBLIC.glob("*.jpg"))
        + list(PUBLIC.glob("*.png"))
    )
    all_images = sorted(set(all_images))
    print(f"共 {len(all_images)} 张图片待扫描\n")

    total_processed = 0
    total_regions   = 0

    for img in all_images:
        result = process_image(img)
        if result["status"] == "processed":
            total_processed += 1
            total_regions   += result["removed"]
            rel = str(img.relative_to(img.parents[4]) if "scraped" in str(img) else img.name)
            sample = " | ".join(result["texts"][:3])[:60]
            print(f"  ✓ {rel[-55:]:55s}  删除 {result['removed']} 处:  {sample}")

    print(f"\n{'='*60}")
    print(f"完成：{total_processed} 张图片处理完毕，共删除 {total_regions} 处中文文字区域")
    print(f"未含中文的 {len(all_images) - total_processed} 张图片保持不变")


if __name__ == "__main__":
    main()

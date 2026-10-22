#!/usr/bin/env python3.13
"""
针对性修复：
1. scraped_products/689838924566/images — 删除所有图片左上角品牌 logo + 右下角 SEXY/HOT SELL 文字
2. 四张具体图片 — 删除残留英文品牌/标签文字
3. 561811915608/image_05.jpg 和 878215944129/image_06.jpg — 用局部放大检测再处理
"""
import cv2
import numpy as np
import objc
import Vision
from pathlib import Path

BASE = Path(__file__).parent
SCRAPED = BASE / "scraped_products"
INPAINT_R = 7   # 修复半径


# ── 通用工具 ────────────────────────────────────────────────────────────────

def inpaint_regions(img_path: Path, regions: list[tuple[int,int,int,int]], padding=4):
    """regions: [(x,y,w,h), ...]  像素坐标，直接修复到原图。"""
    img = cv2.imread(str(img_path))
    if img is None:
        return
    H, W = img.shape[:2]
    mask = np.zeros((H, W), np.uint8)
    for (x, y, w, h) in regions:
        x1 = max(0, x - padding)
        y1 = max(0, y - padding)
        x2 = min(W, x + w + padding)
        y2 = min(H, y + h + padding)
        mask[y1:y2, x1:x2] = 255
    result = cv2.inpaint(img, mask, INPAINT_R, cv2.INPAINT_TELEA)
    cv2.imwrite(str(img_path), result, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(f"    ✓ {img_path.name}  修复 {len(regions)} 处")


def vision_detect_all(img_path: Path, min_h=0.003):
    """Vision 检测所有文字（中英文），返回像素坐标包围盒列表。"""
    with open(img_path, "rb") as f:
        raw = f.read()
    ns_data = objc.lookUpClass("NSData").dataWithBytes_length_(raw, len(raw))
    req = Vision.VNRecognizeTextRequest.alloc().init()
    req.setRecognitionLanguages_(["zh-Hans", "zh-Hant", "en-US"])
    req.setRecognitionLevel_(Vision.VNRequestTextRecognitionLevelAccurate)
    req.setUsesLanguageCorrection_(False)
    req.setMinimumTextHeight_(min_h)
    handler = Vision.VNImageRequestHandler.alloc().initWithData_options_(ns_data, None)
    handler.performRequests_error_([req], None)

    img_cv = cv2.imread(str(img_path))
    H, W = img_cv.shape[:2]
    boxes = []
    for obs in req.results() or []:
        text = obs.topCandidates_(1)[0].string()
        b = obs.boundingBox()
        px = int(b.origin.x * W)
        py = int((1.0 - b.origin.y - b.size.height) * H)
        pw = int(b.size.width * W)
        ph = int(b.size.height * H)
        boxes.append((px, py, pw, ph, text))
    return boxes


def vision_on_scaled_crop(img_path: Path, cx, cy, cw, ch, scale=3):
    """Vision 对放大后的局部截图检测，返回相对于原图的像素坐标。"""
    img = cv2.imread(str(img_path))
    crop = img[cy:cy+ch, cx:cx+cw]
    scaled = cv2.resize(crop, (cw*scale, ch*scale), interpolation=cv2.INTER_CUBIC)
    _, buf = cv2.imencode(".jpg", scaled, [cv2.IMWRITE_JPEG_QUALITY, 95])
    ns_data = objc.lookUpClass("NSData").dataWithBytes_length_(buf.tobytes(), len(buf.tobytes()))
    req = Vision.VNRecognizeTextRequest.alloc().init()
    req.setRecognitionLanguages_(["zh-Hans", "zh-Hant", "en-US"])
    req.setRecognitionLevel_(Vision.VNRequestTextRecognitionLevelAccurate)
    req.setUsesLanguageCorrection_(False)
    req.setMinimumTextHeight_(0.008)
    handler = Vision.VNImageRequestHandler.alloc().initWithData_options_(ns_data, None)
    handler.performRequests_error_([req], None)

    SW, SH = cw * scale, ch * scale
    boxes = []
    for obs in req.results() or []:
        text = obs.topCandidates_(1)[0].string()
        b = obs.boundingBox()
        # 坐标映射回原图
        px = cx + int(b.origin.x * cw)
        py = cy + int((1.0 - b.origin.y - b.size.height) * ch)
        pw = int(b.size.width * cw)
        ph = int(b.size.height * ch)
        boxes.append((px, py, pw, ph, text))
    return boxes


# ══════════════════════════════════════════════════════════════════════════
# Part 1: 689838924566 — 左上角 logo + 右下角 SEXY/HOT SELL
# ══════════════════════════════════════════════════════════════════════════

def fix_689838924566():
    img_dir = SCRAPED / "689838924566" / "images"
    print("\n── 689838924566  (logo + 右下角文字) ─────────────────────────")

    for img_path in sorted(img_dir.glob("*.jpg")):
        img = cv2.imread(str(img_path))
        H, W = img.shape[:2]
        regions = []

        # ① 左上角 logo：固定区域，按比例计算
        #   在 800×800 上测量为 (0,0)→(280,180)，等比缩放
        logo_w = int(W * 0.35)
        logo_h = int(H * 0.225)
        regions.append((0, 0, logo_w, logo_h))

        # ② 右下角文字 (SEXY / HOT SELL / 店名等)：用放大+Vision 检测
        crop_x = int(W * 0.30)
        crop_y = int(H * 0.75)
        crop_w = W - crop_x
        crop_h = H - crop_y
        br_boxes = vision_on_scaled_crop(img_path, crop_x, crop_y, crop_w, crop_h, scale=3)
        for (px, py, pw, ph, text) in br_boxes:
            # 只删右下角 60%x75% 之外的文字
            if px > W * 0.30 and py > H * 0.60:
                regions.append((px, py, pw, ph))
                print(f"      BR: '{text}' at ({px},{py}) {pw}×{ph}")

        inpaint_regions(img_path, [(r[0], r[1], r[2], r[3]) for r in regions])


# ══════════════════════════════════════════════════════════════════════════
# Part 2: 四张具体图片
# ══════════════════════════════════════════════════════════════════════════

def fix_specific_images():
    print("\n── 四张具体图片 ───────────────────────────────────────────────")

    targets = [
        SCRAPED / "754879837336" / "images" / "image_02.jpg",   # EN brand label
        SCRAPED / "811386415847" / "images" / "image_07.jpg",   # "The Details."
        SCRAPED / "561811915608" / "images" / "image_05.jpg",   # 用局部放大检测
        SCRAPED / "878215944129" / "images" / "image_06.jpg",   # 用局部放大检测
    ]

    for img_path in targets:
        img = cv2.imread(str(img_path))
        H, W = img.shape[:2]

        # 先全图检测（低 min_height）
        boxes = vision_detect_all(img_path, min_h=0.002)

        if not boxes:
            # 全图无检测结果 → 分 4 块放大检测
            print(f"  {img_path.name}: 全图无检测，分块放大扫描...")
            all_boxes = []
            for (cx, cy, cw, ch) in [
                (0,      0,      W//2, H//2),
                (W//2,   0,      W//2, H//2),
                (0,      H//2,   W//2, H//2),
                (W//2,   H//2,   W//2, H//2),
            ]:
                all_boxes += vision_on_scaled_crop(img_path, cx, cy, cw, ch, scale=3)
            boxes = all_boxes

        if boxes:
            regions = [(px, py, pw, ph) for (px, py, pw, ph, _) in boxes]
            for px, py, pw, ph, text in boxes:
                print(f"      '{text}' at ({px},{py}) {pw}×{ph}")
            inpaint_regions(img_path, regions)
        else:
            print(f"  {img_path.name}: 未检测到任何文字，跳过")


# ══════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    fix_689838924566()
    fix_specific_images()
    print("\n✅ 全部修复完成")

#!/usr/bin/env python3.13
"""
对 scraped_products/ 下每个产品的 images/ 目录做去重：
- 用感知哈希（pHash）识别视觉内容相同的图片
- 同一组里只保留文件最大的（分辨率最高）
- 删除其余重复图片
- 同步更新 product.json 里的 local_images 列表
"""
import json
import os
from pathlib import Path
from collections import defaultdict

import imagehash
from PIL import Image

SCRAPED_DIR = Path(__file__).parent / "scraped_products"
HASH_THRESHOLD = 6   # 汉明距离 ≤ 6 视为"内容相同"（0=完全一致，越大越宽松）


def phash(path: Path):
    with Image.open(path) as img:
        return imagehash.phash(img, hash_size=16)


def group_duplicates(image_paths: list[Path]) -> list[list[Path]]:
    """把图片按感知哈希分组，同组 = 视觉内容相同。"""
    entries = []   # (path, hash, size)
    for p in image_paths:
        try:
            h = phash(p)
            entries.append((p, h, p.stat().st_size))
        except Exception as e:
            print(f"    ⚠ 跳过 {p.name}: {e}")

    # Union-Find 合并距离 ≤ threshold 的图片
    n = len(entries)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        parent[find(a)] = find(b)

    for i in range(n):
        for j in range(i + 1, n):
            if entries[i][1] - entries[j][1] <= HASH_THRESHOLD:
                union(i, j)

    groups = defaultdict(list)
    for i, (path, _, size) in enumerate(entries):
        groups[find(i)].append((path, size))

    return [paths for paths in groups.values()]


def process_product(product_dir: Path) -> dict:
    images_dir = product_dir / "images"
    json_path  = product_dir / "product.json"

    if not images_dir.exists():
        return {"kept": 0, "deleted": 0}

    all_images = sorted(images_dir.glob("*.jpg")) + sorted(images_dir.glob("*.png"))
    if not all_images:
        return {"kept": 0, "deleted": 0}

    groups = group_duplicates(all_images)

    to_delete: set[Path] = set()
    to_keep:   set[Path] = set()

    for group in groups:
        if len(group) == 1:
            to_keep.add(group[0][0])
            continue
        # 同组：只保留文件最大的
        group.sort(key=lambda x: x[1], reverse=True)   # 按 size 降序
        to_keep.add(group[0][0])
        for path, _ in group[1:]:
            to_delete.add(path)

    # 删除重复图片
    for path in to_delete:
        path.unlink()

    # 更新 product.json 里的 local_images（移除已删除的条目）
    if json_path.exists():
        with open(json_path, encoding="utf-8") as f:
            data = json.load(f)

        deleted_rel = {str(p.relative_to(SCRAPED_DIR.parent)) for p in to_delete}
        original_local = data.get("local_images", [])
        updated_local = [img for img in original_local if img not in deleted_rel]
        data["local_images"] = updated_local

        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    return {"kept": len(to_keep), "deleted": len(to_delete)}


def main():
    print(f"感知哈希去重（阈值 = {HASH_THRESHOLD}）\n")

    total_kept    = 0
    total_deleted = 0

    for product_dir in sorted(SCRAPED_DIR.iterdir()):
        if not product_dir.is_dir() or product_dir.name == "all_products.json":
            continue

        images_dir = product_dir / "images"
        before = len(list(images_dir.glob("*.jpg"))) if images_dir.exists() else 0

        result = process_product(product_dir)
        kept    = result["kept"]
        deleted = result["deleted"]
        total_kept    += kept
        total_deleted += deleted

        if deleted > 0:
            print(f"  {product_dir.name:15s}  {before:>3} → {kept:>3} 张  （删除 {deleted} 张重复）")
        else:
            print(f"  {product_dir.name:15s}  {before:>3} 张  无重复")

    # 重建 all_products.json
    combined = []
    for product_dir in sorted(SCRAPED_DIR.iterdir()):
        jf = product_dir / "product.json"
        if jf.exists():
            with open(jf, encoding="utf-8") as f:
                combined.append(json.load(f))
    with open(SCRAPED_DIR / "all_products.json", "w", encoding="utf-8") as f:
        json.dump(combined, f, ensure_ascii=False, indent=2)

    print(f"\n{'='*50}")
    print(f"完成：共保留 {total_kept} 张，删除 {total_deleted} 张重复图片")


if __name__ == "__main__":
    main()

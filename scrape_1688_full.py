#!/usr/bin/env python3.13
"""
Full 1688 scraper using AppleScript → Chrome (authenticated session).
Extracts all gallery+detail images, videos, title, price, SKU variants, description.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

OUT_DIR = Path(__file__).parent / "scraped_products"

PRODUCTS = [
    {"id": "947334375527",  "url": "https://detail.1688.com/offer/947334375527.html"},
    {"id": "561811915608",  "url": "https://detail.1688.com/offer/561811915608.html"},
    {"id": "948911567674",  "url": "https://detail.1688.com/offer/948911567674.html"},
    {"id": "689838924566",  "url": "https://detail.1688.com/offer/689838924566.html"},
    {"id": "717166167714",  "url": "https://detail.1688.com/offer/717166167714.html"},
    {"id": "979285084043",  "url": "https://detail.1688.com/offer/979285084043.html"},
    {"id": "722392130669",  "url": "https://detail.1688.com/offer/722392130669.html"},
    {"id": "651806044008",  "url": "https://detail.1688.com/offer/651806044008.html"},
    {"id": "600413187157",  "url": "https://detail.1688.com/offer/600413187157.html"},
    {"id": "794070665828",  "url": "https://detail.1688.com/offer/794070665828.html"},
    {"id": "977716397653",  "url": "https://detail.1688.com/offer/977716397653.html"},
    {"id": "817523343771",  "url": "https://detail.1688.com/offer/817523343771.html"},
    {"id": "811386415847",  "url": "https://detail.1688.com/offer/811386415847.html"},
    {"id": "1038081298214", "url": "https://detail.1688.com/offer/1038081298214.html"},
    {"id": "783186675953",  "url": "https://detail.1688.com/offer/783186675953.html"},
    {"id": "754879837336",  "url": "https://detail.1688.com/offer/754879837336.html"},
    {"id": "703954681866",  "url": "https://detail.1688.com/offer/703954681866.html"},
    {"id": "878215944129",  "url": "https://detail.1688.com/offer/878215944129.html"},
    {"id": "550081977962",  "url": "https://detail.1688.com/offer/550081977962.html"},
    {"id": "769155709928",  "url": "https://detail.1688.com/offer/769155709928.html"},
]

# JS that runs inside Chrome to extract all product data
# Returns a plain object (NOT JSON.stringify) — chrome_exec_js handles serialisation
EXTRACT_JS = r"""
(function() {
    var imgs = new Set();

    function cleanUrl(src) {
        if (!src) return null;
        src = src.split('?')[0];
        // Remove webp/thumbnail suffixes appended by 1688 CDN
        src = src.replace(/\.jpg.*$/, '.jpg').replace(/\.png.*$/, '.png');
        return src;
    }

    // Gallery images — only cbu01.alicdn.com product photos
    document.querySelectorAll('img').forEach(function(img) {
        var src = img.src || img.getAttribute('data-src') || img.getAttribute('data-original') || '';
        if (src.includes('cbu01.alicdn.com') && src.includes('ibank')) {
            var c = cleanUrl(src);
            if (c && !c.includes('.svg')) imgs.add(c);
        }
    });

    // Scan raw HTML for hidden/lazy product images
    var html = document.documentElement.innerHTML;
    var pat = /https?:\/\/cbu01\.alicdn\.com\/img\/ibank\/[^"'<>\s]+?\.jpg/g;
    var m;
    while ((m = pat.exec(html)) !== null) { imgs.add(m[0].split('?')[0]); }

    // Videos
    var videoSet = new Set();
    document.querySelectorAll('video source, video').forEach(function(v) {
        var s = v.src || v.getAttribute('src') || v.getAttribute('data-src') || '';
        if (s && s.startsWith('http')) videoSet.add(s);
    });
    var vpat = /https?:\/\/[^"'<>\s]+?\.mp4[^"'<>\s]*/g;
    while ((m = vpat.exec(html)) !== null) { videoSet.add(m[0]); }

    // Title
    var titleEl = document.querySelector('h1');
    var title = titleEl ? titleEl.innerText.trim() : document.title.split(' - ')[0].trim();

    // Price
    var priceText = '';
    var priceEl = document.querySelector('[class*="price"]');
    if (priceEl) priceText = priceEl.innerText.trim().substring(0, 80);

    // Attributes
    var attrs = {};
    document.querySelectorAll('[class*="attribute"] tr, [class*="prop"] tr').forEach(function(row) {
        var cells = row.querySelectorAll('td, th');
        if (cells.length >= 2) {
            var k = cells[0].innerText.trim();
            var v = cells[1].innerText.trim();
            if (k && v && k.length < 40) attrs[k] = v;
        }
    });
    document.querySelectorAll('[class*="attribute"] li, [class*="prop"] li').forEach(function(li) {
        var txt = li.innerText.trim();
        var idx = txt.indexOf('：'); // ：
        if (idx < 0) idx = txt.indexOf(':');
        if (idx > 0 && idx < 30) {
            attrs[txt.substring(0, idx).trim()] = txt.substring(idx + 1).trim();
        }
    });

    // SKU options
    var skuOptions = {};
    document.querySelectorAll('[class*="sku-prop"], [class*="prop-list"]').forEach(function(group) {
        var labelEl = group.querySelector('[class*="prop-name"], [class*="title"], label');
        var label = labelEl ? labelEl.innerText.trim() : 'option';
        var vals = [];
        group.querySelectorAll('[class*="prop-item"], li').forEach(function(item) {
            var t = item.innerText.trim();
            if (t && t.length < 30) vals.push(t);
        });
        if (vals.length > 0) skuOptions[label] = vals;
    });

    // Shop
    var shopEl = document.querySelector('[class*="shop"] [class*="name"] a, [class*="company"] a, [class*="seller"] .name');
    var shop = shopEl ? shopEl.innerText.trim() : '';

    // Description
    var descText = '';
    var descEl = document.querySelector('[class*="description"], [id*="description"]');
    if (descEl) descText = descEl.innerText.trim().substring(0, 3000);

    // Rating
    var ratingEl = document.querySelector('[class*="score-num"], [class*="rating-num"]');
    var rating = ratingEl ? parseFloat(ratingEl.innerText) || 0 : 0;

    return {
        title: title,
        price: priceText,
        shop: shop,
        desc: descText,
        attrs: attrs,
        skus: skuOptions,
        rating: rating,
        images: Array.from(imgs),
        videos: Array.from(videoSet).filter(function(v) { return v.length > 10; })
    };
})();
"""


def run_applescript(script: str) -> str:
    result = subprocess.run(
        ["osascript", "-e", script],
        capture_output=True, text=True, timeout=120
    )
    if result.returncode != 0:
        raise RuntimeError(f"AppleScript error: {result.stderr.strip()}")
    return result.stdout.strip()


def chrome_exec_js(js: str) -> str:
    """Execute JS in Chrome's current last tab using a temp file to avoid quoting issues."""
    # Write JS to a temp file, then have Chrome load and execute it
    with tempfile.NamedTemporaryFile(mode="w", suffix=".js", delete=False, encoding="utf-8") as f:
        # Wrap in a self-executing function that stores result in window.__scraped__
        wrapper = f"window.__scraped__ = {js};"
        f.write(wrapper)
        tmppath = f.name

    try:
        # AppleScript: read file, execute in Chrome
        script = f"""
set jsCode to do shell script "cat {tmppath}"
tell application "Google Chrome"
    set theTab to last tab of window 1
    execute theTab javascript jsCode
end tell
"""
        run_applescript(script)

        # Now retrieve the result
        get_script = """
tell application "Google Chrome"
    set theTab to last tab of window 1
    return execute theTab javascript "JSON.stringify(window.__scraped__)"
end tell
"""
        return run_applescript(get_script)
    finally:
        os.unlink(tmppath)


def chrome_open_url(url: str):
    script = f"""
tell application "Google Chrome"
    activate
    set newTab to make new tab at end of tabs of window 1
    set URL of newTab to "{url}"
end tell
"""
    run_applescript(script)


def chrome_scroll():
    scroll_js = """
(function() {
    var h = document.body.scrollHeight;
    var steps = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1.0];
    steps.forEach(function(p, i) {
        setTimeout(function() { window.scrollTo(0, h * p); }, i * 400);
    });
    setTimeout(function() { window.scrollTo(0, 0); }, steps.length * 400 + 500);
    return 'scrolling';
})();
"""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(scroll_js)
        tmppath = f.name
    try:
        script = f"""
set jsCode to do shell script "cat {tmppath}"
tell application "Google Chrome"
    set theTab to last tab of window 1
    execute theTab javascript jsCode
end tell
"""
        run_applescript(script)
    finally:
        os.unlink(tmppath)


def chrome_close_last_tab():
    run_applescript("""
tell application "Google Chrome"
    close last tab of window 1
end tell
""")


def download_file(url: str, dest: Path) -> bool:
    if dest.exists() and dest.stat().st_size > 5000:
        return True
    try:
        clean_url = url.split("?")[0]
        # Remove webp/thumbnail suffixes
        clean_url = re.sub(r'\.jpg[^/]*$', '.jpg', clean_url)
        headers = {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
            "Referer": "https://detail.1688.com/",
            "Accept": "image/webp,image/apng,image/*,*/*;q=0.8",
        }
        req = urllib.request.Request(clean_url, headers=headers)
        with urllib.request.urlopen(req, timeout=30) as r:
            data = r.read()
        if len(data) < 3000:
            return False
        with open(dest, "wb") as f:
            f.write(data)
        return True
    except Exception as e:
        print(f"      ⚠ {url[-60:]}: {e}")
        return False


def process_product(p: dict) -> dict:
    offer_id = p["id"]
    url = p["url"]
    product_dir = OUT_DIR / offer_id
    product_dir.mkdir(exist_ok=True)
    images_dir = product_dir / "images"
    images_dir.mkdir(exist_ok=True)

    print(f"\n[{offer_id}] Opening {url}")
    chrome_open_url(url)
    time.sleep(9)  # wait for page load

    # Scroll to trigger lazy loading
    print(f"  Scrolling...")
    try:
        chrome_scroll()
        time.sleep(5)
    except Exception as e:
        print(f"  scroll warn: {e}")

    # Extract all data
    print(f"  Extracting...")
    try:
        raw = chrome_exec_js(EXTRACT_JS)
        extracted = json.loads(raw) if raw else {}
    except Exception as e:
        print(f"  ✗ extract error: {e}")
        extracted = {}

    try:
        chrome_close_last_tab()
    except Exception:
        pass

    title = extracted.get("title", "")
    all_image_urls = list(dict.fromkeys(extracted.get("images", [])))
    videos = extracted.get("videos", [])
    video_url = videos[0] if videos else ""

    print(f"  title: {title[:60]}")
    print(f"  {len(all_image_urls)} images, video={'yes' if video_url else 'no'}")

    # ── Download images ──────────────────────────────────────────────
    local_images = []
    downloaded = 0
    for i, img_url in enumerate(all_image_urls[:40]):
        dest = images_dir / f"image_{i:02d}.jpg"
        ok = download_file(img_url, dest)
        if ok:
            local_images.append(str(dest.relative_to(OUT_DIR.parent)))
            downloaded += 1
            sz = dest.stat().st_size // 1024
            print(f"    ✓ image_{i:02d}.jpg ({sz}KB)")
        else:
            local_images.append(img_url)
    print(f"  {downloaded}/{len(all_image_urls)} images downloaded")

    # ── Download video ───────────────────────────────────────────────
    local_video = None
    if video_url and video_url.startswith("http"):
        vid_ext = "mp4"
        vid_dest = product_dir / f"video.{vid_ext}"
        ok = download_file(video_url, vid_dest)
        if ok:
            local_video = str(vid_dest.relative_to(OUT_DIR.parent))
            print(f"    ✓ video.mp4 ({vid_dest.stat().st_size // 1024}KB)")

    # ── Merge with existing product.json ─────────────────────────────
    json_path = product_dir / "product.json"
    if json_path.exists():
        with open(json_path, encoding="utf-8") as f:
            existing = json.load(f)
    else:
        existing = {"source_id": offer_id, "source_url": url}

    existing["title_zh"] = title or existing.get("title_zh", "")
    existing["images"] = all_image_urls
    existing["local_images"] = local_images
    existing["video"] = video_url or existing.get("video", "")
    existing["local_video"] = local_video or existing.get("local_video")
    existing["attributes"] = extracted.get("attrs", {})
    existing["skus_raw"] = extracted.get("skus", {})
    existing["shopName"] = extracted.get("shop", "") or existing.get("shopName", "")
    existing["rating"] = extracted.get("rating", 0) or existing.get("rating", 0)
    if extracted.get("desc"):
        existing["description_zh"] = extracted["desc"]

    # Parse price
    raw_price = extracted.get("price", "")
    nums = re.findall(r"[\d.]+", raw_price)
    if nums:
        existing["source_wholesale_price_cny"] = float(nums[0])

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(existing, f, ensure_ascii=False, indent=2)
    print(f"  → {json_path.name} saved  ({downloaded} local images)")

    return existing


def main():
    OUT_DIR.mkdir(exist_ok=True)
    print(f"Scraping {len(PRODUCTS)} products via Chrome (logged-in session)...\n")

    failed = []
    for i, p in enumerate(PRODUCTS):
        try:
            process_product(p)
        except Exception as e:
            print(f"  ✗ FAILED {p['id']}: {e}")
            failed.append(p["id"])
        if i < len(PRODUCTS) - 1:
            time.sleep(2)

    # Rebuild combined JSON
    combined = []
    for product_dir in sorted(OUT_DIR.iterdir()):
        jf = product_dir / "product.json"
        if jf.exists():
            with open(jf, encoding="utf-8") as f:
                combined.append(json.load(f))
    with open(OUT_DIR / "all_products.json", "w", encoding="utf-8") as f:
        json.dump(combined, f, ensure_ascii=False, indent=2)

    print(f"\n{'='*60}")
    print(f"✅ Done — {len(PRODUCTS) - len(failed)} products OK, {len(failed)} failed")
    if failed:
        print(f"   Failed: {', '.join(failed)}")

    print("\nImage counts per product:")
    for p in PRODUCTS:
        d = OUT_DIR / p["id"] / "images"
        n = len(list(d.glob("*.jpg"))) if d.exists() else 0
        status = "✓" if n > 1 else "⚠"
        print(f"  {status} {p['id']:15s} {n:2d} images")


if __name__ == "__main__":
    main()

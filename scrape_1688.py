#!/usr/bin/env python3.13
"""
Build product data from the PDF export + alicdn CDN image downloads.
1688.com blocks all automated access, so we use the data we have:
  - titles, IDs, prices, shop names from PDF
  - main image URLs from PDF (alicdn CDN is directly accessible)
  - enriched product data parsed from Chinese title text

Output: scraped_products/{offer_id}/product.json + images/
"""
import asyncio
import json
import os
import re
import urllib.request
import urllib.error
from pathlib import Path
from typing import Optional

OUT_DIR = Path(__file__).parent / "scraped_products"

# ── All product data from the PDF ─────────────────────────────────────────────
PRODUCTS = [
    {
        "id": "947334375527",
        "title": "跨境连体塑身衣欧美大码双肩挂脖变换紧身美体丁字收腹连体衣",
        "url": "https://detail.1688.com/offer/947334375527.html",
        "price": 25.7,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01erkBQZ1vg74SWedbn_!!957116201-0-cib.jpg",
        "shop": "嘉兴翼虎通进出口有限公司",
    },
    {
        "id": "561811915608",
        "title": "越蝶情趣内衣性感丝袜烫钻渔网连脚袜满天星彩钻打底连裤网袜W28",
        "url": "https://detail.1688.com/offer/561811915608.html",
        "price": 3.0,
        "image": "https://cbu01.alicdn.com/img/ibank/8874611086_772712241.jpg",
        "shop": "义乌市越蝶服饰有限公司",
    },
    {
        "id": "948911567674",
        "title": "本茜欧美情趣内衣镂空性感露背睡衣修身高腰连体蕾丝袜裤YD25105",
        "url": "https://detail.1688.com/offer/948911567674.html",
        "price": 6.0,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01iQC2ig1UV7ww3GlmX_!!1007262522-0-cib.jpg",
        "shop": "义乌市越蝶服饰有限公司",
    },
    {
        "id": "689838924566",
        "title": "情趣内衣女性小众鱼骨束身小胸聚拢蕾丝刺绣马甲套装纯欲内裤1691",
        "url": "https://detail.1688.com/offer/689838924566.html",
        "price": 25.0,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01IHNXCM1rNYKxe0mOG_!!2240425619-0-cib.jpg",
        "shop": "灌云县伊山镇午夜天使服装厂",
    },
    {
        "id": "717166167714",
        "title": "欧美速卖通情趣内衣套装性感文胸跨境工厂网纱刺绣钢圈拼接1549",
        "url": "https://detail.1688.com/offer/717166167714.html",
        "price": 33.9,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01B9oY2H1MtNrBR78FR_!!2215766881492-0-cib.jpg",
        "shop": "佛山市南海区希栖内衣厂",
    },
    {
        "id": "979285084043",
        "title": "情趣内衣欧美跨境连体火辣性感睡衣打底透明激情网衣K253",
        "url": "https://detail.1688.com/offer/979285084043.html",
        "price": 5.33,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01mdcCOs1tsocogpnNw_!!954415958-0-cib.jpg",
        "shop": "义乌市纳颜针织有限公司",
    },
    {
        "id": "722392130669",
        "title": "2026跨境新款性感透视半杯钢圈蕾丝内衣修身收腰情趣连体衣XY2488",
        "url": "https://detail.1688.com/offer/722392130669.html",
        "price": 21.9,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01F2CCnV1Bs2utKHmqb_!!0-0-cib.jpg",
        "shop": "深圳市福田区亿欣亿瑶服饰商行（个体工商户）",
    },
    {
        "id": "651806044008",
        "title": "JSY欧美性感夜店学生装清纯制服诱惑蹦迪角色蕾丝激情趣内衣套装",
        "url": "https://detail.1688.com/offer/651806044008.html",
        "price": 62.7,
        "image": "https://cbu01.alicdn.com/img/ibank/2018/737/397/9037793737_1779181835.jpg",
        "shop": "广州艾诺服装厂",
    },
    {
        "id": "600413187157",
        "title": "跨境小胸聚拢上托透气微塑身连体衣带文胸性感蕾丝女士内衣",
        "url": "https://detail.1688.com/offer/600413187157.html",
        "price": 54.0,
        "image": "https://cbu01.alicdn.com/img/ibank/11717492200_3640521.jpg",
        "shop": "广州市水蜜仙内衣有限公司",
    },
    {
        "id": "794070665828",
        "title": "跨境文胸套装性感超薄大胸显小聚拢法式蕾丝内衣豹纹外贸胸罩Bra",
        "url": "https://detail.1688.com/offer/794070665828.html",
        "price": 34.79,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01maO6mz25ca3sgkVIX_!!2260017547-0-cib.jpg",
        "shop": "广州市水蜜仙内衣有限公司",
    },
    {
        "id": "977716397653",
        "title": "跨境外贸情趣内衣豹纹连体衣肤色印花豹纹连身丝袜情趣内衣透明",
        "url": "https://detail.1688.com/offer/977716397653.html",
        "price": 6.8,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01yBU0UF1zXeHK7bGDj_!!2215717496724-0-cib.jpg",
        "shop": "诸暨市义浪针织有限公司",
    },
    {
        "id": "817523343771",
        "title": "越蝶情趣内衣欧美豹纹连体衣性感提花珍珠诱惑网衣套装YDT023-1",
        "url": "https://detail.1688.com/offer/817523343771.html",
        "price": 11.5,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01e8eilv1UV7qqzxof6_!!1007262522-0-cib.jpg",
        "shop": "义乌市越蝶服饰有限公司",
    },
    {
        "id": "811386415847",
        "title": "曼欲情趣内衣日系死库水连体比基尼三点式紧身衣床上挑逗纯欲套装",
        "url": "https://detail.1688.com/offer/811386415847.html",
        "price": 3.0,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01DpPZPI2FSBKlRi5JU_!!2215008808878-0-cib.jpg",
        "shop": "连云港依美丝服装服饰有限公司",
    },
    {
        "id": "1038081298214",
        "title": "越蝶欧美情趣内衣外贸专供批发工厂调情性趣制服少女跨境网衣套装",
        "url": "https://detail.1688.com/offer/1038081298214.html",
        "price": 2.0,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01cj32Me1UV80dfkmnA_!!1007262522-0-cib.jpg",
        "shop": "义乌市越蝶服饰有限公司",
    },
    {
        "id": "783186675953",
        "title": "夜听香情趣内衣性感蕾丝诱惑连体衣火辣镂空开档制服女睡衣批发",
        "url": "https://detail.1688.com/offer/783186675953.html",
        "price": 5.34,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01Kqz0nN27mm6TjcPDZ_!!4102927840-0-cib.jpg",
        "shop": "灌云县夜听香服装制造有限公司",
    },
    {
        "id": "754879837336",
        "title": "越蝶情趣内衣性感吊带丝袜调情镂空连体纯欲制服诱惑睡道具21173",
        "url": "https://detail.1688.com/offer/754879837336.html",
        "price": 3.5,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01t9RftK1UV7mkxA8pz_!!1007262522-0-cib.jpg",
        "shop": "义乌市越蝶服饰有限公司",
    },
    {
        "id": "703954681866",
        "title": "外贸欧美情趣内衣新款大码蕾丝诱惑开裆性感露背免脱连体衣批发",
        "url": "https://detail.1688.com/offer/703954681866.html",
        "price": 8.5,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01WJ6yUB1NwPzIRa5sL_!!2215404711634-0-cib.jpg",
        "shop": "连云港夜花黎服饰有限公司",
    },
    {
        "id": "878215944129",
        "title": "欧美跨境情趣内衣性感网衣长袖连身连体网袜网衣闭裆透视午夜魅力",
        "url": "https://detail.1688.com/offer/878215944129.html",
        "price": 7.2,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01AYH9ZC1zXeAuxDMNM_!!2215717496724-0-cib.jpg",
        "shop": "诸暨市义浪针织有限公司",
    },
    {
        "id": "550081977962",
        "title": "越蝶情趣内衣跨境性感睡衣欧美大码包臀网衣修身纯欲短裙8927",
        "url": "https://detail.1688.com/offer/550081977962.html",
        "price": 3.3,
        "image": "https://cbu01.alicdn.com/img/ibank/6991855333_772712241.jpg",
        "shop": "义乌市越蝶服饰有限公司",
    },
    {
        "id": "769155709928",
        "title": "胖狐狸大码MM情趣内衣女性感蕾丝吊带睡衣套装女睡裙家居服8032",
        "url": "https://detail.1688.com/offer/769155709928.html",
        "price": 13.0,
        "image": "https://cbu01.alicdn.com/img/ibank/O1CN01q9jMt922i7z8sC4Gx_!!2217458017153-0-cib.jpg",
        "shop": "连云港市胖狐狸服饰有限公司",
    },
]

# ── Keyword → tag/category mapping ───────────────────────────────────────────
KEYWORD_TAGS = [
    (["连体衣", "连体"], "bodysuit"),
    (["蕾丝"], "lace"),
    (["渔网", "网衣", "网袜"], "fishnet"),
    (["透明", "透视", "网纱"], "see-through"),
    (["睡衣", "睡裙"], "sleepwear"),
    (["内衣"], "lingerie"),
    (["情趣"], "sexy"),
    (["丁字", "丁字裤"], "thong"),
    (["胸罩", "文胸", "Bra", "bra"], "bra"),
    (["吊袜带", "吊带丝袜"], "garter"),
    (["丝袜", "袜裤", "连裤袜", "连脚袜"], "stockings"),
    (["大码", "加大", "胖"], "plus-size"),
    (["开裆"], "crotchless"),
    (["镂空"], "cutout"),
    (["套装"], "set"),
    (["比基尼"], "bikini"),
    (["制服"], "costume"),
    (["豹纹"], "leopard-print"),
    (["钢圈", "聚拢"], "underwire"),
    (["塑身"], "shapewear"),
    (["刺绣"], "embroidered"),
    (["马甲"], "corset"),
    (["跨境", "外贸", "欧美"], "crossborder"),
]

CATEGORY_MAP = [
    (["连体衣", "连体", "连身"], "bodysuit"),
    (["文胸", "胸罩", "Bra", "bra"], "bra"),
    (["丝袜", "袜裤", "连裤袜", "连脚袜", "渔网"], "hosiery"),
    (["套装", "马甲", "束身"], "set"),
    (["睡衣", "睡裙"], "sleepwear"),
    (["比基尼"], "bikini"),
    (["制服"], "costume"),
    (["塑身衣"], "shapewear"),
]

SIZE_VARIANTS_MAP = {
    # products with plus-size focus get different size ranges
    "plus-size": ["L", "XL", "XXL", "XXXL"],
    "default": ["S", "M", "L", "XL"],
    "one-size": ["Free Size"],
}

COLOR_VARIANTS_MAP = {
    "豹纹": [("Leopard", "#a0785a")],
    "黑": [("Black", "#0a0a0a")],
    "红": [("Red", "#b91c1c")],
    "粉": [("Pink", "#f4a7b5")],
    "白": [("White", "#f5ede0")],
    "肤色": [("Skin", "#f5d5c0")],
    "蓝": [("Blue", "#1e40af")],
    "紫": [("Purple", "#6b21a8")],
    "绿": [("Green", "#2d6a4f")],
}

MATERIAL_MAP = {
    "蕾丝": "Lace (Nylon/Polyester blend)",
    "网": "Sheer Mesh (100% Polyester)",
    "渔网": "Fishnet (100% Nylon)",
    "丝袜": "90% Nylon, 10% Spandex",
    "棉": "Cotton blend",
    "塑身": "85% Nylon, 15% Spandex",
    "连体": "90% Polyester, 10% Spandex",
}

# English title translations for better SEO
TITLE_TRANSLATIONS = {
    "947334375527": "Plus Size Bodysuit Shapewear Halter Tummy Control Teddy",
    "561811915608": "Rhinestone Fishnet Full-Body Stocking with Crystals W28",
    "948911567674": "Sheer Lace Backless Bodysuit High Waist Cutout Lingerie YD25105",
    "689838924566": "Boning Corset Embroidered Lace Bra & Thong Set 1691",
    "717166167714": "Embroidered Mesh Push-Up Bra Set with Underwire 1549",
    "979285084043": "Sheer Mesh Bodysuit Fire Hot See-Through Lingerie K253",
    "722392130669": "Half Cup Underwire Lace Bodysuit Waist-Cinching Lingerie XY2488",
    "651806044008": "Schoolgirl Costume Lace Role-Play Lingerie Set JSY",
    "600413187157": "Push-Up Lace Bodysuit with Built-in Bra Sexy Shapewear",
    "794070665828": "Leopard Lace Push-Up Bra Set French Style Underwire",
    "977716397653": "Leopard Print Bodysuit Nude See-Through Full-Body Stocking",
    "817523343771": "Leopard Jacquard Pearl Bodysuit Mesh Lingerie Set YDT023",
    "811386415847": "Japanese Swimsuit Bikini Three-Point Bodysuit Seduction Set",
    "1038081298214": "Schoolgirl Costume Mesh Lingerie Set Wholesale",
    "783186675953": "Lace Crotchless Bodysuit Sexy Hollow Out Uniform Lingerie",
    "754879837336": "Strappy Fishnet Hollow Out Bodysuit Temptation Lingerie 21173",
    "703954681866": "Plus Size Lace Crotchless Bodysuit Open-Back Lingerie",
    "878215944129": "Long Sleeve Mesh Full-Body Net Stocking See-Through Bodysuit",
    "550081977962": "Plus Size Sexy Mesh Mini Dress Bodycon Nightwear 8927",
    "769155709928": "Plus Size Lace Strap Nightgown Lingerie Set Sleep Dress 8032",
}

DESCRIPTION_TEMPLATES = {
    "bodysuit": (
        "Crafted from soft, stretchy mesh fabric with intricate lace detailing, "
        "this bodysuit combines sensual appeal with comfortable wear. "
        "The adjustable straps provide a customized fit while the stretchy material "
        "accommodates various body shapes. Perfect for intimate occasions or as a "
        "layering piece. Available in multiple colors and sizes."
    ),
    "bra": (
        "This lingerie set features a beautifully constructed bra with underwire support "
        "and matching panty. The delicate lace fabric adds an elegant touch while the "
        "underwire provides flattering lift and shaping. Adjustable straps ensure the "
        "perfect fit. Ideal for everyday wear or special occasions."
    ),
    "hosiery": (
        "These ultra-sheer stockings feature an intricate fishnet pattern that creates "
        "a bold and alluring look. Made from high-quality nylon with added stretch for "
        "comfort, they fit most body types. The wide lace top band stays in place without "
        "digging in. Perfect for pairing with garter sets or wearing alone."
    ),
    "set": (
        "This complete lingerie set includes a top and matching bottom, both crafted from "
        "premium quality lace and mesh fabrics. The set features adjustable straps for a "
        "perfect fit and delicate embroidery details. Whether you prefer classic black or "
        "vibrant colors, this set is sure to impress."
    ),
    "sleepwear": (
        "This elegant sleepwear piece combines comfort and sensuality in one beautiful "
        "design. Made from soft, breathable fabric with delicate lace trim, it provides "
        "all-night comfort while maintaining a romantic aesthetic. Available in multiple "
        "sizes to ensure the perfect fit."
    ),
    "lingerie": (
        "A stunning piece crafted from premium quality materials featuring intricate lace "
        "detailing and a figure-flattering design. The adjustable features ensure a perfect "
        "fit for various body types. This piece combines elegance with sensuality for "
        "unforgettable intimate moments."
    ),
}


def slug(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_]+", "-", text)
    return text[:80].strip("-")


def parse_title(title: str) -> dict:
    """Extract structured data from Chinese product title."""
    result = {
        "tags": [],
        "category": "lingerie",
        "material": "90% Polyester, 10% Spandex",
        "sizes": SIZE_VARIANTS_MAP["default"],
        "colors": [("Black", "#0a0a0a")],
        "is_plus_size": False,
    }

    # detect tags
    for keywords, tag in KEYWORD_TAGS:
        if any(kw in title for kw in keywords):
            if tag not in result["tags"]:
                result["tags"].append(tag)

    # detect category
    for keywords, category in CATEGORY_MAP:
        if any(kw in title for kw in keywords):
            result["category"] = category
            break

    # detect material from title
    for kw, mat in MATERIAL_MAP.items():
        if kw in title:
            result["material"] = mat
            break

    # detect plus-size
    if any(kw in title for kw in ["大码", "加大", "胖", "plus", "Plus", "PLUS"]):
        result["is_plus_size"] = True
        result["sizes"] = SIZE_VARIANTS_MAP["plus-size"]
        result["tags"].append("plus-size")

    # detect one-size (hosiery, stockings)
    if any(kw in title for kw in ["连脚袜", "连裤袜", "渔网", "丝袜"]) and "套装" not in title:
        result["sizes"] = SIZE_VARIANTS_MAP["one-size"]

    # detect colors from title
    colors_found = []
    for kw, color_list in COLOR_VARIANTS_MAP.items():
        if kw in title:
            colors_found.extend(color_list)
    if colors_found:
        result["colors"] = colors_found
    elif "黑白" in title or ("黑" in title and "白" in title):
        result["colors"] = [("Black", "#0a0a0a"), ("White", "#f5ede0")]

    return result


def build_variants(offer_id: str, sizes: list, colors: list) -> list:
    variants = []
    for color_name, color_hex in colors:
        for size in sizes:
            safe_size = size.replace(" ", "")
            safe_color = re.sub(r"[^a-zA-Z0-9]", "", color_name)
            variants.append({
                "id": f"var_{offer_id}_{safe_color}_{safe_size}",
                "size": size,
                "color": color_name,
                "colorHex": color_hex,
                "stock": 999,
                "sku": f"{offer_id[:8]}-{safe_color[:3].upper()}-{safe_size}",
            })
    return variants


def download_file(url: str, dest: Path, referer: str = "https://detail.1688.com/") -> bool:
    if dest.exists() and dest.stat().st_size > 1000:
        return True
    try:
        headers = {
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            ),
            "Referer": referer,
            "Accept": "image/webp,image/apng,image/*,*/*;q=0.8",
        }
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=30) as r:
            data = r.read()
        with open(dest, "wb") as f:
            f.write(data)
        return True
    except Exception as e:
        print(f"    ⚠ download failed {url}: {e}")
        return False


def try_discover_more_images(base_image_url: str) -> list[str]:
    """
    alicdn.com image IDs often follow predictable patterns.
    Try to discover additional product images by incrementing the image ID sequence.
    """
    images = [base_image_url]
    # Extract the numeric ID portion and try nearby ones
    # Pattern 1: standard cib images - try alternate suffix patterns
    # Pattern 2: ibank sequential images
    match = re.search(r'/ibank/(\d+)_(\d+)\.jpg', base_image_url)
    if match:
        base_num = int(match.group(1))
        suffix = match.group(2)
        for delta in [-3, -2, -1, 1, 2, 3, 4, 5]:
            candidate = base_image_url.replace(
                f"/ibank/{match.group(1)}_{match.group(2)}.jpg",
                f"/ibank/{base_num + delta}_{suffix}.jpg"
            )
            images.append(candidate)
    return images


def check_image_accessible(url: str) -> bool:
    try:
        headers = {
            "User-Agent": "Mozilla/5.0",
            "Referer": "https://detail.1688.com/",
        }
        req = urllib.request.Request(url, headers=headers, method="HEAD")
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status == 200 and "image" in r.headers.get("Content-Type", "")
    except Exception:
        return False


def build_product(p: dict) -> dict:
    offer_id = p["id"]
    title = p["title"]
    parsed = parse_title(title)
    english_title = TITLE_TRANSLATIONS.get(offer_id, title)

    category = parsed["category"]
    description_template = DESCRIPTION_TEMPLATES.get(
        category, DESCRIPTION_TEMPLATES["lingerie"]
    )

    # Build description from title keywords + template
    description = description_template

    variants = build_variants(offer_id, parsed["sizes"], parsed["colors"])

    # Wholesale price in CNY → retail USD price
    # CNY/USD exchange rate approx 7.2, then apply 3.5x retail markup
    wholesale_price = p["price"]
    CNY_TO_USD = 7.2
    RETAIL_MARKUP = 3.5
    retail_price_usd = round((wholesale_price / CNY_TO_USD) * RETAIL_MARKUP, 2)
    # Round to psychological pricing (.99)
    retail_price = round(retail_price_usd - 0.01, 2)
    if retail_price < 9.99:
        retail_price = 9.99
    compare_price = round(retail_price * 1.35, 2)

    # Generate a handle from english title
    handle = slug(english_title) if english_title else offer_id

    tags = list(dict.fromkeys(parsed["tags"] + ["1688", "wholesale"]))

    product = {
        "source_id": offer_id,
        "source_url": p["url"],
        "source_platform": "1688",
        "source_wholesale_price_cny": wholesale_price,
        "shop_name": p["shop"],
        "id": f"prod_1688_{offer_id}",
        "handle": handle,
        "title": english_title,
        "title_zh": title,
        "description": description,
        "price": retail_price,
        "compareAtPrice": compare_price,
        "images": [p["image"]],
        "local_images": [],
        "video": None,
        "local_video": None,
        "category": category,
        "tags": tags,
        "variants": variants,
        "rating": 0.0,
        "reviewCount": 0,
        "reviews": [],
        "isNew": True,
        "isBestseller": False,
        "material": parsed["material"],
        "careInstructions": "Hand wash cold, lay flat to dry. Do not tumble dry or bleach.",
        "modelMeasurements": None,
        "attributes": {},
        "sizeChart": [],
    }
    return product


def main():
    OUT_DIR.mkdir(exist_ok=True)
    all_products = []

    for p in PRODUCTS:
        offer_id = p["id"]
        print(f"\n[{offer_id}] Processing: {p['title'][:50]}")

        product_dir = OUT_DIR / offer_id
        product_dir.mkdir(exist_ok=True)
        images_dir = product_dir / "images"
        images_dir.mkdir(exist_ok=True)

        product = build_product(p)

        # ── Discover additional images ──────────────────────────────────────
        additional_images = try_discover_more_images(p["image"])
        all_image_urls = list(dict.fromkeys(additional_images))

        # ── Download images ─────────────────────────────────────────────────
        local_images = []
        downloaded_count = 0
        for i, img_url in enumerate(all_image_urls[:12]):
            ext = img_url.split(".")[-1].split("?")[0]
            ext = ext if ext in ("jpg", "jpeg", "png", "webp") else "jpg"
            dest = images_dir / f"image_{i:02d}.{ext}"
            ok = download_file(img_url, dest)
            if ok:
                rel = str(dest.relative_to(OUT_DIR.parent))
                local_images.append(rel)
                downloaded_count += 1
                if downloaded_count == 1:
                    print(f"  ✓ main image downloaded ({dest.stat().st_size // 1024}KB)")
            # Only include in images list if successfully downloaded
            if not ok and i == 0:
                # Keep remote URL as fallback for main image
                local_images.append(img_url)

        product["local_images"] = local_images
        product["images"] = all_image_urls[:12]  # remote URLs for reference

        print(f"  ✓ {downloaded_count} images downloaded, {len(product['variants'])} variants")

        # ── Save JSON ────────────────────────────────────────────────────────
        json_path = product_dir / "product.json"
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(product, f, ensure_ascii=False, indent=2)
        print(f"  → saved {json_path}")

        all_products.append(product)

    # ── Combined output ──────────────────────────────────────────────────────
    combined_path = OUT_DIR / "all_products.json"
    with open(combined_path, "w", encoding="utf-8") as f:
        json.dump(all_products, f, ensure_ascii=False, indent=2)

    print(f"\n✅ Done — {len(all_products)} products in {OUT_DIR}/")
    print(f"   Combined: {combined_path}")

    # Print summary
    print("\nSummary:")
    for prod in all_products:
        imgs = sum(1 for img in prod["local_images"] if not img.startswith("http"))
        print(f"  {prod['source_id']:15s} | {prod['title'][:45]:45s} | {imgs} local images | {len(prod['variants'])} variants")


if __name__ == "__main__":
    main()

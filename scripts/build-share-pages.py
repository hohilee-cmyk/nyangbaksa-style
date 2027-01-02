#!/usr/bin/env python3
"""온핏 — 세트별 정적 공유 페이지(s/{세트ID}.html)와 OG 이미지(assets/img/og/) 생성.

카카오톡 같은 메신저 스크래퍼는 JavaScript를 실행하지 않고 HTML의 og:* 메타 태그만 읽는다.
그래서 세트 하나마다 그 세트의 모델/상품 사진을 og:image로 담은 정적 HTML을 만들어 두고,
공유하기 버튼은 이 주소를 공유한다. 사람이 이 주소를 열면 바로 ../?set={세트ID} 로 이동한다.

- 입력: data/looks.json (세트 looks[], 상품 items[]), posts/*.html
- 출력:
    s/{세트ID}.html                 세트별 공유 페이지 (og:title/description/image/url + 즉시 리다이렉트)
    assets/img/og/{세트ID}.jpg      og:image 용 800px 폭 JPG (모델 컷 .webp/.jpg 또는 상품 컷에서 변환)
    assets/img/og/home.jpg          홈(index.html) 기본 og:image (히어로 세트의 모델 컷)
    assets/img/og/post-{글}.jpg     글(posts/*.html)에 맞는 세트가 없을 때 본문 첫 상품 사진 변환본
    posts/*.html 안의 <!-- OG:START -->…<!-- OG:END --> 블록 (글별 og:* 메타)
- 세트가 추가·삭제되면 다시 실행:  python3 scripts/build-share-pages.py
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "looks.json"
S_DIR = ROOT / "s"
OG_DIR = ROOT / "assets" / "img" / "og"

BASE = "http://onfit.kro.kr/"   # HTTPS 인증서가 bad_authz 라 http 기준 (2026-12-21)
SITE_NAME = "온핏 ONFIT"
OG_WIDTH = 800
OG_RATIO = 1.91                 # 카톡·X 미리보기 큰 카드 비율 (1.91:1)
OG_HEIGHT = round(OG_WIDTH / OG_RATIO)   # 419
OG_QUALITY = 86

SAFE_ID = re.compile(r"^[a-z0-9][a-z0-9-]*$")

# 글별 대표 세트 — 같은 글에 여러 세트가 연결돼 있어도 그 글의 OG 는 이 세트를 쓴다 (2026-12-31)
POST_PRIMARY_LOOK = {
    "posts/winter-base-semi-matte.html": "beauty-semi-matte-base",
    "posts/winter-hair-flyaway-five-min.html": "beauty-flyaway-hair-stick",
}

# 다른 작업에서 납품한 표준 OG — 재실행해도 덮어쓰지 않는다 (2026-12-31)
PRESERVE_OG_JPG = {
    "beauty-10min-four-items.jpg",
    "beauty-15min-sheet-mask.jpg",
    "beauty-aroma-bath-relax.jpg",
    "beauty-base.jpg",
    "beauty-blackhead-deep-cleansing.jpg",
    "beauty-blur-primer.jpg",
    "beauty-bob-curl.jpg",
    "beauty-body-cream-oil.jpg",
    "beauty-body-firming-massage.jpg",
    "beauty-body-trouble-wash.jpg",
    "beauty-brow-cara.jpg",
    "beauty-brow-pencil.jpg",
    "beauty-carryon-pouch-3.jpg",
    "beauty-ceremony-rose.jpg",
    "beauty-cleansing.jpg",
    "beauty-color-liner.jpg",
    "beauty-concealer-base.jpg",
    "beauty-coral-peach-brightening.jpg",
    "beauty-cream-blusher.jpg",
    "beauty-cuticle-home-nail.jpg",
    "beauty-daily-moisture.jpg",
    "beauty-damaged-hair-protein.jpg",
    "beauty-exfoliating-toner-pad.jpg",
    "beauty-eye-fatigue-care.jpg",
    "beauty-glass-glow-base.jpg",
    "beauty-green-corrector.jpg",
    "beauty-eye-tail-shadow-stick.jpg",
    "beauty-eye-wrinkle-care.jpg",
    "beauty-hair.jpg",
    "beauty-heater-hydration.jpg",
    "beauty-home-root-perm.jpg",
    "beauty-hooded-semi-smoky.jpg",
    "beauty-inlaws-glow.jpg",
    "beauty-inshower-body-oil.jpg",
    "beauty-lip-sleeping-mask.jpg",
    "beauty-long-lasting-fixer.jpg",
    "beauty-makeup-fixer.jpg",
    "beauty-melting-cleansing-oil.jpg",
    "beauty-micellar-water.jpg",
    "beauty-milk-cleansing.jpg",
    "beauty-morning-allinone.jpg",
    "beauty-morning-cooling.jpg",
    "beauty-neck-decollete.jpg",
    "beauty-niacinamide-tone.jpg",
    "beauty-oil-balm-cleansing.jpg",
    "beauty-onsun-outing.jpg",
    "beauty-onsun-party.jpg",
    "beauty-peptide-firming.jpg",
    "beauty-pink-mauve-date-eye.jpg",
    "beauty-pore-elasticity.jpg",
    "beauty-powder-fact.jpg",
    "beauty-redness-soothing.jpg",
    "beauty-root-volume-care.jpg",
    "beauty-scalp-flake-ampoule.jpg",
    "beauty-scalp-scaling.jpg",
    "beauty-semi-matte-base.jpg",
    "beauty-shading-stick.jpg",
    "beauty-shower-scrub.jpg",
    "beauty-soothing-pad.jpg",
    "beauty-spot-care.jpg",
    "beauty-start.jpg",
    "beauty-teardrop-glitter.jpg",
    "beauty-toneup-sunbase.jpg",
    "beauty-vitamin-c-glow.jpg",
    "beauty-warm-ivory-foundation.jpg",
    "beauty-warm-shadow-eye.jpg",
    "beauty-winter-barrier-care.jpg",
    "beauty-winter-body-wash.jpg",
    "style-beige-puffer-coat-outing.jpg",
    "style-black-offshoulder-party.jpg",
    "style-black-tweed-ribbon.jpg",
    "style-blazer-light-padding.jpg",
    "style-boucle-knit-setup.jpg",
    "style-brown-short-puffer.jpg",
    "style-burgundy-evening.jpg",
    "style-ceremony-guest.jpg",
    "style-chiffon-silk-skirt.jpg",
    "style-christmas-check-scarf.jpg",
    "style-corduroy-jacket-midi-skirt.jpg",
    "style-cream-shearling-long.jpg",
    "style-daily-camel-cream.jpg",
    "style-date-camel-sage.jpg",
    "style-home-yoga-setup.jpg",
    "style-lavender-angora-home.jpg",
    "style-mackintosh-half-coat.jpg",
    "style-mint-knit-white-pants.jpg",
    "style-navy-velvet-party.jpg",
    "style-newyear-down-parka-couple.jpg",
    "style-onsun-commute.jpg",
    "style-onsun-outing.jpg",
    "style-onsun-party.jpg",
    "style-powder-blue-alpaca.jpg",
    "style-shirt-dress-knit-vest.jpg",
    "style-short-down-beanie.jpg",
    "style-tailored-wool-jacket.jpg",
    "style-travel-longflight.jpg",
    "style-wine-wool-dress.jpg",
}


def esc(s: str) -> str:
    return html.escape(str(s or ""), quote=True)


def to_og_jpg(src: Path, dst: Path, anchor: float = 0.5) -> tuple[int, int]:
    """원본 이미지를 800×419(1.91:1) JPG로 자른다.
    세로로 긴 사진을 자를 때 anchor(0=위, 0.5=가운데)가 남길 위치를 정한다:
    모델 전신 컷은 0(얼굴·상의가 남게), 뷰티 클로즈업·상품 사진은 0.4~0.5."""
    with Image.open(src) as im:
        if im.mode in ("RGBA", "LA", "P"):
            rgba = im.convert("RGBA")
            bg = Image.new("RGB", rgba.size, (255, 255, 255))
            bg.paste(rgba, mask=rgba.split()[3])
            im = bg
        else:
            im = im.convert("RGB")
        w, h = im.size
        tw, th = OG_WIDTH, OG_HEIGHT
        if w / h > tw / th:
            # 원본이 더 가로로 길다 → 좌우를 가운데 기준으로 자른다
            nw = max(1, round(h * tw / th))
            x0 = round((w - nw) * 0.5)
            im = im.crop((x0, 0, x0 + nw, h))
        else:
            # 원본이 더 세로로 길다 → 위아래를 anchor 기준으로 자른다
            nh = max(1, round(w * th / tw))
            y0 = round((h - nh) * max(0.0, min(1.0, anchor)))
            im = im.crop((0, y0, w, y0 + nh))
        im = im.resize((tw, th), Image.LANCZOS)
        dst.parent.mkdir(parents=True, exist_ok=True)
        im.save(dst, "JPEG", quality=OG_QUALITY, optimize=True, progressive=True)
        return im.size


def og_anchor(look: dict, is_model: bool) -> float:
    """OG 세로 자르기 기준 — 스타일 모델 컷은 위(얼굴·상의), 뷰티 클로즈업은 0.4, 상품 사진은 0.5."""
    if not is_model:
        return 0.5
    return 0.0 if look.get("type") == "style" else 0.4


def pick_image(look: dict, items_by_id: dict) -> tuple[str | None, str, bool]:
    """그 세트의 대표 사진: 모델 컷 → key 상품 → 첫 상품 순. (경로, alt, 모델컷 여부)"""
    mi = look.get("modelImage")
    if mi and (ROOT / mi).is_file():
        alt = look.get("modelAlt") or f"{look.get('name', '')} 모델 컷"
        return mi, alt, True

    entries = list(look.get("items") or [])
    keyed = [e for e in entries if isinstance(e, dict) and e.get("key")]
    rest = [e for e in entries if e not in keyed]
    for entry in keyed + rest:
        iid = entry.get("id") if isinstance(entry, dict) else entry
        it = items_by_id.get(iid)
        img = (it or {}).get("image")
        if img and (ROOT / img).is_file():
            return img, f"{it.get('name', '상품')} 상품 사진", False
    return None, "", False


def share_page(look_id: str, key_main: str, name: str, desc: str,
               img_url: str, img_size: tuple[int, int], img_alt: str) -> str:
    page_url = f"{BASE}s/{look_id}.html"
    target = f"../?set={look_id}"
    target_js = json.dumps(target, ensure_ascii=False)
    w, h = img_size
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(key_main)} · {esc(SITE_NAME)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="noindex,follow">
<script src="../assets/analytics.js?v=20261219a1" data-page="share" data-set="{look_id}"></script>
<link rel="canonical" href="{esc(page_url)}">
<meta http-equiv="refresh" content="0;url={esc(target)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{esc(SITE_NAME)}">
<meta property="og:title" content="{esc(key_main)} · {esc(SITE_NAME)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{esc(img_url)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="{w}">
<meta property="og:image:height" content="{h}">
<meta property="og:image:alt" content="{esc(img_alt)}">
<meta property="og:url" content="{esc(page_url)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(key_main)} · {esc(SITE_NAME)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{esc(img_url)}">
<script>location.replace({target_js});</script>
</head>
<body>
<p>잠시 후 온핏의 ‘{esc(name)}’ 세트로 이동합니다. <a href="{esc(target)}">바로 보기</a></p>
</body>
</html>
"""


def post_og_block(block: str) -> str:
    return f"<!-- OG:START -->\n{block}<!-- OG:END -->"


def update_posts(data: dict, ids: set[str]) -> None:
    """posts/*.html 머리에 글별 og:* 메타 블록(OG:START…OG:END)을 넣거나 갱신한다."""
    posts = data.get("posts") or []
    # 글에 연결된 세트(같은 post 경로) 중 모델 컷이 있는 첫 세트의 og 이미지를 쓴다
    look_by_post: dict[str, dict] = {}
    look_by_id = {look.get("id"): look for look in data.get("looks") or []}
    for p, primary_id in POST_PRIMARY_LOOK.items():
        primary = look_by_id.get(primary_id)
        if primary:
            look_by_post[p] = primary
        else:
            print(f"  warn {p}: 대표 세트 {primary_id} 를 looks.json 에서 찾지 못했습니다")
    for look in data.get("looks") or []:
        p = look.get("post")
        if p and p not in look_by_post and look.get("id") in ids:
            look_by_post[p] = look

    og_dir = OG_DIR
    post_dir = ROOT / "posts"
    for p in sorted(post_dir.glob("*.html")):
        # 글 목록 페이지(posts/index.html)는 글 하나가 아니므로 og 메타 자동 갱신 대상에서 뺀다
        if p.name == "index.html":
            continue
        text = p.read_text(encoding="utf-8")
        rel = f"posts/{p.name}"
        m_title = re.search(r"<title>(.*?)</title>", text, re.S)
        m_desc = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', text)
        title = html.unescape(m_title.group(1).strip()) if m_title else p.stem
        desc = html.unescape(m_desc.group(1)) if m_desc else ""
        url = f"{BASE}{rel}"

        look = look_by_post.get(rel)
        if look and (OG_DIR / f"{look['id']}.jpg").is_file():
            img_file = OG_DIR / f"{look['id']}.jpg"
            alt = look.get("modelAlt") or f"{look.get('name', '')} 모델 컷"
        else:
            # 본문 첫 상품 사진(로고 svg 제외, 래스터 이미지만)
            m_img = re.search(r'<img[^>]+src="\.\./(assets/img/[^"]+\.(?:jpe?g|png|webp))"[^>]*>', text, re.I)
            if not m_img:
                print(f"  skip {rel}: 쓸 사진이 없습니다")
                continue
            src_rel = m_img.group(1)
            m_alt = re.search(r'alt="([^"]*)"', m_img.group(0))
            alt = html.unescape(m_alt.group(1)) if m_alt else title
            img_file = OG_DIR / f"post-{p.stem}.jpg"
            to_og_jpg(ROOT / src_rel, img_file, anchor=0.5)
        with Image.open(img_file) as im:
            w, h = im.size
        img_url = f"{BASE}assets/img/og/{img_file.name}"

        block = f"""<meta property="og:type" content="article">
<meta property="og:site_name" content="{esc(SITE_NAME)}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{esc(img_url)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="{w}">
<meta property="og:image:height" content="{h}">
<meta property="og:image:alt" content="{esc(alt)}">
<meta property="og:url" content="{esc(url)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{esc(img_url)}">
<link rel="canonical" href="{esc(url)}">
"""
        wrapped = post_og_block(block)
        if "<!-- OG:START -->" in text:
            text = re.sub(r"<!-- OG:START -->.*?<!-- OG:END -->", lambda _: wrapped, text, flags=re.S)
        else:
            # <meta name="description" ...> 줄 바로 다음에 넣는다
            text = re.sub(r'(<meta\s+name="description"[^>]*>\n)', lambda m: m.group(1) + wrapped + "\n", text, count=1)
        p.write_text(text, encoding="utf-8")
        print(f"  {rel}  <-  {img_file.name}")


def main() -> int:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    looks = data.get("looks") or []
    items_by_id = {it["id"]: it for it in data.get("items") or [] if it.get("id")}

    S_DIR.mkdir(parents=True, exist_ok=True)
    OG_DIR.mkdir(parents=True, exist_ok=True)

    ids: set[str] = set()
    for look in looks:
        look_id = str(look.get("id") or "").strip()
        if not SAFE_ID.match(look_id):
            raise SystemExit(f"세트 ID가 주소에 쓸 수 없는 형식입니다: {look_id!r}")
        if look_id in ids:
            raise SystemExit(f"세트 ID가 중복됩니다: {look_id}")
        ids.add(look_id)

        key_main = look.get("keyMain") or look.get("hook") or look.get("name") or ""
        key_sub = look.get("keySub") or look.get("hook") or ""
        name = look.get("name") or key_main
        desc = f"{name} — {key_sub}" if key_sub and key_sub != name else name

        src, alt, is_model = pick_image(look, items_by_id)
        if not src:
            raise SystemExit(f"{look_id}: 모델 컷도 상품 사진도 없습니다")
        dst = OG_DIR / f"{look_id}.jpg"
        if dst.name in PRESERVE_OG_JPG and dst.is_file():
            # 납품된 표준 OG 는 그대로 둔다 — 크기만 읽어 s/{세트ID}.html 에 적는다
            with Image.open(dst) as im:
                size = im.size
            print(f"  keep assets/img/og/{dst.name}  ({size[0]}x{size[1]})")
        else:
            size = to_og_jpg(ROOT / src, dst, anchor=og_anchor(look, is_model))
        img_url = f"{BASE}assets/img/og/{look_id}.jpg"

        out = S_DIR / f"{look_id}.html"
        out.write_text(
            share_page(look_id, key_main, name, desc, img_url, size, alt),
            encoding="utf-8",
        )
        print(f"  s/{look_id}.html  <-  {src}  ({size[0]}x{size[1]})")

    # 홈 기본 og:image — 히어로 세트(첫 hero)의 모델 컷
    hero = next((l for l in looks if l.get("hero")), looks[0] if looks else None)
    if hero:
        src, alt, is_model = pick_image(hero, items_by_id)
        if src:
            size = to_og_jpg(ROOT / src, OG_DIR / "home.jpg", anchor=og_anchor(hero, is_model))
            print(f"  assets/img/og/home.jpg  <-  {src}  ({size[0]}x{size[1]})")

    # 세트 목록에서 빠진 이전 산출물 정리
    update_posts(data, ids)

    keep_og = {"home.jpg"} | {f"{i}.jpg" for i in ids}
    for old in S_DIR.glob("*.html"):
        if old.stem not in ids:
            old.unlink()
            print(f"  removed stale s/{old.name}")
    # post-*(글 OG)·p-*(상품 페이지 OG, build-product-pages.py 산출물)는 세트 목록과 무관하므로 보존
    for old in OG_DIR.glob("*.jpg"):
        if old.name not in keep_og and not old.name.startswith(("post-", "p-")):
            old.unlink()
            print(f"  removed stale assets/img/og/{old.name}")

    print(f"완료: 세트 {len(ids)}개 → s/*.html, assets/img/og/*.jpg (+ posts/*.html og 메타)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

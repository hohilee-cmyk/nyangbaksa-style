#!/usr/bin/env python3
"""온핏 — 상품별 정적 직링크 페이지(p/{상품ID}.html)와 OG 이미지·sitemap 갱신.

블로그·유튜브 설명란에 상품 하나만 붙여 넣을 수 있는 주소다.
카카오톡·X 스크래퍼는 JavaScript를 실행하지 않으므로, 상품마다 그 상품 사진·이름·가격을
og:* 메타에 담은 정적 HTML을 만들어 두고, 사람이 열면 ../?p={상품ID} 로 이동한다.
앱(assets/app.js)은 ?p= 를 읽어 그 상품이 들어간 세트를 열고 상품 줄로 스크롤·강조하거나,
세트가 없는 단품이면 그 상품 카드만 보여 준다.

- 입력(읽기만): data/looks.json (items 159, looks 212), data/living.json (items 37)
- 출력:
    p/{상품ID}.html               상품별 직링크 페이지 (og 메타 + ../?p= 리다이렉트)
    assets/img/og/p-{상품ID}.jpg  상품 사진을 800px 폭 JPG로 변환 (사진이 있는 상품만)
    sitemap.xml                    /s/·/p/ 항목은 넣지 않는다(noindex 리다이렉트 페이지라 색인 대상이 아님) — 기존에 남아 있으면 걷어낸다
- 상품·가격·링크가 바뀌면 다시 실행:  python3 scripts/build-product-pages.py
"""
from __future__ import annotations

import html
import json
import re
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LOOKS = ROOT / "data" / "looks.json"
LIVING = ROOT / "data" / "living.json"
P_DIR = ROOT / "p"
OG_DIR = ROOT / "assets" / "img" / "og"
SITEMAP = ROOT / "sitemap.xml"

BASE = "http://onfit.kro.kr/"   # HTTPS 인증서가 bad_authz 라 http 기준 (2026-12-21)
SITE_NAME = "온핏 ONFIT"
OG_WIDTH = 800
OG_RATIO = 1.91                 # 카톡·X 미리보기 큰 카드 비율 (1.91:1)
OG_HEIGHT = round(OG_WIDTH / OG_RATIO)   # 419
OG_QUALITY = 86
KST = timezone(timedelta(hours=9))

# 상품 ID는 주소·파일 이름으로 그대로 쓴다(hair_essence의 밑줄 포함)
SAFE_ID = re.compile(r"^[a-z0-9][a-z0-9_-]*$")


def esc(s) -> str:
    return html.escape(str(s if s is not None else ""), quote=True)


def won(n) -> str:
    return f"{int(n):,}원"


def to_og_jpg(src: Path, dst: Path, anchor: float = 0.5) -> tuple[int, int]:
    """원본 이미지를 800×419(1.91:1) JPG로 자른다(가운데 기준, 투명 배경은 흰색)."""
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
            nw = max(1, round(h * tw / th))
            x0 = round((w - nw) * 0.5)
            im = im.crop((x0, 0, x0 + nw, h))
        else:
            nh = max(1, round(w * th / tw))
            y0 = round((h - nh) * max(0.0, min(1.0, anchor)))
            im = im.crop((0, y0, w, y0 + nh))
        im = im.resize((tw, th), Image.LANCZOS)
        dst.parent.mkdir(parents=True, exist_ok=True)
        im.save(dst, "JPEG", quality=OG_QUALITY, optimize=True, progressive=True)
        return im.size


def product_desc(item: dict, price_known: bool) -> str:
    """og:description — 데이터에 있는 상품명·가격·판매처만 쓴다."""
    parts = [str(item.get("name") or item.get("short") or "")]
    if price_known:
        p = f"{won(item['price'])}"
        if item.get("origPrice") and item["origPrice"] > item["price"] and item.get("discount"):
            p += f" (정가 {won(item['origPrice'])}, {item['discount']}% 할인)"
        parts.append(p)
    else:
        parts.append("가격 미확인 · 쿠팡 검색 링크" if item.get("search") else "가격 미확인")
    seller = item.get("seller") or "쿠팡"
    parts.append(seller)
    return " — ".join([parts[0], " · ".join(parts[1:])])


def product_title(item: dict, price_known: bool) -> str:
    short = item.get("short") or item.get("name") or "상품"
    if price_known:
        return f"{short} {won(item['price'])} · {SITE_NAME}"
    return f"{short} · {SITE_NAME}"


def product_page(pid: str, title: str, desc: str, img_url: str,
                 img_size: tuple[int, int], img_alt: str) -> str:
    page_url = f"{BASE}p/{pid}.html"
    target = f"../?p={pid}"
    target_js = json.dumps(target, ensure_ascii=False)
    w, h = img_size
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="noindex,follow">
<script src="../assets/analytics.js?v=20261219a1" data-page="share" data-set="{esc(pid)}"></script>
<link rel="canonical" href="{esc(page_url)}">
<meta http-equiv="refresh" content="0;url={esc(target)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{esc(SITE_NAME)}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{esc(img_url)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="{w}">
<meta property="og:image:height" content="{h}">
<meta property="og:image:alt" content="{esc(img_alt)}">
<meta property="og:url" content="{esc(page_url)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{esc(img_url)}">
<script>location.replace({target_js});</script>
</head>
<body>
<p>잠시 후 온핏의 ‘{esc(title.split(' · ')[0])}’ 상품으로 이동합니다. <a href="{esc(target)}">바로 보기</a></p>
</body>
</html>
"""


def image_size(path: Path) -> tuple[int, int]:
    with Image.open(path) as im:
        return im.size


def _url_to_file(loc: str) -> str | None:
    """sitemap <loc> → 저장소 안의 실제 파일 경로(상대 경로)."""
    if not loc.startswith(BASE):
        return None
    rel = loc[len(BASE):]
    if rel == "":
        return "index.html"
    if rel.endswith("/"):
        rel += "index.html"
    return rel


def _last_modified(path: str) -> str | None:
    """그 파일의 실제 마지막 수정일(KST, YYYY-MM-DD).

    git 이력이 있으면 그 파일을 마지막으로 바꾼 커밋 날짜를 쓴다. 아직 커밋하지 않은
    변경이 작업트리에 있으면 오늘 날짜(KST). git 을 쓸 수 없으면 None(기존 값 유지).
    """
    if not (ROOT / path).is_file():
        return None
    try:
        dirty = subprocess.run(
            ["git", "-C", str(ROOT), "status", "--porcelain", "--", path],
            capture_output=True, text=True, check=False,
        ).stdout.strip()
        if dirty:
            return datetime.now(KST).strftime("%Y-%m-%d")
        out = subprocess.run(
            ["git", "-C", str(ROOT), "log", "-1", "--format=%ct", "--", path],
            capture_output=True, text=True, check=False,
        ).stdout.strip()
    except OSError:
        return None
    if not out.isdigit():
        return None
    return datetime.fromtimestamp(int(out), KST).strftime("%Y-%m-%d")


def update_sitemap() -> int:
    """sitemap.xml 에서 /s/·/p/ 항목을 걷어내고, 남은 27개 URL의 lastmod를 실제 수정일로 맞춘다.

    /s/{세트ID}.html·/p/{상품ID}.html 는 <meta name="robots" content="noindex,follow"> 와
    0초 리다이렉트를 가진 공유 미리보기 페이지라 색인 대상이 아니다. sitemap에 남기면
    Search Console에 '제출된 URL에 noindex 태그가 있음'으로 대량 보고되므로, sitemap에는
    색인 가능한 페이지(홈·about·privacy·ad·living·posts)만 둔다(2026-12-27).
    lastmod 는 고정 상수(2026-12-21)로 다시 되돌리지 않고, URL에 해당하는 파일의
    git 마지막 커밋 날짜(커밋 전 변경은 오늘)로 매번 다시 계산한다(2026-12-27).
    """
    text = SITEMAP.read_text(encoding="utf-8") if SITEMAP.is_file() else (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n'
    )
    if "</urlset>" not in text:
        raise SystemExit("sitemap.xml 에 </urlset> 가 없습니다")
    # 이전에 넣은 /s/·/p/ 항목을 걷어낸다(다른 항목은 그대로 둔다)
    text = re.sub(r"\n?[ \t]*<url><loc>[^<]*/(?:s|p)/[^<]*</loc>[^\n]*</url>", "", text)
    # 닫는 태그 앞 빈 줄 정리
    text = re.sub(r"\n{3,}</urlset>", "\n</urlset>", text)

    def refresh(m: re.Match) -> str:
        loc, old = m.group(1), m.group(2)
        path = _url_to_file(loc)
        new = _last_modified(path) if path else None
        return f"<loc>{loc}</loc><lastmod>{new or old}</lastmod>"

    text = re.sub(r"<loc>([^<]*)</loc><lastmod>([^<]*)</lastmod>", refresh, text)
    SITEMAP.write_text(text, encoding="utf-8")
    return len(re.findall(r"<loc>", text))


def main() -> int:
    looks_data = json.loads(LOOKS.read_text(encoding="utf-8"))
    living_data = json.loads(LIVING.read_text(encoding="utf-8"))
    items = [it for it in looks_data.get("items") or [] if it.get("id")]
    looks = looks_data.get("looks") or []
    living_items = [it for it in living_data.get("items") or [] if it.get("id")]

    P_DIR.mkdir(parents=True, exist_ok=True)
    OG_DIR.mkdir(parents=True, exist_ok=True)

    # 상품 → 상품이 들어간 첫 세트(모델 컷 대체 이미지용, key 상품 세트 우선)
    look_by_item: dict[str, dict] = {}
    for look in looks:
        if look.get("hidden") or look.get("soldout"):
            continue
        for entry in look.get("items") or []:
            iid = entry.get("id") if isinstance(entry, dict) else entry
            if not iid:
                continue
            is_key = isinstance(entry, dict) and bool(entry.get("key"))
            if iid not in look_by_item or (is_key and not look_by_item[iid][1]):
                look_by_item[iid] = (look, is_key)

    home_og = OG_DIR / "home.jpg"
    if not home_og.is_file():
        raise SystemExit("assets/img/og/home.jpg 가 필요합니다 (scripts/build-share-pages.py 먼저 실행)")
    home_size = image_size(home_og)

    seen: set[str] = set()
    generated: list[str] = []
    converted = 0
    fallback_home = 0
    fallback_look = 0

    def emit(item: dict, source: str) -> None:
        nonlocal converted, fallback_home, fallback_look
        pid = str(item["id"]).strip()
        if not SAFE_ID.match(pid):
            raise SystemExit(f"상품 ID가 주소에 쓸 수 없는 형식입니다: {pid!r}")
        if pid in seen:
            raise SystemExit(f"상품 ID가 중복됩니다: {pid}")
        seen.add(pid)

        price_known = isinstance(item.get("price"), (int, float)) and item["price"] > 0
        src_rel = item.get("image")
        look_hit = look_by_item.get(pid) if source == "looks" else None
        look = look_hit[0] if look_hit else None

        if src_rel and (ROOT / src_rel).is_file():
            dst = OG_DIR / f"p-{pid}.jpg"
            size = to_og_jpg(ROOT / src_rel, dst)
            img_url = f"{BASE}assets/img/og/p-{pid}.jpg"
            img_alt = f"{item.get('name') or item.get('short') or '상품'} 상품 사진"
            converted += 1
        elif look and (OG_DIR / f"{look['id']}.jpg").is_file():
            size = image_size(OG_DIR / f"{look['id']}.jpg")
            img_url = f"{BASE}assets/img/og/{look['id']}.jpg"
            img_alt = look.get("modelAlt") or f"{look.get('name', '')} 모델 컷"
            fallback_look += 1
        else:
            size = home_size
            img_url = f"{BASE}assets/img/og/home.jpg"
            img_alt = f"{SITE_NAME} 대표 이미지"
            fallback_home += 1

        title = product_title(item, price_known)
        desc = product_desc(item, price_known)
        out = P_DIR / f"{pid}.html"
        out.write_text(product_page(pid, title, desc, img_url, size, img_alt), encoding="utf-8")
        generated.append(pid)

    for it in items:
        emit(it, "looks")
    for it in living_items:
        emit(it, "living")

    # 상품 목록에서 빠진 이전 산출물 정리
    for old in P_DIR.glob("*.html"):
        if old.stem not in seen:
            old.unlink()
            print(f"  removed stale p/{old.name}")
    for old in OG_DIR.glob("p-*.jpg"):
        if old.stem[2:] not in seen:
            old.unlink()
            print(f"  removed stale assets/img/og/{old.name}")

    total_urls = update_sitemap()

    print(f"상품 페이지: {len(generated)}개 (코디·뷰티 {len(items)} + 생활·핫딜 {len(living_items)})")
    print(f"  og 이미지 변환 {converted}개 · 세트 모델 컷 대체 {fallback_look}개 · 홈 대표 이미지 대체 {fallback_home}개")
    print(f"  sitemap.xml: <loc> {total_urls}개 (색인 대상만 — /s/·/p/ 제외)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

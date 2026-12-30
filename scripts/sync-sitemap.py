#!/usr/bin/env python3
"""온핏 — sitemap.xml을 '색인 대상 HTML' 기준으로 멱등 동기화한다. (2026-12-30 초안 — 저장소 반영 전 검토용)

색인 대상(아래를 전부 만족하는 HTML만 sitemap에 남긴다):
  1) http://onfit.kro.kr/ 로 200 전달되는 .html (정본 URL: index.html→BASE, ad/index.html→BASE+"ad/", posts/index.html→BASE+path)
  2) <meta name="robots"> 가 없거나 noindex 를 포함하지 않음
  3) <meta http-equiv="refresh"> · location.replace/href/assign 리다이렉트가 없음 (0초 리다이렉트 스텁 제외)
  4) <link rel="canonical"> 이 자기 URL 과 일치

동작(멱등):
  · 기존 sitemap.xml 항목 순서·포맷(2칸 들여쓰기, <url><loc>…</loc><lastmod>…</lastmod></url> 한 줄) 유지
  · lastmod 는 그 파일의 git 마지막 커밋 시각(KST 날짜). 커밋 전 작업트리 변경이 있으면 오늘(KST)
    — scripts/build-product-pages.py 의 _last_modified() 와 같은 규칙
  · 색인 대상이 아닌 기존 항목은 제거(예: 페이지가 noindex/리다이렉트로 바뀌거나 삭제됨)
  · 누락된 색인 대상은 같은 첫 경로 그룹(예: living)의 마지막 항목 뒤에 삽입, 그룹이 없으면 </urlset> 앞
  · 결과가 현재 파일과 바이트까지 같으면 쓰지 않는다 — 두 번 실행해도 동일

사용:   python3 scripts/sync-sitemap.py            # sitemap.xml 갱신
        python3 scripts/sync-sitemap.py --check    # 바뀌어야 하면 exit 1 (CI·검증용, 파일은 쓰지 않음)
        python3 scripts/sync-sitemap.py --root /path/to/repo   # 다른 체크아웃에 대해 실행(테스트용)
의존성: 표준 라이브러리 + git 만 사용(PIL 불필요) — build-product-pages.py 와 달리 p/·og 이미지를 건드리지 않는다.
"""
from __future__ import annotations

import argparse
import re
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

BASE = "http://onfit.kro.kr/"   # HTTPS 인증서가 onfit.kro.kr 로 발급되지 않아 http 기준 (2026-12-30 확인)
KST = timezone(timedelta(hours=9))
XML_HEAD = '<?xml version="1.0" encoding="UTF-8"?>'
URLSET_OPEN = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
URLSET_CLOSE = "</urlset>"

URL_LINE = re.compile(r"^  <url><loc>([^<]*)</loc><lastmod>([^<]*)</lastmod></url>$")
ROBOTS = re.compile(r'<meta\s+name=["\']robots["\']\s+content=["\']([^"\']*)["\']', re.I)
CANON = re.compile(r'<link\s+rel=["\']canonical["\']\s+href=["\']([^"\']*)["\']', re.I)
REFRESH = re.compile(r'<meta\s+http-equiv=["\']refresh["\']', re.I)
JS_REDIR = re.compile(r'location\.(?:replace|href|assign)\s*[\(=]', re.I)


def _git(root: Path, *args: str) -> str:
    r = subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True, check=False)
    return r.stdout if r.returncode == 0 else ""


def self_urls(path: str) -> list[str]:
    """그 파일이 200으로 전달되는 자기 URL 후보.

    · index.html → BASE (루트), ad/index.html → BASE+"ad/" (디렉터리 URL이 정본)
    · posts/index.html 은 예외적으로 파일 URL이 정본(canonical) → BASE+path 도 후보로 인정
    """
    if path == "index.html":
        return [BASE, BASE + "index.html"]
    if path.endswith("/index.html"):
        return [BASE + path[: -len("index.html")], BASE + path]
    return [BASE + path]


def page_text(root: Path, path: str) -> str:
    """작업트리에 있으면 그 파일, 스파스 체크아웃처럼 빠져 있으면 git 인덱스 내용을 읽는다."""
    p = root / path
    if p.is_file():
        return p.read_text(encoding="utf-8", errors="replace")
    return _git(root, "show", f":{path}")


def check_eligible(root: Path, path: str) -> tuple[str | None, str]:
    """(URL, "") 이면 색인 대상. 아니면 (None, 사유)."""
    if path.startswith(("s/", "p/")):
        return None, "공유·직링크 스텁(/s/·/p/)"
    text = page_text(root, path)
    m = ROBOTS.search(text)
    if m and "noindex" in m.group(1).lower():
        return None, f"robots={m.group(1)}"
    if REFRESH.search(text) or JS_REDIR.search(text):
        return None, "리다이렉트(meta refresh/JS)"
    c = CANON.search(text)
    if not c:
        return None, "canonical 없음"
    url = c.group(1)
    if url not in self_urls(path):
        return None, f"canonical 불일치({url})"
    return url, ""


def last_modified(root: Path, path: str) -> str:
    """그 파일의 마지막 수정일(KST, YYYY-MM-DD)."""
    if _git(root, "status", "--porcelain", "--", path).strip():
        return datetime.now(KST).strftime("%Y-%m-%d")
    out = _git(root, "log", "-1", "--format=%ct", "--", path).strip()
    if out.isdigit():
        return datetime.fromtimestamp(int(out), KST).strftime("%Y-%m-%d")
    return datetime.now(KST).strftime("%Y-%m-%d")


def group_of(url: str) -> str:
    rel = url[len(BASE):] if url.startswith(BASE) else url
    return rel.split("/", 1)[0] if "/" in rel else ""


def parse_sitemap(text: str) -> list[tuple[str, str]]:
    lines = text.splitlines()
    body = [ln for ln in lines if ln.startswith("  <url>") or ln.startswith("<url>")]
    if len(body) != len(re.findall(r"<url>", text)):
        raise SystemExit("sitemap.xml 에 예상하지 못한 <url> 형식이 있습니다 — 손대지 말고 먼저 형식을 확인하세요")
    out = []
    for ln in body:
        m = URL_LINE.match(ln)
        if not m:
            raise SystemExit(f"sitemap.xml 줄 형식이 예상과 다릅니다: {ln!r}")
        out.append((m.group(1), m.group(2)))
    return out


def build_sitemap(root: Path, text: str) -> tuple[str, dict]:
    paths = [p for p in _git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "*.html").split("\0") if p]
    eligible: dict[str, str] = {}
    skipped: list[tuple[str, str]] = []
    for path in sorted(set(paths)):
        if not path.endswith(".html"):
            continue
        url, why = check_eligible(root, path)
        if url:
            eligible[url] = path
        else:
            skipped.append((path, why))

    existing = parse_sitemap(text)
    existing_locs = [loc for loc, _ in existing]

    entries: list[str] = [loc for loc in existing_locs if loc in eligible]   # 기존 순서 유지 + 비대상 제거
    added = sorted(u for u in eligible if u not in existing_locs)
    for u in added:
        g = group_of(u)
        same = [i for i, loc in enumerate(entries) if group_of(loc) == g]
        if same:
            entries.insert(same[-1] + 1, u)
        else:
            entries.append(u)

    out_lines = [XML_HEAD, URLSET_OPEN]
    for loc in entries:
        out_lines.append(f"  <url><loc>{loc}</loc><lastmod>{last_modified(root, eligible[loc])}</lastmod></url>")
    out_lines.append(URLSET_CLOSE)
    new_text = "\n".join(out_lines) + "\n"
    info = dict(existing=existing_locs, entries=entries, added=added,
                removed=[l for l in existing_locs if l not in eligible],
                eligible=len(eligible), skipped=skipped)
    return new_text, info


def main() -> int:
    ap = argparse.ArgumentParser(description="온핏 sitemap.xml 색인 대상 동기화(멱등)")
    ap.add_argument("--check", action="store_true", help="바뀌어야 하면 exit 1 (파일은 쓰지 않음)")
    ap.add_argument("--root", default=str(Path(__file__).resolve().parent.parent), help="저장소 루트(기본: 이 스크립트의 상위 폴더)")
    args = ap.parse_args()
    root = Path(args.root).resolve()
    sitemap = root / "sitemap.xml"

    old_text = sitemap.read_text(encoding="utf-8") if sitemap.is_file() else f"{XML_HEAD}\n{URLSET_OPEN}\n{URLSET_CLOSE}\n"
    new_text, info = build_sitemap(root, old_text)
    changed = new_text != old_text
    stub = sum(1 for p, w in info["skipped"] if w.startswith("공유·직링크"))
    other = [(p, w) for p, w in info["skipped"] if not w.startswith("공유·직링크")]

    if args.check:
        print(f"sitemap.xml: {'변경 필요' if changed else '최신'} — 현재 {len(info['existing'])}개 → {len(info['entries'])}개 (색인 대상 {info['eligible']}개, 스텁 제외 {stub}개)")
        return 1 if changed else 0

    if changed:
        sitemap.write_text(new_text, encoding="utf-8")
    print(f"sitemap.xml: {len(info['existing'])} → {len(info['entries'])}개 URL ({'갱신' if changed else '변경 없음'})")
    print(f"  색인 대상 {info['eligible']}개 · 스텁(/s/·/p/) 제외 {stub}개 · 기타 제외 {len(other)}개")
    for u in info["added"]:
        print(f"  + 추가 {u}")
    for u in info["removed"]:
        print(f"  - 제거 {u}")
    for p, w in other:
        print(f"  · 제외 {p} — {w}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

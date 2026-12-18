#!/usr/bin/env python3
"""온핏 관리자 페이지 비밀번호 검증값 생성 → assets/admin-auth.js

- vault 이름 있는 비밀값 ONFIT_ADMIN_PASSWORD 의 값을 환경변수에서 읽는다.
- 임의의 솔트(16바이트 hex)를 만들어 sha256(salt + ':' + 비밀번호) 해시만 파일에 쓴다.
- 값과 해시는 콘솔에 출력하지 않는다.
- 비밀번호를 바꾸려면: vault 의 ONFIT_ADMIN_PASSWORD 값을 바꾼 뒤 이 스크립트를 다시 실행한다.
    python3 scripts/build-admin-auth.py
"""
from __future__ import annotations

import hashlib
import json
import os
import secrets
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "admin-auth.js"


def main() -> int:
    pw = os.environ.get("ONFIT_ADMIN_PASSWORD") or ""
    if len(pw) < 6:
        sys.stderr.write(
            "ONFIT_ADMIN_PASSWORD 값이 비어 있어 중단합니다. "
            "vault 에 값을 넣은 뒤 다시 실행하세요. (값을 지어내지 않았습니다)\n"
        )
        return 2
    salt = secrets.token_hex(16)
    digest = hashlib.sha256((salt + ":" + pw).encode("utf-8")).hexdigest()
    js = (
        "/* 온핏 관리자 페이지 비밀번호 검증값 — 자동 생성. 손으로 고치지 마세요.\n"
        "   생성: python3 scripts/build-admin-auth.py (값: vault 이름 있는 비밀값 ONFIT_ADMIN_PASSWORD)\n"
        "   검증: sha256(salt + ':' + 입력한 비밀번호) === hash\n"
        "   비밀번호 변경(페이지 안 기능)은 이 브라우저 localStorage(onfit_admin_pw_v1)에 따로 저장된다. */\n"
        "window.ONFIT_ADMIN_AUTH = " + json.dumps({"v": 1, "algo": "SHA-256", "salt": salt, "hash": digest}, indent=2) + ";\n"
    )
    OUT.write_text(js, encoding="utf-8")
    sys.stderr.write("assets/admin-auth.js 를 갱신했습니다.\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

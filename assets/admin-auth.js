/* 온핏 관리자 페이지 비밀번호 검증값 — 자동 생성. 손으로 고치지 마세요.
   생성: python3 scripts/build-admin-auth.py (값: vault 이름 있는 비밀값 ONFIT_ADMIN_PASSWORD)
   검증: sha256(salt + ':' + 입력한 비밀번호) === hash
   비밀번호 변경(페이지 안 기능)은 이 브라우저 localStorage(onfit_admin_pw_v1)에 따로 저장된다. */
window.ONFIT_ADMIN_AUTH = {
  "v": 1,
  "algo": "SHA-256",
  "salt": "e723a46e6fe4e900d0d07c3480654a80",
  "hash": "5fad289617d539f518d454595c3815e058ede5bd9b9a81d3c6c1ebb634fd4743"
};

/* 온핏 ONFIT 공용 설정 — 통계 집계(analytics.js) · 관리자 편집 반영(edits.js) · 관리자 페이지(admin.html)
   ─────────────────────────────────────────────────────────────────────────────
   Supabase 프로젝트를 만든 뒤 아래 두 값을 채워 넣으면 자동으로 켜집니다.
     1) supabaseUrl    : 예) 'https://abcdefghijkl.supabase.co'
     2) supabaseAnonKey: Supabase → Settings → API 의 anon public key (공개돼도 되는 키)
   비어 있으면(지금 상태) 모든 기능은 이 브라우저(localStorage)에서만 동작합니다.
   ※ service_role 키(비밀 키)는 절대 여기에 넣지 마세요.
   ─────────────────────────────────────────────────────────────────────────────
   Supabase 에 만들어야 하는 표·정책은 work/supabase/002_init_analytics_admin.sql 참고
   (analytics_events · set_edits) */
window.ONFIT_CONFIG = {
  supabaseUrl: 'https://yyutbpzzapfbgtcdmtwi.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5dXRicHp6YXBmYmd0Y2RtdHdpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NzMxNTMsImV4cCI6MjExMzM0OTE1M30.8xJHLAN-qI-J6ZaN8Yw0oeG5Jork0ZxIALvPTXsU3Es',
  // 카카오디벨로퍼스 앱 '온핏 ONFIT'(앱 ID 1706842) JavaScript 키 — 카카오톡 공유 버튼용 공개 키
  kakaoJsKey: '923319bf9eac7232da7148b56af54870'
};

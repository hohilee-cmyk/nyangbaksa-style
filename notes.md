# 운영 메모 — 링크·가격 확인 기록 (2026-12-17)

> 📋 **온핏 이미지·콘텐츠 업로드 검수지침(2026-12-22 확정)**: [docs/onfit-upload-audit-guide.md](docs/onfit-upload-audit-guide.md) — 상황·의상 일치(홈웨어/로브·정장·레이스 캐미솔·2줄 이상 목걸이 금지), 고정 모델 얼굴, dHash-16 ≤ 10 복제 컷 자동 반려, 900×1200 WebP·무채색 배경.

## 확인한 경로와 한계

- 쿠팡 파트너스 로그인 정상(`AF9747118`). `간편 링크 만들기` / 상품 링크 → `링크 생성` 모두 동작.
- **상품 검색은 2026-12-17 저녁 현재 결과가 0건**입니다. `여성 니트`, `니트`, `가습기`, `립밤` 네 키워드를 카테고리 지정·미지정으로 각각 검색해 모두 "0개의 검색결과"였습니다. 같은 날 00:58 기록에는 `partners.coupang.com/api/v1/search` 가 403으로 남아 있습니다.
- `www.coupang.com`, `m.coupang.com` 상품 페이지는 이 환경에서 "요청하신 페이지의 사용권한이 없습니다"(Akamai)로 막혀 가격·상품명을 상품 페이지에서 직접 확인할 수 없었습니다. 그래서 가격·상품명·사진은 **파트너스 '베스트 상품'(골드박스·패션) 화면 값과 `링크 생성` 응답의 `product[...]` 값**만 사용했습니다.

## 발급·검증한 단축 링크 (13개)

모두 `curl -s -o /dev/null -D - ... -A 'Mozilla/5.0'` 로 **HTTP 302 + `lptag=AF9747118`**, 리다이렉트의 `ctag` 가 상품 ID와 일치하는 것을 확인했습니다(2026-12-17 20:13).

| # | 상품명(파트너스 표기) | 가격 | 정가 | 할인 | productId | 단축 링크 | 사진 |
|---|---|---|---|---|---|---|---|
| 1 | 라뷰드 2개 세트 슬림핏 프릴 골지 니트 목폴라 데일리 목티 | 19,800 | 95,240 | 79% | 9041826436 | https://link.coupang.com/a/jysOa36D5E | assets/img/knit.jpg |
| 2 | 럭키제이 여성 겨울 기모 패치 맨투맨 레터링 루즈핏 캐주얼 티셔츠 | 22,800 | 98,000 | 77% | 9803080445 | https://link.coupang.com/a/jysQT45b7A | assets/img/sweatshirt.jpg |
| 3 | FISIVER 진주 귀걸이 5종세트 | 9,900 | 29,800 | – | 9475216089 | https://link.coupang.com/a/jysSkX5iua | assets/img/earrings.jpg |
| 4 | 스위스톤 대용량 노트북 백팩 확장형 ST4D18 | 29,800 | 98,000 | 70% | 9152056213 | https://link.coupang.com/a/jysTDY9W7E | assets/img/backpack.jpg |
| 5 | 양과말 털빠짐없는 무압박 수면양말 4P | 7,900 | 31,900 | 75% | 9778312226 | https://link.coupang.com/a/jysUGyBqNM | assets/img/socks.jpg |
| 6 | LANGDOO 26구역 발열조끼 남녀공용 4구역 독립제어 3단계 온도조절 USB/DC 겸용 | 29,800 | 173,900 | 83% | 9794366097 | https://link.coupang.com/a/jysVFDcnYq | assets/img/vest.jpg |
| 7 | 라세르 겨울 방한 기모 바라클라바 | 9,800 | 65,000 | 85% | 8384438668 | https://link.coupang.com/a/jysWHH6qcK | assets/img/balaclava.jpg |
| 8 | 라이프컴바인 1+1 남성벨트 남자 허리띠 정장 가죽 | 9,800 | 65,000 | 85% | 8174334666 | https://link.coupang.com/a/jysXUxP8Zo | assets/img/belt.jpg |
| 9 | 마인드브릿지 남녀공용 통기성 고밀도 20수 순면 기본 반팔티 티셔츠 3팩 MATS0101 | 13,300 | 19,900 | 33% | 4369073195 | https://link.coupang.com/a/jys2YtlcXd | assets/img/tshirt.jpg |
| 10 | 에이지투웨니스 샤이닝 드롭 에디션 뉴오리지널 에센스 커버 팩트 케이스 + 리필 12.5g x 3p, 23호 핑크라떼 | 22,900 | 45,000 | 49% | 9310222939 | https://link.coupang.com/a/jysYUTKCPY | assets/img/cushion.jpg |
| 11 | 헤어플러스 단백질 본드 앰플 헤어에센스, 145ml | 9,900 | 12,400 | 20% | 8239472865 | https://link.coupang.com/a/jysZ02w1YG | assets/img/hair_essence.jpg |
| 12 | 팬틴 극손상케어 컨디셔너, 1.8L | 13,900 | 18,900 | 26% | 8085379688 | https://link.coupang.com/a/jys1aVFJfg | assets/img/conditioner.jpg |
| 13 | 미샤 롱웨어 젤 펜슬 라이너 0.14g, 피칸브라운 | 3,910 | 8,000 | 51% | 140401459 | https://link.coupang.com/a/jys15xIaRw | assets/img/liner.jpg |

모두 3만 원 이하이며 고가 브랜드·정품 이슈·해외직구·리퍼 상품이 아닙니다.

## 화장품 기능성 표시 확인 결과

상품 페이지가 막혀 **4개 화장품 모두 판매 페이지의 기능성화장품 표시를 직접 확인하지 못했습니다.** 그래서 사이트에는 효능·기능성 문구를 한 줄도 쓰지 않았고, `data/looks.json` 의 `functionality` 필드에 "확인하지 못함"으로 남겼습니다. 검색·상품 페이지가 복구되면 제품별로 확인해, 기능성 표시가 있는 제품만 판매 페이지 문구를 그대로 인용(출처 표시)할 수 있습니다.

## 검색 복구 시 추가할 목록 (지금은 상품이 없어 세트에 넣지 않음)

| 축 | 카테고리 | 찾을 상품 | 붙일 자리 |
|---|---|---|---|
| 코디 | 아우터 | 겨울 코트(여성) — 3만 원 이하 | '겨울 출근 니트' 세트 확장, 레이어링 글 |
| 코디 | 하의 | 슬랙스·와이드 팬츠(여성/남성) | 출근 세트 2종 |
| 코디 | 가방 | 여성 크로스백·토트백 | 출근 세트, 색 글 |
| 코디 | 신발 | 방한 부츠·스니커즈 | 방한 세트 |
| 코디 | 소품 | 목도리·장갑 | 방한 세트 |
| 뷰티 | 립 | 립밤·틴트·립스틱 (색 3종) | '립 3색' 뷰티 세트 + 립 글 |
| 뷰티 | 스킨케어 | 토너·로션·크림 | '건조한 날 기초 3단계' 세트 + 기초 순서 글 |
| 뷰티 | 클렌징 | 클렌징폼·클렌징오일 | 기초 세트 1단계 |
| 뷰티 | 베이스 | 컨실러·파우더 | '5분 베이스' 확장 |

> 뷰티 필터의 `립`·`스킨케어·클렌징` 은 지금 세트가 없어 "아직 없습니다" 안내가 나옵니다. 위 상품이 확보되면 세트를 추가하는 것만으로 채워집니다.

## 2026-12-18 추가 — 네이버 브랜드커넥트 뷰티 2종

| # | 상품 | 가격(확인값) | 어필리에잇 | 세트 | 이미지 |
|---|---|---|---|---|---|
| 4 | 이니스프리 화산송이 바하 모공 블랙헤드 폼클렌징 150g, 2개 | 13,000원 (정가 26,000원) | `1028994012912032` | `beauty-cleansing` 1단계 | `assets/img/cleansing-foam.jpg`, `beauty-cleansing.jpg` |
| 5 | 동국제약 센텔리안24 마데카크림 타임리버스 시즌7 50ml, 1개 | 21,400원 (무료배송, 링크 기본값은 2개 39,800원) | `1028994063923040` | `beauty-daily-moisture` 2단계 | `assets/img/madeca-cream.jpg` (640×640, 판매처 갤러리 튜브 1개 컷) |

- 두 상품 모두 판매 페이지 **상품정보에서 기능성화장품 표시를 확인하지 못해** `functionality` 에 그대로 적고 효능 문구는 쓰지 않았다.
- 세트 `beauty-daily-moisture`("세안 후 1분 — 보습 마무리", `daily` · `calm`)는 1단계 이니스프리 클렌징폼 + 2단계 마데카크림, 합계 34,400원. 390px 검증 캡처는 `shots/20261218-390-beauty-madeca*.png`.

## 2026-12-18 추가 — 빈 상황 5개 코디 세트 (기존 상품만 재사용)

| 상황(인덱스 key) | 감정 | 세트 id | 구성(기존 상품 id) | 합계 |
|---|---|---|---|---|
| 경조사 `ceremony` | 차분함 | `style-ceremony-guest` | coat-charcoal-w 55,920 + knit 19,800 + slacks-wide 24,300 | 100,020원 |
| 면접 `interview` | 자신감 | `style-interview-turtleneck` | turtleneck-men 25,030 + slacks-men 19,900 + derby-men 49,380 | 94,310원 |
| 여행 `travel` | 편안함 | `style-travel-longflight` | puffer-long 34,020 + sweatshirt 22,800 + backpack 29,800 | 86,620원 |
| 소개팅 `blinddate` | 설렘 | `style-blinddate-cardigan` | cardigan-knit 19,000 + slacks-wide 24,300 + boots-ankle 22,000 | 65,300원 |
| 데이트 `date` | 여유 | `style-date-camel-sage` | coat-camel 54,000 + sweatshirt-boa 20,160 + scarf-knit 8,900 | 83,060원 |

- 새 상품 링크·가격 확인은 하지 않았습니다. 위 금액은 `data/looks.json` 의 `items[].price` 를 그대로 더한 값입니다.
- 이 5세트는 **모델 착장 컷이 없습니다**. 가짜 착장 사진을 만들지 않고, 상품 사진 3장을 01·02·03 으로 놓은 구성 패널로 그립니다(`assets/app.js` `buildLook` / `assets/style.css` `.shot--set`).
- 상황어 `주말` → **`나들이`**(key `outing`)로 바꿨습니다. `주말·주말룩·주말코디`는 `aliases` 로 남겨 검색은 그대로 걸립니다.
- 남은 0세트 상황: **상견례(`inlaws`) · 나들이(`outing`)** — 감정은 8개 모두 세트가 있습니다.

## 이미지

- 상품 사진 13장: 쿠팡 CDN(파트너스 응답 `product[image]`)의 `212x212ex` → `492x492ex` 로 받아 492×492 JPEG(품질 85)로 저장. 외부 핫링크 없음.
- 냥박사 4인 캐릭터: `youtube/characters/*.png` 를 이어 붙인 `assets/img/brand-cast.png`(275×110)와 개별 `char-*.png`. 새로 생성한 AI 이미지는 없습니다.
- 표·색 팔레트·단계 목록은 모두 HTML/CSS 로 만든 도식입니다.

## 2026-12-18 추가 — 온남이·온순이 모델 컷 7장 (출근·파티·나들이)

두환님이 이름 붙인 고정 모델(남성 **온남이**, 여성 **온순이**)의 밝은 회색 스튜디오 컷을 사이트 자산으로 옮겨 세트 7개를 얹었습니다. 컷에 글자·로고·워터마크는 넣지 않았습니다.

| 세트 id | 상황(1) | 감정(1) | 대표 컷 | 원본 |
|---|---|---|---|---|
| `style-onsun-commute` | 출근 `work` | 차분함 `calm` | `assets/img/models/onsun-commute-look.jpg` (1200×800) | 0-onfit-coordi-cut.jpg |
| `style-onsun-party` | 파티 `gather` | 자신감 `confidence` | `onsun-party-look.webp` (900×1200) | 2-onfit-women-party.webp |
| `style-onsun-outing` | 나들이 `outing` | 여유 `ease` | `onsun-outing-look.jpg` (1200×800) | 0-winter-outing-coordi.jpg |
| `style-onal-outing` | 나들이 `outing` | 편안함 `comfort` | `onal-outing-look.webp` (900×1200) | 0-onfit-men-outing.webp |
| `beauty-onsun-commute` | 출근 `work` | 차분함 `calm` | `onsun-commute-beauty.jpg` (864×1152) | 0-onfit-beauty-cut.jpg |
| `beauty-onsun-party` | 파티 `gather` | 자신감 `confidence` | `onsun-party-beauty.webp` (900×1200) | 1-onfit-party-beauty.webp |
| `beauty-onsun-outing` | 나들이 `outing` | 산뜻함 `fresh` | `onsun-outing-beauty.jpg` (864×1152) | 0-winter-outing-beauty.jpg |

- **상품 링크·가격은 붙이지 않았습니다**(두환님 지시). `items: []` 인 스타일링 세트이고, 카드에 "스타일링만 담은 세트입니다" 안내만 둡니다. 그래서 `buildLook` 에 상품이 없을 때 구성 목록·세트 합계·"이 세트 상품 보기" 버튼을 그리지 않는 가드를 넣었습니다(합계 0원/빈 `#` 링크 방지).
- 가로형 컷(1200×800)은 4:5 칸에서 위아래가 다 보이는 대신 안내 캡션이 발끝을 덮어서, `.shot--wide`(이미지가 가로일 때 JS가 자동으로 붙임)에서 캡션을 사진 밑으로 내렸습니다.
- 상황 키는 기존 인덱스 키를 그대로 씁니다: 출근 `work`, 파티 `gather`. 이번에 나들이 `outing` 이 0세트에서 벗어났습니다(코디 2 + 뷰티 1). 남은 0세트는 상견례 `inlaws` 하나입니다.
- 필터 칩 이름 `회사` → **`데일리`** 로 바꿨습니다(두환님 지시, key `work` 유지). `SITUATION_LABEL.work`, `index.html` 칩, hero 기본 문구, README 표기를 함께 고쳤고 `index.json` `work` 의 검색어 `회사`·`오피스` 는 aliases 로 남겼습니다.
- 나들이에 세트가 생겨 `index.json` `outing` 의 `emptyHint`("지금은 「집」·「파티」 칩에서…")는 지웠습니다.
- 390px 검증: `shots/20261218-390-onfit-*.png`, 980px: `shots/20261218-980-onfit.png` (스크립트 `shots/run_verify_onfit*.py`). 콘솔 오류 0, 가로 넘침 없음.

## 2026-12-18 수정 — 온핏 필터·카테고리 UI (두환님 캡처 메모)

두환님이 모바일 캡처 2장에 적어 보낸 수정 사항을 반영했습니다.

1. **상단 상황·감정 인덱스에 `전체` 추가** — 상황 칩 줄 맨 앞에 `전체` 칩을 두었습니다. 인덱스 단어·검색과 성별·뷰티 카테고리 필터를 모두 풀어 모든 세트(코디 15·뷰티 8)를 다시 보여 줍니다. 아무 필터도 없을 때 `전체`가 켜진 상태입니다.
2. **카테고리 선택 즉시 아래 상품 변경** — 인덱스 칩(또는 검색)을 누르면 코디·뷰티 두 목록이 바로 그 태그 세트만 남도록 다시 그려집니다. 결과 중 사진이 있는 세트가 있으면 히어로도 그 세트로 바뀌고, 없으면 기본 대표 세트로 돌아갑니다. 상태 줄(`‘경조사’ — 코디 1세트 · 뷰티 0세트 [지우기]`)도 그대로 유지.
3. **세트 섹션의 중복 상황 칩 줄 삭제** — `코디 세트` 아래 `전체·데일리·데이트·모임·집`(`.chip-row--main`, `data-situation`) 줄을 지웠습니다. 성별 필터(`전체·여성·남성`)만 남습니다. 상황 필터는 상단 인덱스 하나로 통일.
4. **`코디 / 뷰티` 탭 위치** — 탭바를 히어로·AI 안내문 위에서 **그 아래(해당 카테고리 영역 맨 위)** 로 옮겼습니다. 스크롤 중에는 위에 고정되고, 다른 탭으로 옮기면 그 카테고리 시작점으로 스크롤됩니다. 탭 구성은 기존 그대로 `코디` / `뷰티` 두 개(전체 탭은 두지 않음 — 전체 보기는 상단 인덱스 `전체`가 담당).
5. 캐시 버전 `?v=20261218i` → `?v=20261218j` (index·about·privacy·posts 8편).

### 검증 (2026-12-18, 로컬 + 라이브)

- 390px 모바일·980px 데스크톱: 페이지 가로 넘침 0건(가로 스크롤 칩 줄 안쪽 넘침만 있음), 콘솔/JS 오류 0건. `shots/run_check_overflow.py` 로 390/360/980/1280 × index·about·privacy·글 페이지 모두 pageOverflow 0 확인.
- 필터 조합: 초기 전체(코디 15·뷰티 8, 인덱스 `전체` 켜짐) → 경조사(코디 1·뷰티 0) → 전체(15/8) → 출근(코디 5·뷰티 2) → 나들이(코디 2·뷰티 1) → 나들이+여성(1/1) → 나들이+남성(1/1) → 경조사+남성(0세트 안내) → 전체(15/8, 성별 전체로 초기화) → 뷰티 탭(8세트) → 출근(뷰티 2세트) → 베이스·눈매(2세트) → 코디 탭 복귀(5세트, 탭바 아래 코디 세트) → 검색 `출근 단정`(코디 2·뷰티 2, 히어로 변경) → 전체(15/8, 검색창 비움).
- 스크린샷: `shots/20261218-ui-390-*.png`, `shots/20261218-ui-980-*.png`, 결과 JSON `shots/20261218-ui-report.json`, 스크립트 `shots/run_verify_filters_ui.py`.

## 2026-12-18 추가 수정 — 감정 줄 `전체` 칩 + 코디/뷰티 탭 위치

두환님 추가 요청("사이트 감정부분도 전체가 있어야지", "코디 뷰티 선택박스는 인덱스 검색 위에 배치")을 반영했습니다.

1. **감정 줄 맨 앞에 `전체` 칩 추가** — `상황` 줄과 마찬가지로 `감정` 라벨 바로 뒤에 `전체` 칩이 있습니다. 초기에는 두 `전체` 칩 모두 켜짐(로즈 채움)입니다.
2. **상황·감정 2축 독립 필터** — 상황 칩을 고르면 `상황 > 전체`만 꺼지고 감정 선택은 그대로 남으며, 감정 칩을 고르면 `감정 > 전체`만 꺼집니다. 둘 다 고르면 둘 다 맞는 세트만(예: 출근 + 차분함 → 코디 2·뷰티 2, 검색 `출근 단정`과 같은 AND). `상황 > 전체`는 상황 선택을, `감정 > 전체`는 감정 선택을 풀고(검색어가 걸려 있으면 함께 비움), 다른 줄·성별·뷰티 카테고리 필터는 건드리지 않습니다. 상태 줄은 `‘출근 · 차분함’ — 코디 2세트 · 뷰티 2세트`.
3. **`코디 / 뷰티` 탭바 위치** — 헤더 바로 아래, 상황·감정 인덱스 검색 영역 **위**로 옮겼습니다. 스크롤 중에는 위에 고정되고, 탭을 바꾸면 그 카테고리 목록이 바로 보입니다(인덱스 필터·검색 결과 위에서 전환).
4. 캐시 버전 `?v=20261218j` → `?v=20261218k` (index·about·privacy·posts 8편).

### 검증 (2026-12-18)
- `shots/run_verify_emotion_all.py`: 390·980에서 초기 두 `전체` 켜짐 → 출근(상황 전체만 꺼짐, 5/2) → +차분함(감정 전체 꺼짐, 2/2) → 상황 전체(감정 유지, 3/3) → 감정 전체(둘 다 켜짐, 15/8) → 감정 단독 선택·해제 → 검색 `출근 단정`(두 전체 꺼짐, 2/2) → 감정 전체로 검색 해제(15/8) → 성별 필터와 독립 → 코디/뷰티 탭 전환·스크롤 고정 → 빈 조합(면접+설렘) 안내 모두 통과. 페이지 가로 넘침 0건, 콘솔 오류 0건.
- `shots/run_check_overflow.py`: 390/360/980/1280 × index·about·privacy·글 페이지 pageOverflow 0.
- 스크린샷: `shots/20261218-ui-emotion-all-390.png`, 결과 `shots/20261218-emotion-all-report.json`.

## 2026-12-18 추가 — 상견례(`inlaws`) 코디·뷰티 세트 (양이 초안 반영)

오늘 아침 가족 비서에게 받은 「온핏」 '상견례' 초안을 그대로 반영해 마지막 0세트 상황 `inlaws`를 채웠습니다. 이미지 생성·새 상품 링크 확인은 하지 않았습니다.

| 세트 id | 축 | 상황 · 감정 | 구성 | 이미지 |
|---|---|---|---|---|
| `style-inlaws-warm` | 코디 · 여성 | 상견례 `inlaws` · 차분함 `calm` | 오트밀(웜 아이보리) 울 블렌드 핸드메이드 롱 코트 / 소프트 크림 캐시미어 블렌드 보트넥 니트 / 모카 브라운 A라인 미디 플리츠 스커트 / 다크 브라운 스웨이드 로우힐 펌프스 (예상 가격대만) | 모델 컷 없음 → `pieces` 4항목 구성 패널 (같은 날 온순이 착장 컷 연결 — 아래 '모델 컷 2장' 참조) |
| `beauty-inlaws-glow` | 뷰티 · 베이스 | 상견례 `inlaws` · 여유 `ease` | 내추럴 글로우 리퀴드 파운데이션 / 소프트 피치 브라운 멀티 아이&치크 팔레트 / 로지 코랄 MLBB 모이스처 틴트 밤 (예상 가격대만) | `assets/img/models/onsun-outing-beauty.jpg` 재사용 (기존 로컬 컷, 새 생성 없음) |

- 두 세트 모두 `items: []` — 확인된 상품 링크·확정가가 없어 상품 목록·합계·구매 버튼을 붙이지 않았습니다. `note`에 예상 가격대 기준임을 밝혔습니다.
- 코디 세트는 초안 의상(오트밀 롱 코트·크림 보트넥·모카 브라운 미디 스커트·다크 브라운 로우힐)과 사진이 맞는 기존 컷이 없어 모델 컷을 재사용하지 않았습니다. 대신 새 필드 `pieces`(라벨·항목명·소재·예상 가격대)를 두어 01~04 목록 패널로 그립니다(`assets/app.js` `buildLook`, `assets/style.css` `.shot-pieces`). 이 세트가 히어로에 걸리면 다른 세트 사진이 남지 않도록 사진·스크림을 숨기고 문장 패널(`.hero--text`)로 보여 줍니다.
- 뷰티 세트는 톤(얇은 글로우 베이스·피치 브라운 눈·로지 코랄 립)이 맞는 기존 고정 모델 컷 `onsun-outing-beauty.jpg`를 다시 썼고, `modelAlt`·`modelMatch`를 이 컷 기준으로 적었습니다.
- `data/index.json` `inlaws` 별칭에 `상견례코디`·`상견례메이크업`을 추가했습니다. (이제 상황 11개 모두 세트가 있습니다: 코디 16 · 뷰티 9)
- `loadIndex`가 끝날 때 `setHero(state.axis)`를 다시 불러, `?set=` 딥링크로 바로 열어도 히어로 상황 이름이 `inlaws` key 대신 `상견례` label 로 나오게 했습니다.
- 캐시 버전: `index.html` `?v=20261218dl3` → `?v=20261218dl4`.
- 검증: `shots/run_verify_inlaws.py` → `shots/20261218-inlaws-report.json`. 390·980에서 칩 `상견례` 필터(코디 1·뷰티 1), `?set=style-inlaws-warm` / `?set=beauty-inlaws-glow` 딥링크, 검색 `상견례`·`상견례코디`, 가로 넘침 0, 콘솔/JS 오류 0, 깨진 이미지 0. 스크린샷 `shots/20261218-390-inlaws-*.png`, `shots/20261218-980-inlaws-*.png`.

## 2026-12-18 추가 — 데일리(`daily`) 여성 코디 · 경조사(`ceremony`) 남성 하객 세트 (양이·뽀송 초안 반영)

양이(김은정 님의 피클)와 뽀송(이채원 님의 피클)에게서 받은 초안 2개를 그대로 반영했습니다. 새 이미지 생성·새 상품 링크 확인은 하지 않았습니다.

| 세트 id | 축 | 상황 · 감정 | 구성 | 이미지 |
|---|---|---|---|---|
| `style-daily-camel-cream` | 코디 · 여성 | 데일리 `daily` · 여유 `ease` | 카멜 롱 울 코트 13만~22만 원대 / 크림 골지 목폴라 니트 4만~8만 원대 / 블랙 와이드 슬랙스 4만~7만 원대 / 블랙 레더 앵클 부츠 6만~10만 원대 (예상 가격대만) | 기존 컷 `assets/img/models/style-turtleneck.webp` 재사용 |
| `style-ceremony-men-navy` | 코디 · 남성 | 경조사 `ceremony` · 차분함 `calm` | 다크 네이비 싱글 체스터필드 코트 / 웜 아이보리 하이게이지 모크넥 니트 / 차콜 그레이 울 테이퍼드 슬랙스 / 블랙 플레인 토 더비 슈즈 (소재만, 가격 미확인) | 맞는 온남이 컷 없음 → `pieces` 4항목 구성 패널 (같은 날 뽀송 착장 컷 연결 — 아래 '모델 컷 2장' 참조) |

- 두 세트 모두 `items: []` — 확인된 상품 링크·확정가가 없어 상품 목록·세트 합계·구매 버튼을 붙이지 않았습니다.
- **데일리 세트는 사진과 같은 차림의 확정 상품이 이미 있습니다**: `coat-camel` 54,000 + `knit` 19,800 + `slacks-wide` 24,300 + `boots-ankle` 22,000 = **120,100원**. 두환님이 확인하면 `items` 로 옮겨 구매 버튼을 붙일 수 있습니다. 사진에 함께 보이는 크림 목도리(`scarf-knit`)와 검정 백팩은 구성에서 뺐습니다.
- 같은 컷을 `style-turtleneck`(출근 `work`)과 데일리 세트가 함께 씁니다. 새 컷 생성 없이 진행한 결과라 두 카드의 사진이 같습니다 — 데일리용 컷이 생기면 `modelImage`·`modelAlt`·`modelMatch` 만 바꾸면 됩니다.
- 온남이 컷 중 하객 톤(네이비 체스터필드 + 아이보리 모크넥)과 맞는 것이 없고(`style-men-vest` 는 네이비 코트·검정 터틀넥·발열조끼), 가상 착장 합성은 쓰지 않는 규칙이라 `style-inlaws-warm` 과 같은 01~04 구성 항목 패널로 그립니다.
- `data/index.json` 은 고치지 않았습니다 — `daily`·`ceremony` 단어와 `하객·하객룩·결혼식·돌잔치` 별칭이 이미 있어 칩·검색이 자동으로 붙습니다. `?v=` 캐시 버전도 그대로입니다(바뀐 것은 `cache: 'no-store'` 로 읽는 `data/looks.json` 뿐).
- 이제 상황 11개 모두 코디·뷰티 세트가 있고, 경조사·데일리는 남녀 코디가 각각 있습니다(코디 18 · 뷰티 9).

### 검증 (2026-12-18, 로컬 390·980)

- 초기 27장(코디 18 · 뷰티 9) → 칩 `데일리` 코디 1 · 뷰티 3 → 칩 `경조사` 코디 2 · 뷰티 0 → `경조사`+`남성` 코디 1.
- `?set=style-daily-camel-cream`: 히어로가 모델 컷으로 바뀌고 `구성 4종`·합계 없음. `?set=style-ceremony-men-navy`: 히어로 문장 패널(`.hero--text`), 카드에 구성 항목 4개(`02 상의` … `04 신발`)·`세트 구성 항목 · 모델 착장 컷 아님` 캡션.
- 검색 `데일리`(코디 1·뷰티 3) · `하객룩`(코디 2) · `남자 하객`(코디 1, 남성 세트만).
- 390·980 가로 넘침 0건, 콘솔/JS 오류 0건, 깨진 이미지 0건. 스크린샷 `shots/20261218-390-new-*.png`·`shots/20261218-980-new-*.png`, 결과 `shots/20261218-new-sets-report.json`, 스크립트 `shots/run_verify_new_sets.py`.

## 2026-12-18 추가 — 모델 컷 2장 연결 (상견례 온순이 · 남성 경조사)

뽀송(이채원 님)·양이(김은정 님)에게서 스튜디오 컷 2장이 도착해 방금 올린 두 세트에 연결했습니다. 컷은 받은 그대로 쓰고 새로 만들지 않았습니다.

| 세트 | 원본 | 저장 파일 | 크기·용량 |
|---|---|---|---|
| `style-inlaws-warm` | `0-style-inlaws-warm.webp` | `assets/img/models/style-inlaws-warm.webp` | 900×1200 · 35KB (원본 그대로) |
| `style-ceremony-men-navy` | `0-onfit-onnam-cut.jpg` (864×1152 JPG 449KB) | `assets/img/models/onnam-ceremony.webp` | 864×1152 · 23KB (WebP 품질 82) |

- 상견례 컷은 **온순이**(검은 짧은 웨이브 단발)가 초안 그대로 오트밀 롱 코트·크림 보트넥·모카 미디 플리츠 스커트·다크 브라운 스웨이드 펌프스를 입은 전신 컷입니다. `modelImage`·`modelAlt`·`modelMatch` 를 이 컷 기준으로 적고 `imageNote`(구성 항목 캡션)는 지워 기본 캡션 `AI 생성 이미지 · 실제 인물 아님` 으로 돌렸습니다.
- 남성 컷은 초안 의상(다크 네이비 체스터필드 코트 오픈·웜 아이보리 모크넥·차콜 테이퍼드 슬랙스·블랙 플레인 토 더비)과 정확히 맞습니다. 다만 **얼굴·머리가 고정 모델 온남이(반삭·링 귀걸이·회색 스튜디오)와 다릅니다** — 옆으로 가른 머리, 귀걸이 없음, 베이지 배경. 뽀송에게 온남이 기준 재제작을 요청할 수 있고, 새 컷이 오면 `onnam-ceremony.webp` 파일만 바꾸면 됩니다.
- 두 세트 모두 착장 컷이 생기면서 **구성 항목 패널(`.shot-pieces`)이 카드에서 사라집니다**(`buildLook` 은 `modelImage` 가 있으면 사진을 그립니다). 그래서 구성·예상 가격대는 `note` 로 옮겨 적었습니다 — 상견례는 코트 15만~25만 원 · 니트 6만~10만 원 · 스커트 5만~9만 원 · 로우힐 6만~11만 원, 남성은 소재만.
- `pieces` 배열은 지우지 않고 남겨 두었습니다(상품이 확인되면 `items` 로 옮길 자리, 컷을 되돌리면 다시 패널로 그려짐).
- 히어로: 상견례 칩·`?set=style-inlaws-warm`, 경조사+남성·`?set=style-ceremony-men-navy` 모두 문장 패널(`.hero--text`)에서 **사진 히어로**로 바뀌었습니다.

### 검증 (2026-12-18, 로컬 390·980)

- 초기 27장(코디 18 · 뷰티 9) · 상견례 칩 코디 1·뷰티 1 · 경조사+남성 코디 1.
- 두 세트 카드: `shotImg` 로드 성공(`900x1200`·`864x1152`), 구성 항목 패널 0개, 캡션 `AI 생성 이미지 · 실제 인물 아님`, 합계·구매 버튼 없음, 카드 오른쪽 넘침 없음.
- 히어로 `imgSrc`·`naturalWidth` 확인(상견례 `style-inlaws-warm.webp` 900×1200, 경조사 남성 `onnam-ceremony.webp` 864×1152), 깨진 이미지 0건, 390·980 가로 넘침 0건, 콘솔/JS 오류 0건.
- 스크린샷 `shots/20261218-390-cuts-*.png`·`shots/20261218-980-cuts-*.png`, 결과 `shots/20261218-model-cuts-report.json`, 스크립트 `shots/run_verify_model_cuts.py`.

### 라이브 확인 (2026-12-18, GitHub Pages)

- `http://onfit.kro.kr/` 200 · `data/looks.json` 200(27세트) · 새 컷 3장(`onnam-ceremony.webp` 23,278B · `style-inlaws-warm.webp` 35,258B · `style-turtleneck.webp` 31,472B) 모두 `200 image/webp`.
- 라이브 390·980에서 초기 코디 18·뷰티 9, 칩 `데일리` 1/3, 칩 `경조사` 2/0, 딥링크 3개(`style-daily-camel-cream`·`style-ceremony-men-navy`·`style-inlaws-warm`)에서 히어로가 해당 세트 사진으로 바뀌고 카드 캡션이 `AI 생성 이미지 · 실제 인물 아님`. 깨진 이미지 0·가로 넘침 0·콘솔 오류 0.
- 결과 `shots/20261218-live-final-report.json`, 스크린샷 `shots/20261218-live-390-*.png`·`shots/20261218-live-980-*.png`, 스크립트 `shots/run_verify_live_final.py`.

## 2026-12-18 추가 — 온남이 하객룩 v2 컷 교체 (`style-ceremony-men-navy`)

- 뽀송(`@leechaewon145`)이 온남이 기준(반삭·링 귀걸이·회색 스튜디오 배경)으로 재제작한 컷 `0-onfit-onnam-cut-v2.jpg`(864×1152 JPG 458KB)가 도착해 `assets/img/models/onnam-ceremony.webp`를 덮어썼습니다.
- 변환: 864×1152 · 21,092B (WebP 품질 82, method 6). 이전 컷은 23,278B. `looks.json`·HTML 수정 없음(파일명 그대로).
- 커밋 `1a525c6 feat: 온남이 하객룩 v2 컷으로 교체 …` → `origin/main` 푸시.
- 라이브 확인: `http://onfit.kro.kr/?set=style-ceremony-men-navy` 390 뷰포트에서 히어로가 새 컷으로 뜸(864×1152, `imgOk`), 서빙 파일 200 `image/webp` · 21,092B · sha256 `99d176c4…6143` 로 새 파일과 일치, 깨진 이미지 0·가로 넘침 0·콘솔 오류 0.
- 스크린샷 `shots/20261218-onnam-v2-390.png`, 결과 `shots/20261218-onnam-v2-report.json`, 스크립트 `shots/run_verify_onnam_v2.py`(shots는 gitignore 대상).

## 2026-12-18 추가 — 경조사(`ceremony`) 겨울 하객 메이크업 뷰티 세트 (`beauty-ceremony-rose`)

양이(김은정 님의 피클)에게서 받은 **겨울 하객 메이크업 뷰티 1세트** 초안을 그대로 반영했습니다. 새 이미지 생성·새 상품 링크 확인은 하지 않았습니다.

| 세트 id | 축 | 상황 · 감정 | 구성 | 이미지 |
|---|---|---|---|---|
| `beauty-ceremony-rose` | 뷰티 · 베이스 `base` | 경조사 `ceremony` · 차분함 `calm` | 세미매트 롱웨어 쿠션 파운데이션 / 뮤트 로즈·모브 브라운 멀티 팔레트 (아이&치크 겸용) / 벨벳 새틴 로즈·더스티 핑크 립스틱 (가격 미확인) | 기존 온순이 컷 `assets/img/models/onsun-commute-beauty.jpg` 재사용 (864×1152) |

- 품목은 양이 초안의 3가지(베이스 · 아이/치크 · 립)와 설명 그대로이며, `items: []` — 확인된 상품 링크·확정가가 없어 상품 목록·세트 합계·구매 버튼은 넣지 않았습니다.
- 모델 컷은 기존 온순이 컷 중 깔끔한 세미매트 톤인 `onsun-commute-beauty.jpg`(출근 메이크업)를 재사용했습니다. 새 컷이 생기면 `modelImage`·`modelAlt`·`modelMatch` 만 바꾸면 됩니다. `pieces` 3항목(구성 항목)은 데이터로 함께 넣어 두었습니다(현재는 모델 컷이 있어 패널로는 그려지지 않음).
- `why` 와 3탭은 양이 초안을 그대로 반영했습니다. `이야기(잡학)` → `이야기` 탭명을 통일하고, `이야기` 첫 문장은 질문 훅("결혼식 하객 메이크업은 왜 화려함보다 차분한 톤일까요?")으로 시작하도록 다듬었습니다(`감성`·`상황`은 초안 그대로).
- `data/index.json` 은 고치지 않았습니다 — `ceremony`(경조사, 별칭 하객·하객룩·결혼식·하객메이크업 등)와 `calm`(차분함) 단어가 이미 있어 칩·검색이 자동으로 붙습니다. `?v=` 캐시 버전도 그대로입니다.
- 이제 세트 28장(코디 18 · 뷰티 10), 경조사 3세트(코디 2 · 뷰티 1) — 뷰티 탭에 경조사 세트가 처음 채워졌습니다.

### 검증 (2026-12-18, 로컬 390·980)

- 초기 28장(코디 18 · 뷰티 10) → 칩 `경조사` 코디 2 · 뷰티 1 (뷰티 탭 전환 시 히어로가 `onsun-commute-beauty.jpg` 로 바뀜) → 검색 `경조사`·`하객`·`하객메이크업` 모두 코디 2 · 뷰티 1.
- 딥링크 `?set=beauty-ceremony-rose`: 뷰티 탭으로 열리고 히어로·카드 모두 모델 컷 로드(864×1152), 카드 구성 3종·합계/구매 버튼 없음, 캡션 `AI 생성 이미지 · 실제 인물 아님`, 스토리 탭 `감성`·`상황`·`이야기`.
- 390·980 가로 넘침 0건, 콘솔/JS 오류 0건, 깨진 이미지 0건. 스크린샷 `shots/20261218-390-cbeauty-*.png`·`shots/20261218-980-cbeauty-*.png`, 결과 `shots/20261218-ceremony-beauty-report.json`, 스크립트 `shots/run_verify_ceremony_beauty.py`.

### 라이브 확인 (2026-12-18, GitHub Pages)

- 커밋 `00465f0 feat: 경조사(ceremony) 겨울 하객 뷰티 세트 추가 …` → `origin/main` 푸시 후 `http://onfit.kro.kr/` 200 · `data/looks.json` 200(28세트, `beauty-ceremony-rose` 포함) 확인.
- 라이브 390·980에서 초기 코디 18 · 뷰티 10, 칩 `경조사` 코디 2 · 뷰티 1, 딥링크 `?set=beauty-ceremony-rose`(뷰티 탭 · 히어로 `onsun-commute-beauty.jpg` 864×1152), 검색 `경조사`·`하객`·`하객메이크업` 코디 2 · 뷰티 1. 깨진 이미지 0·가로 넘침 0·콘솔/JS 오류 0.
- 결과 `shots/20261218-ceremony-beauty-live-report.json`, 스크린샷 `shots/20261218-live-390-cbeauty-*.png`·`shots/20261218-live-980-cbeauty-*.png`, 스크립트 `shots/run_verify_ceremony_beauty_live.py`.

## 2026-12-18 추가 — 모든 세트 카드에 공유하기 버튼 (`assets/share.js`)

- **버튼**: 세트 카드 머리 줄(`.look-head`) 왼쪽에 상황 키커, 오른쪽에 공유 아이콘 + `공유하기` pill 버튼. 코디(`style-*`)·뷰티(`beauty-*`) 모든 카드와 딥링크(`?set=...`) 단일 카드에도 함께 그려집니다(`buildShareBtn` in `assets/app.js`).
- **동작 (`assets/share.js`, 이벤트 위임)**:
  - `navigator.share` 지원(안드로이드 크롬·iOS 사파리 등) → `navigator.share({ title, text, url })` 로 폰 공유 시트(카카오톡·문자·메일·메모)를 엽니다. 취소·실패(AbortError 포함) 시에는 아래 대안 모달을 보여 줍니다.
  - 미지원(PC 등) → 작은 공유 모달: 공유 주소 표시 + **① 링크 복사**(클립보드 + `복사됨` 토스트) + **② 이메일로 보내기**(`mailto:?subject=...&body=...`). Esc·배경 클릭·`닫기`로 닫힙니다.
- **공유 URL**: 언제나 라이브 딥링크 `http://onfit.kro.kr/?set={세트ID}`. 제목 `{keyMain} · 온핏 ONFIT`, 본문 `{name} — {keySub}`.
- 캐시 버전: `assets/style.css?v=20261218sh1`, `assets/app.js?v=20261218sh1`, `assets/share.js?v=20261218sh1`.
- **검증 (로컬 390·1440)**: 코디 18·뷰티 10 모든 카드에 버튼/URL 일치, 가로 넘침 0, 콘솔/JS 오류 0. 공유 버튼 클릭 → 모달(주소 일치) → 링크 복사 클립보드 일치 + `복사됨` 토스트, `mailto:` 주소에 공유 URL 포함, `navigator.share` 스텁에 `{title,text,url}` 전달 확인, AbortError 시 모달 표시. 딥링크 `?set=style-cold-commute` 단일 카드에도 버튼 1개. 스크린샷 `shots/20261218-share-*.png`, 결과 `work/share-btn-qa/report.json`.

## 2026-12-18 추가 — 올리브영 쇼핑 큐레이터 전용 상품 링크 5종 (뷰티)

- 올리브영 쇼핑 큐레이터 가입 승인(2026-12-18 14:08) 후, 큐레이터 대시보드(`m.oliveyoung.co.kr/m/mtn/affiliate/product/search`)의 `링크 생성`으로 뷰티 상품 5종의 전용 링크를 발급했다. 모두 `https://oy.run/...` → `m.oliveyoung.co.kr/m/goods/getGoodsDetail.do?goodsNo=...`로 연결되는 것을 확인했다(2026-12-18).
- 올리브영에는 같은 라인의 다른 사양만 있거나(용량·수량 차이) 기존 에디션이 없는 상품이 있어, 상품명·용량·가격을 올리브영 확인값으로 바꿨다. **미샤 롱웨어 젤 펜슬 라이너는 올리브영 검색 0건**이라 기존 쿠팡 파트너스 링크를 그대로 두었다.

| # | item id | 올리브영 상품 | 가격(정가) | 할인 | goodsNo | 큐레이터 링크 | 바뀐 점 |
|---|---|---|---|---|---|---|---|
| 1 | `centellian24-madeca-cream-time-reverse` | 센텔리안24 마데카 크림 타임 리버스 50ml | 20,900 (38,000) | 45% | A000000198892 | https://oy.run/xqFlCrEqgJzVVJ | 21,400 → 20,900 (네이버 공식스토어 → 올리브영) |
| 2 | `innisfree-volcanic-bha-cleansing-foam` | 이니스프리 화산송이 바하 모공 클렌징폼 150g | 9,100 (13,000) | 30% | A000000190589 | https://oy.run/tpMKWUNXfqO9Ye | 2개 13,000 → 1개 9,100 |
| 3 | `hair_essence` | 헤어플러스 단백질 본드 앰플 에센스 70ml | 9,900 (9,900) | 0% | A000000119707 | https://oy.run/k8AKknkPphQP8d | 145ml → 70ml (같은 가격) |
| 4 | `conditioner` | 팬틴 극손상 케어 컨디셔너 750mL (샴푸/컨디셔너 2종 택1) | 9,450 (18,900) | 50% | A000000204670 | https://oy.run/THI0yWH6hTa7sm | 1.8L 13,900 → 750mL 9,450 |
| 5 | `cushion` | 에이지투웨니스 시그니처 에센스 팩트 인텐스 커버(본품+리필) | 30,400 (38,000) | 20% | A000000254935 | https://oy.run/r6aqdmNY6ugbmJ | '샤이닝 드롭 에디션'(22,900) → 시그니처 에센스 팩트 인텐스 커버(30,400) |

- 세트 합계: `beauty-base` 34,310원(쿠션 30,400 + 라이너 3,910) · `beauty-hair` 19,350원(컨디셔너 9,450 + 에센스 9,900) · `beauty-start` 53,660원 · `beauty-cleansing` 9,100원 · `beauty-daily-moisture` 30,000원(9,100 + 20,900).
- 고지 문구: 사이트 하단·소개·개인정보처리방침·뷰티 글에 올리브영 쇼핑 큐레이터 제휴 사실과 필수 문구("이 포스팅은 올리브영 쇼핑 큐레이터 활동의 일환으로, 구매가 발생할 경우 일정액의 수수료를 제공받습니다.")를 넣었다. 수수료율은 직접 기여 7%·간접 기여 3% 기본.
- 링크·가격 원장은 `data/affiliate-links.json`의 `oliveyoungCurator` 섹션에 남겼다.

## 2026-12-19 추가 — 온핏 200세트(뽀송 100·양이 100) 중복 정리 후 반영 (총 212세트)

- **소스**: 뽀송(`@leechaewon145`) 2026-12-18-1906 수령분(뷰티 50·코디 50, 864×1152 JPG, 마크다운 9개) / 양이(`@kimeunjeong727`) 2026-12-18-1915 수령분(뷰티 B-01~50·코디 C-01~50, 900×1200 WebP, `0-onfit-100-catalog.json`).
- **중복 제거 16건** (기존 28세트·배분표 `1-onfit-100-allocation.md` 기준):
  - 뽀송 뷰티 13건 — B-16(애교살, 양이 B-25) · B-18(글리터·쉬머 포인트, 양이 B-23·24) · B-20(파우더 팩트 수정, 양이 B-33) · B-26(비타민C, 양이 B-10) · B-27(시트·모델링, 양이 B-03·06) · B-28(쿨톤 베이스, 양이 B-17) · B-32(브로우, 양이 B-27·28) · B-35(겨울 정전기 헤어 에센스, 기존 beauty-hair) · B-41(발뒤꿈치, 양이 B-42) · B-42(큐티클·네일, 양이 B-43) · B-44(바디 미스트 향, 양이 B-40) · B-49(여행 미니 키트, 양이 B-49) · B-50(바디 스크럽, 양이 B-45).
  - 양이 뷰티 1건 — B-05(클레이 스파, 뽀송 B-23 딥 클렌징과 겹침).
  - 뽀송 코디 2건 — C-01(카멜 롱코트+터틀넥+머플러, 기존 style-turtleneck·style-daily-camel-cream과 겹침) · C-38(웜 그레이 알파카 위로 룩, 뽀송 C-04와 같은 구성·다른 색).
- **반영**: 184세트(코디 98 = 뽀송 48 + 양이 50, 뷰티 86 = 뽀송 37 + 양이 49)를 `data/looks.json`의 `looks` 끝에 추가 → **총 212세트(코디 116 · 뷰티 96)**. 기존 28세트(5장 실사 컷 포함)는 그대로.
  - 모델 컷: 원본을 900×1200 WebP(q82)로 `assets/img/models/{세트ID}.webp` (184장, 약 10MB). ID 예: `style-navy-mac-coat`, `style-half-coat-corduroy`, `beauty-winter-barrier-care`, `beauty-3min-toner-pad`.
  - 새 세트는 상품 링크·확정가가 없어 `items: []` + `pieces`(구성 항목/예상 가격대 또는 가격 미확인)로 표현, `note`에 안내. 뽀송 코디는 색·소재·예상 가격대(`예상 N만~N만 원대`)를 그대로 옮겼고, 양이는 카탈로그의 `미확인` 표기를 따랐다.
  - 상황·감정은 `data/index.json`의 1:1 규칙(상황 1 + 감정 1)에 맞춰 배정(집콕 계열은 기존 style-weekend-home처럼 `home`).
  - `python3 scripts/build-share-pages.py`로 `s/*.html` 212개·`assets/img/og/*.jpg` 216개(홈·글 포함) 재생성.
- **로고**: `assets/img/onfit-logo.svg`(단풍잎 아치 CI, 커밋 549ee40) 그대로 유지. 뽀송의 `0-onfit-logo-fixed.svg`는 `assets/img/onfit-logo-pposong-fixed.svg`로 별도 보관만 하고 사이트에는 연결하지 않음(두환님 #17322). 
- **검증**: 로컬 390px — 카드 212(코디 116·뷰티 96), 스토리 탭 636, 깨진 이미지 0, 가로 넘침 0, 콘솔/JS 오류 0, `출근` 칩 → 코디 33·뷰티 9, 딥링크 `?set=style-navy-mac-coat`·`?set=beauty-winter-barrier-care` 정상, `s/style-navy-mac-coat.html` → `?set=style-navy-mac-coat` 리다이렉트 확인.

## 2026-12-19 추가 — 새 184세트에 제휴 상품·쿠팡 검색 링크 채우기 (커밋 a0615ba)

두환님이 "위에는 상품 링크가 있는데 밑에 상품은 상품이 없다"고 짚은 새 184세트의 빈 `items: []`를 채웠습니다. 기존 28세트의 `items`·링크·문구는 건드리지 않았습니다.

- **자격 확인**: vault에 쿠팡 파트너스 API 키는 없고(로그인만 있고 휴대폰 인증 필요) `coupang.com` 계정만 있음 → API 딥링크 생성 대신 **검증된 제휴 링크 풀 + 쿠팡 파트너스 간편 링크 만들기(검색 링크)** 두 경로로 진행.
- **확인된 제휴 상품 매칭 (71세트 · 상품 79건)**: `data/looks.json` `items[]`의 기존 제휴 상품(쿠팡 30 · 애드픽 33 · 올리브영 16) 중 세트 `pieces[]` 품목명·성별에 맞는 같은 계열 상품을 골라 넣음. 새 풀 상품 6종 추가 — `v3-tights`(기모 타이즈) · `v3-beanie`(니트 비니) · `v3-cardigan-men`(브이넥 가디건) · `v3-padding-light`(경량 패딩자켓) · `v3-sneakers`(화이트 스니커즈) = `data/affiliate-links.json` 검증 링크(2026-12-17), `shampoo`(헤드앤숄더 샴푸 1.2L, 쿠팡 2026-12-16) = `scheduled-actions/📝-세-블로그-매일-자동-발행/products.md` 검증 링크, 사진은 `coupang-img/shampoo.jpg` → `assets/img/shampoo.jpg`. 모든 링크 curl 200/302 확인.
  - 매칭은 같은 계열 대체 매칭이므로 카드에는 `match`에 "세트 구성 'X'에 맞춘 Y — 색·옵션은 상품 페이지에서 확인"을 적고, `note`에도 "확인된 제휴 상품을 연결했습니다(합계는 연결된 상품 기준)"를 표시. 색이 크게 다른 품목(블랙 터틀넥·버건디/크림 남성 터틀넥 등)은 억지 매칭하지 않고 검색 링크로 보냄.
  - 세트 구성(pieces 3~4개)보다 확인된 상품이 적으면 합계 라벨은 `세트 합계` 대신 **`연결 상품 합계`** 로 표시.
- **쿠팡 검색 링크 (119세트 · 검색어 115개)**: 매칭 상품이 없는 113세트 + 액세서리(귀걸이·양말·비니·바라클라바)만 매칭된 6세트는 핵심 품목명(`pieces[]` 첫 아우터·원피스·상의, 뷰티는 첫 단계)으로 쿠팡 파트너스 **간편 링크 만들기**에서 단축 링크를 발급(115개 모두 `link.coupang.com` 응답에서 `trac_lptag=AF9747118`·`trac_ctag=검색어` 확인). `data/search-links.json`에 원장 보관. `data/items`에는 `search-###` 상품(이름 "쿠팡 검색 — {검색어}", `search:true`, 가격 없음)으로 넣고 `note`에 "상품 확정 전 검색 링크"를 표시. 가격은 지어내지 않고 `가격 미확인`으로 표시하며 합계에서 제외.
- **UI (`assets/app.js`)**: ① `search` 상품은 `pick-price` "가격 미확인"·`pick-go` "검색 결과 보기 →", `sum`은 "가격 미확인 · 검색 결과에서 확인", 구매 버튼 "쿠팡 검색 결과 보기 →". ② `price` 없는 상품을 합계에 더하지 않고, `pieces`보다 적게 덮으면 `연결 상품 합계` 라벨. ③ `?set=` 히어로 합계·구성 줄도 같은 규칙. ④ `index.html`·`about.html`·`privacy.html` 하단 공정위 고지에 "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다." 문장 추가. `app.js?v=20261219itm1`.
- **결과**: 새 184세트 전부 `items` ≥ 1 (184/184) → 카드에 상품이 있는 세트 200/212. 빈 12세트는 기존 28세트 중 스타일링만 담은 7세트(온순이·온남이 컷, 두환님 지시로 상품 미연결)와 상품 확인 대기 중인 구성 항목 5세트(상견례·데일리·경조사 남성 등)로 그대로 둠.
- **검증 (로컬 390·980, 라이브 390·980)**: 카드 212 · picks 있는 카드 200 · buy 200 · 깨진 이미지 0 · 가로 넘침 0 · 콘솔/JS 오류 0 · 고지 문구 노출 확인. 딥링크 4종(`style-boucle-fleece-cafe` 매칭, `style-burgundy-evening` 검색, `beauty-winter-barrier-care` 매칭, `beauty-3min-toner-pad` 검색) 확인. 스크린샷 `shots/20261219-items-*.png`, 결과 `shots/20261219-items-report.json`·`shots/20261219-items-live-report.json`, 스크립트 `shots/run_verify_items184.py`·`shots/run_verify_items184_live.py`.

## 2026-12-20 추가 — 뽀송 48컷(v2) 검수 통과분 반영 · 공용 칩 제거 · 카드 합계줄 공백 수정

- **소스**: 뽀송(`@leechaewon145`) 2026-12-20-0835 수령분 — 뷰티 24컷(`beauty-*-v2.webp`)·코디 24컷(`style-*-v2.webp`), 900×1200 WebP RGB, 매니페스트 4종(`4-manifest-beauty-24.json`·`5-manifest-coordi-24.json` 등).
- **검수**: 48장을 12장씩 4장의 격자 시트(rgb 300×400)로 묶어 직접 확인, 의심 컷 12장은 600×800 확대 시트로 손가락·얼굴 재확인 → **48/48 통과, 보류·탈락 0**. 정면 차렷·회색 스튜디오 반복 탈피(배경: 창가·침실·욕실·카페·화장대·거리·계단·사무실·쇼윈도·집 거실), 표정·자세·각도·모델 13명 변주, 깨진 손가락·얼굴 왜곡·텍스트/워터마크 없음.
- **반영**: 수령 파일에서 앞 번호 prefix를 떼어 `assets/img/models/{세트ID}-v2.webp` 48장으로 복사(원본 컷은 보존). `data/looks.json`의 해당 48세트 `modelImage` → `-v2.webp`, `modelAlt`를 매니페스트 8·9축 기준 새 컷 설명으로 교체(기존 문구 "짧은 흑발 단발…", "밝은 회색 스튜디오…" 제거), `updated` 2026-12-20. `modelMatch` 중복어 오타 2건 정리(`style-beige-puffer-coat-outing` "브라운 체크 체크"→"브라운 체크", `style-mint-knit-white-pants` "파스텔 민트 민트"→"파스텔 민트"). `scripts/build-share-pages.py` 재실행 → `s/*.html`·`assets/img/og/*.jpg` 48세트분(및 히어로 `home.jpg`) 갱신.
- **공용 칩 제거**: `index.html`의 `data-gender="unisex"` 공용 칩 삭제, `app.js`의 공용 칩 숨김 로직 삭제. `style-newyear-down-parka-couple`은 `gender: "women"`으로 여성 코디 편입(여성 필터 60→61세트). ※ 이 세트의 기존 컷은 남성 모델 단독 스튜디오 컷이라 사진과 성별 라벨이 어긋남(가이드 P1-10) — AI 이미지 생성 금지로 새 컷 없이 진행했고, 재생성 대상으로 남김.
- **카드 합계줄 공백 수정**: `@media (min-width:760px)` `.look-foot{margin-top:auto;padding-top:16px}` → `margin-top:auto` 제거. 짧은 카드 9장에서 제목과 합계 사이에 생기던 빈 공백이 사라짐(1440 기준 전 카드 합계줄 바로 위 여백 최대 16px), 카드 높이 균형은 `align-items:stretch`+`.look{height:100%}`로 유지. 캐시버스팅 `style.css`·`app.js` `v=20261220v2`.
- **검증(로컬 1440×900·390×844)**: 카드 212(코디 116·뷰티 96), `-v2.webp` 48장 `naturalWidth>0`·깨진 이미지 0, 가로 넘침 0, 콘솔/JS 오류 0, 성별 칩 `전체·여성·남성`(공용 없음), 여성 필터 61세트에 `style-newyear-down-parka-couple` 포함, 딥링크 `?set=style-onsun-party` → 새 v2 컷 로드. 스크린샷·리포트 `shots/20261220-v2-*`, 스크립트 `shots/run_verify_v2_local.py`.

## 2026-12-20 추가 — 무수익 세트 수익 링크 패치 반영 (김 태블 점검분)

김 태블(`@kimeunjeong560`)의 온핏 212세트 무수익 링크 점검(2026-12-20 11:44 수령) 패치안을 `data/looks.json`에 반영했습니다. 쿠팡 파트너스 로그인·신규 링크 발급은 하지 않았습니다.

- **상품 대체(전역)**: `cardigan-knit`(나는마리) → `search-098`(쿠팡 검색 — 크림 아이보리 케이블 오버핏 니트 가디건), `coat-charcoal-w`(패션플러스) → `search-085`(쿠팡 검색 — 차콜 테일러드 울 자켓). 기존 `match` 유지. 대상 세트 4개 — `style-blinddate-cardigan`·`style-weekend-out`(아래 패치 13세트) + `style-weekend-home`·`style-ceremony-guest`(전역 치환).
- **13세트 items 채우기·교체**
  - `style-blinddate-cardigan`: `search-098`(key) · `slacks-wide` · `boots-ankle`
  - `style-weekend-out`: `sweatshirt-boa`(key) · `search-085` · `scarf-knit` · `slacks-wide` · `boots-ankle`
  - `style-onsun-commute`: `search-073`(key, 오트밀 니트 계열 검색 링크)
  - `style-onsun-outing`: `search-065`(key, 아이보리/오트밀 롱코트 톤 근접 대체)
  - `style-onal-outing`: `search-065`(key, 오트밀 롱코트 톤 근접 대체)
  - `beauty-onsun-commute`: `cushion`(key) · `search-003`
  - `beauty-onsun-party`: `cushion`(key) · `liner` · `search-059`
  - `beauty-onsun-outing`: `cushion`(key) · `search-003`
  - `style-inlaws-warm`: `search-065`(key, 오트밀/아이보리 울 롱코트 톤 근접 대체)
  - `style-daily-camel-cream`: `knit`(key, 크림 골지 목폴라 니트)
  - `style-ceremony-men-navy`: `slacks-men`(key) · `search-099`(아이보리 니트 톤 근접 대체)
  - `beauty-inlaws-glow`: `search-078`(key) · `search-093` · `search-003`
  - `beauty-ceremony-rose`: `cushion`(key) · `search-025`
  - 문자열 id는 기존 관례대로 `{"id", "match", "key": true}` 객체로 변환(첫 품목에만 `key: true`). `items` 마스터(152개)는 변경 없음.
- **note 갱신**: 링크가 붙어 더 이상 맞지 않게 된 14세트의 안내 문구를 새 연결 상태에 맞게 고침(합계·확인 가격·검색 링크 안내). `pieces`는 그대로 유지.
- **search-links.json 원장**: 같은 검색 링크를 쓰게 된 세트를 각 링크의 `sets` 배열에 추가(10개 링크·12세트). `updated` 2026-12-20.
- **결과**: 상품(items) 있는 세트 200 → **211/212**(빈 세트는 `style-onsun-party` 1개, 김 태블 신규 발급 대기). 전 품목 비제휴 세트는 `style-date-camel-sage` 1개만 남음. 비제휴 상품 슬롯 26 → 22.
- **검증**: `python3 scripts/build-share-pages.py` 재실행(변경 없음 — 모델 컷·제목 그대로). 로컬·라이브 390/1440에서 13세트 카드의 items·합계·구매 버튼·note 확인.

## 2026-12-20 추가 — 신규 쿠팡 링크 19개 최종 반영 · 온핏 212세트 전수 제휴 링크 연결(무수익 0%)

김 태블이 쿠팡 파트너스(`AF9747118`)에서 새로 발급한 단축 링크 19개(`work/onfit-new-coupang-links.json`)를 반영했습니다. 19개 모두 `curl -s -o /dev/null -D - "{url}" -A 'Mozilla/5.0'` → 302 → `coupang.com/np/search` 리다이렉트에서 `lptag=AF9747118`·`ctag=검색어`를 확인했습니다(`work/onfit-link-verification-20261220.json`).

- **기존 비제휴 상품 10종 → 쿠팡 검색 링크로 전환** (기존 id 유지, `search:true`·`category:"검색"`·`seller:"쿠팡"`·`affiliate:true`·`network:"coupang"`·`checkedAt:"2026-12-20"`, 기존 고정 가격·상품 사진·할인 정보 제거 → 카드에 `가격 미확인`·검색 결과 보기):
  - `slacks-wide` → 여성 겨울 와이드 슬랙스 `jCRUUEztsa`
  - `scarf-knit` → 겨울 니트 머플러 `jCRV2U3N80`
  - `boots-ankle` → 여성 블랙 앵클부츠 `jCRXrsrGMu`
  - `sweatshirt-boa` → 여성 기모 보아 맨투맨 `jCRYNYEs3w`
  - `derby-men` → 남성 블랙 더비구두 `jCRZIyR5ie`
  - `coat-camel` → 여성 카멜 울 롱코트 `jCR0I9ZsMm`
  - `pants-cream` → 여성 크림 와이드 팬츠 `jCR1BVl02K`
  - `coat-men-black` → 남성 블랙 울 코트 `jCR2wFCb0u`
  - `scarf-men-wool` → 남성 캐시미어 울 머플러 `jCR3rAdOKa`
  - `coat-men-navy` → 남성 네이비 울 코트 `jCR4pafuH6`
- **신규 검색 상품 9종 추가**(items 마스터 152 → 161, 이 중 더 이상 참조하지 않는 비제휴 상품 `cardigan-knit`·`coat-charcoal-w` 2종 제거 → 159):
  - `style-onsun-party`: `onsun-party-knit`(여성 버건디 모크넥 니트 `jCR5LLQEsm`, **key**) · `onsun-party-slacks`(여성 차콜 와이드 슬랙스 `jCR6JEDTOe`) — 빈 세트였던 `items: []`를 채움
  - `style-onsun-commute`: `onsun-commute-coat`(여성 회색 울 코트 `jCR7VDvUWG`) 추가 (`search-073` key 유지)
  - `style-onsun-outing`: `onsun-outing-knit`(여성 스카이블루 니트 `jCR83I6cTI`) 추가 (`search-065` key 유지)
  - `style-onal-outing`: `onal-outing-coat`(남성 오트밀 울 코트 `jCR94JkVNY`, **key**) — 톤 근접 대체였던 `search-065`를 남성 전용 검색 링크로 교체
  - `style-inlaws-warm`: `inlaws-warm-skirt`(모카 브라운 플리츠 스커트 `jCSbpS02N2`) · `inlaws-warm-pumps`(다크 브라운 로우힐 펌프스 `jCScwmPaWO`) 추가 (`search-065` key 유지)
  - `beauty-ceremony-rose`: `beauty-ceremony-palette`(뮤트 로즈 모브 아이섀도우 팔레트 `jCSdO1S3I4`) · `beauty-ceremony-lip`(벨벳 로즈 립스틱 `jCSePqCGE8`) 추가 — 프라이머 대체였던 `search-025`를 팔레트 검색 링크로 교체 (`cushion` key 유지)
- **note 갱신 15세트**: 위 6세트 + 기존 가격 안내가 더 이상 맞지 않는 9세트(`style-turtleneck`·`style-weekend-home`·`style-men-tee`·`style-weekend-out`·`style-men-vest`·`style-ceremony-guest`·`style-interview-turtleneck`·`style-blinddate-cardigan`·`style-date-camel-sage`)를 새 연결 상태(가격 미확인 검색 링크·확인 가격 합계)에 맞게 수정. top-level `note`도 2026-12-20 최종 상태로 갱신.
- **합계 라벨(app.js)**: 세트에 `pieces`가 없어도 가격 미확인 품목이 하나라도 있으면 확인된 가격만 더한 `연결 상품 합계`로 표시하도록 `partialTotal` 조건 수정(히어로·카드 동일). 예: `style-turtleneck` 연결 상품 합계 49,600원, `style-weekend-home` 7,900원, `style-men-tee` 33,200원, `style-men-vest` 74,730원, `style-ceremony-guest` 19,800원, `style-interview-turtleneck` 44,930원. `index.html` 캐시 버스팅 `app.js?v=20261220v3`.
- **search-links.json 원장**: 신규 19개를 `116`~`134`번으로 추가(총 134개), `sets` 배열은 현재 `looks.json` 기준으로 재계산, `updated` 2026-12-20.
- **글 정리(posts)**: 옛 비제휴 상품 블록 15곳을 새 검색 링크 블록(옷걸이 안내 아이콘 · `쿠팡 · 제휴 링크` · `가격 미확인` · `검색 결과 보기`, `rel="sponsored noopener"`)으로 교체 — `camel-coat-commute`(4) · `men-coat-layers`(4) · `sage-sweatshirt-weekend`(7: `coat-charcoal-w`→`search-085`, `cardigan-knit`→`search-098` 포함). `next-set` 합계 문구도 새 상태에 맞게 수정: `camel-coat-commute`·`knit-layering` → 연결 상품 합계 49,600원, `men-coat-layers`·`fit-and-fabric` → 연결 상품 합계 33,200원, `three-colors` → 연결 상품 합계 7,900원, `sage-sweatshirt-weekend` → 가격 미확인 · 검색 결과에서 확인.
- **올리브영 링크 보강(김 태블 검수 지적)**: `posts/winter-hair.html`의 '오늘 메이크업 정리' 본문에 팬틴(`oy.run/THI0yWH6hTa7sm`)·헤어플러스(`oy.run/k8AKKnkPphQP8d`) 제품명을, `posts/quick-base.html`에 에이지투웨니스(`oy.run/r6aqdmNY6ugbmJ`) 제품명을 각각 `rel="sponsored noopener"` 인라인 링크로 연결(두 글 모두 하단 상품 목록의 `oy.run` 링크는 이미 존재했으며 본문에도 추가).
- **고지 문구 정리**: `index.html`·`about.html`의 "그 밖의 판매처는 제휴가 아닌 일반 링크" 문장을 "모든 상품 링크는 위 제휴 프로그램 중 하나로 연결, 상품 미확정 품목은 쿠팡 검색 링크로 연결해 가격 미확인 표시"로 교체.
- **검증(로컬 1440·390)**: 카드 212(코디 116·뷰티 96) · 무수익 세트 0 · 비제휴 픽 0 · 비제휴 href 0 · 깨진 이미지 0 · 가로 넘침 0 · 콘솔/JS 오류 0. 딥링크 `?set=style-onsun-party`에서 검색 링크 2개(key `onsun-party-knit`)와 구매 버튼 `쿠팡 검색 결과 보기 →` 확인. 글 8편 모두 옛 비제휴 도메인 0, 상품 링크 전부 `sponsored noopener`, `winter-hair` oy.run 링크 4개(본문 2+목록 2), `quick-base` 2개(본문 1+목록 1). 리포트 `shots/20261220-final-links-local-report.json`, 스크린샷 `shots/20261220-final-1440.png`·`shots/20261220-final-390.png`·`shots/20261220-final-390-sage-shop.png`, 스크립트 `shots/run_verify_final_links_local.py`.
- **라이브 확인(2026-12-20, GitHub Pages · 커밋 `580eb86`)**: `data/looks.json` 200(212세트·159상품·비제휴 상품 0·무수익 세트 0) · `data/search-links.json` 200(134개) · `s/style-onsun-party.html` 200. 라이브 1440·390에서 카드 212(코디 116·뷰티 96) · 무수익 0 · 비제휴 픽 0 · 비제휴 href 0 · 깨진 이미지 0 · 가로 넘침 0 · 콘솔/JS 오류 0, `app.js?v=20261220v3` 로드, 히어로 합계 `연결 상품 합계 49,600원`. 딥링크 `?set=style-onsun-party`에서 검색 링크 2개(key `onsun-party-knit`)·구매 버튼 `쿠팡 검색 결과 보기 →`·`가격 미확인 · 검색 결과에서 확인` 확인. 글 8편 라이브 390에서 옛 비제휴 도메인 0 · 모든 상품 링크 `sponsored noopener` · `winter-hair` oy.run 링크 4개(본문 2+목록 2) · `quick-base` oy.run 링크 2개(본문 1+목록 1) · 가로 넘침 0 · JS 오류 0. 리포트 `shots/20261220-final-links-live-report.json`, 스크린샷 `shots/20261220-final-live-1440.png`·`shots/20261220-final-live-390.png`, 스크립트 `shots/run_verify_final_links_live.py`.

## 2026-12-20 추가 — 탭별 통합 카테고리 6개 이하(코디 5·뷰티 6) · 글·세트 상품 이미지 보완

김은정 님(`@kimeunjeong727`, 양이) 요청(2026-12-20 14:56 접수) 중 ① 온핏 글 세부 상품 이미지 누락 등록 · ② 카테고리 6개 이하 정리를 반영했습니다. (온순이 헤어·메이크업 다양화는 별도 건, 조회수 실연결은 Supabase 대기.)

- **통합 카테고리(2026-12-19 양이 구조안 그대로)**: `data/index.json`에 `categories` 추가 — `style`(코디 5) `daily` 데일리·출근 · `outing` 나들이·여행 · `date` 데이트·모임 · `formal` 격식·행사 · `home` 집콕·산책 / `beauty`(뷰티 6) `skincare` 스킨케어 · `cleansing` 클렌징·팩 · `base` 베이스 · `eye_lip` 아이·립 · `hair` 헤어 · `body_scent` 바디·향. 상단 칩은 탭을 누를 때마다 그 탭 카테고리 한 줄(5개 또는 6개)로 바뀐다. 추후 `생활` 탭은 `categories.living` 만 추가하면 같은 코드가 읽는다.
- **세트 분류**: 212세트 전부에 `category` 추가 — 코디 `daily` 35 · `outing` 33 · `date` 24 · `formal` 6 · `home` 18(기존 상황 매핑 `work·daily→daily`, `outing·travel·workout→outing`, `date·blinddate·gather→date`, `ceremony·inlaws·interview→formal`, `home→home`), 뷰티 `skincare` 22 · `cleansing` 10 · `base` 21 · `eye_lip` 15 · `hair` 13 · `body_scent` 15(품목 기준 재분류). 기존 `situation`·`mood`·`beautyCategory`는 지우지 않고 검색·카드 윗줄·관리자 호환용으로 남김.
- **UI (`assets/app.js`·`assets/style.css`·`index.html`)**: ① 상단 `상황·감정 인덱스`의 상황 11·감정 8 두 줄 칩(20개)을 없애고, 지금 탭의 통합 카테고리 칩 한 줄로 교체(탭별 선택 상태 따로 기억: 코디 `cats.style`, 뷰티 `cats.beauty`). 칩을 다시 누르면 해제, 상태 줄 `지우기`로도 해제. ② 뷰티 섹션 안에 있던 자체 카테고리 필터 줄(`전체·베이스·눈매·헤어·바디·스킨케어·클렌징` 4칩) 제거 — 상단 칩으로 통일. ③ 검색창은 그대로 두고 `terms`(상황 11·감정 8)를 검색어·별칭으로만 사용, 카테고리 label/key(`스킨케어`·`헤어`·`격식·행사` 등)도 검색어로 인식. 검색어를 넣으면 카테고리 선택은 비움(예전과 동일). ④ `looks[].category`가 없거나 관리자 편집(`edits.js`)이 값을 덮어써도 `look.category`를 우선 읽고, 없으면 예전 태그→카테고리 폴백 매핑. `README.md`의 `category`·`data/index.json` 설명 갱신.
- **글·세트 상품 이미지 보완**: `assets/img/products/`에 이미 있던 실제 상품 사진 12장을 `data/looks.json` `items[].image`와 `posts/*.html` `.shop-list`에 연결 — `coat-camel`·`scarf-knit`·`slacks-wide`·`boots-ankle`·`coat-men-black`·`scarf-men-wool`·`derby-men`·`coat-men-navy`·`sweatshirt-boa`·`pants-cream`(기존 파일) + `search-085`←`coat-charcoal-w.webp`·`search-098`←`cardigan-knit.webp`(검색 링크로 바뀐 두 품목의 이전 실제 상품 사진). 글 5편 shop-list 누락 카드 21곳에 `<img>` 삽입 — `camel-coat-commute` 4 · `men-coat-layers` 4 · `sage-sweatshirt-weekend` 7 · `yearend-party-tone` 6(그중 `[케이에스몰] 기모레깅스/기모스타킹/타이즈`는 현대Hmall 상품 페이지(`slitmCd=2058366214`) og:image를 받아 280×280 WebP로 `assets/img/products/v3-tights.webp` 신규 저장 후 연결). AI 생성·임의 대체 없음.
- **남은 이미지 없음(placeholder 유지) 5곳**: `yearend-party-tone`의 `쿠팡 검색 — 미디 원피스`(search-031), `winter-3min-lip-moisture`의 `토너 패드`(search-103)·`미니 토너`(search-030)·`고보습 틴티드 립밤`(search-003)·`발뒤꿈치 크림`(search-036). 모두 쿠팡 파트너스 **검색 링크**(상품 미확정)라 고정된 상품 사진이 없고, 파트너스 세션 만료로 새 상품 링크 발급도 안 돼 옷걸이 안내 아이콘으로 둠.
- **가격 미확인 항목(steering)**: `looks.json`의 priced 상품 25종·`daily-products.md`(생활 특가)·`affiliate-links.json`(애드픽 10·올리브영 5)에서 134개 검색 링크 품목(`search-###`·`onsun-*` 등)과 성별·색·품목이 맞는 검증 상품을 대조했으나 강제 대체 없이 맞는 조합이 없어(가격을 지어낼 수 없음) **가격 미확인 검색 링크는 그대로** 두었습니다. `v3-beanie`·`v3-cardigan-men`·`v3-padding-light`·`v3-sneakers`는 확인 가격은 있으나 상품 페이지가 403/Cloudflare·판매 종료로 이미지를 받지 못해 placeholder 유지(가격 8,500 / 19,800 / 26,980 / 17,820원 그대로).
- **검증(로컬 1440·390, 리포트 `shots/20261220-cat6-local-report.json`, 스크린샷 `shots/20261220-cat6-*.png`, 스크립트 `shots/run_verify_cat6_local.py`)**: 코디 칩 5개·뷰티 칩 6개 각 한 줄(rows=1), 카테고리별 카드 수 35/33/24/6/18 · 22/10/21/15/13/15, `지우기`·재클릭 해제 정상, 검색 `출근 단정` → 코디 15·뷰티 3, `스킨케어` → 뷰티 22, 성별+카테고리 조합(남성+격식 3) 정상, 카드 212(116+96)·깨진 이미지 0(픽 144/144 로드)·가로 넘침 0·JS 오류 0. 글 10편 가로 넘침 0·이미지 깨짐 0.
- **라이브 확인(2026-12-20, GitHub Pages · 커밋 `55d0407`)**: `data/index.json` 200(`updated` 2026-12-20·`categories` 5/6), `app.js?v=20261220v4`·`style.css?v=20261220v4` 로드. 라이브 1440·390에서 동일 카드 수·칩 수·한 줄·JS 오류 0·가로 넘침 0, 이미지 깨짐 0(픽 144/144), 딥링크 `?set=style-onsun-party` 카드 1개(`look-style-onsun-party`). 글 5편 라이브 390에서 스크롤 후 상품 이미지 전부 `naturalWidth>0` (6/6·11/11·8/8·9/9·2/2, 깨짐 0) — 리포트 `shots/20261220-cat6-live-report.json`·`shots/20261220-cat6-live-posts-scroll-report.json`, 스크린샷 `shots/20261220-cat6-live-*.png`, 스크립트 `shots/run_verify_cat6_live.py`·`shots/run_verify_cat6_live_posts_scroll.py`.

## 2026-12-20 추가 — 생활·핫딜 4탭 확장 (생활 용품 시트 · 오늘의 핫딜 · 상품 딥링크)

김은정 님(`@kimeunjeong727`, 양이)이 2026-12-20 보낸 「생활·핫딜」 탭 데이터(`0-onfit-living-hotdeal-20261220.json`, `1-onfit-living-hotdeal-20261220.md`)를 검수해 온핏을 **코디 · 뷰티 · 생활 · 핫딜** 4탭으로 확장했습니다. 기존 `data/looks.json`(코디 116세트·뷰티 96세트·items 159)은 손대지 않았습니다.

- **데이터 `data/living.json`(신규)**: 상품 37종 + 탭 정의. 초안 JSON 의 `items` 필드(name·short·price·origPrice·discount·priceNote·url·category·categoryId·hotdealCategory·checkedAt·seller·affiliate·network·rating·reviewCount·ratingNote·angle·note·situation·mood)은 값 변경 없이 그대로 옮겼고(대조 diff 0), 초안의 `excluded`·원본 경로 메타는 공개 파일에서 뺐습니다. 링크는 원문 그대로 — `link.coupang.com` 36 · `naver.me` 1(`living-omega3`).
- **하위 카테고리**: 생활 6개(용도) `kitchen` 주방·설거지 6 · `clean` 청소·공기 8 · `winter-laundry` 겨울나기·빨래 6 · `pantry` 먹거리·간식·건강 9 · `body` 몸·위생 3 · `rest` 침구·휴식·반려 5 / 핫딜 4개(상황·감정) `snack` 출출할 때 4 · `meal` 한 끼 뚝딱 3 · `home-care` 집안·가족 챙길 때 3 · `self-care` 나를 챙길 때 2. `data/index.json` `categories.living`·`categories.hotdeal` 에 같은 key·label 을 추가(칩·검색용, `note`에 ⑦ 항목 추가).
- **이미지**: 초안의 `coupang-img/...` 24종은 로컬 `coupang-img/` 실물 확인 후 `assets/img/living/{slug}.jpg` 로 복사(600px 이하 JPEG로 정리). 초안에서 `image: null` 이던 12종은 특가 사이트 `work/nyangbaksa-deals-site/data/items.json` 에서 **같은 단축 링크(`url`)·같은 상품**의 실제 상품 사진(`assets/img/*.jpg`)을 확인해 복사·연결(임의 대체 아님). `living-ravili-feeder` 1종만 원본에 사진이 없어(CDN 404) **용도 아이콘(침구·휴식·반려) + 용도 이름** placeholder 로 표시 — 다른 상품 사진으로 채우지 않았습니다. 검색어 보조로 `keywords` 를 상품별로 추가(라면·과자·음료·반려동물 등 상품명에 없는 말 10종).
- **UI(`index.html`·`assets/app.js`·`assets/style.css`, v=20261220v5)**:
  - 상단 탭 `코디 · 뷰티 · 생활 · 핫딜` 4개(`.tab[data-tab]`, 좌우 화살표 순환). 히어로·AI 안내 줄은 생활·핫딜 탭에서 숨김. 모바일 320px까지 가로 넘침 0이 되게 탭 간격·성별 칩을 좁게.
  - **생활**: 용도 6칩 동적 전환 + 보기 토글 `카드 보기` ↔ `용품 시트 (표)`(용도·상품·가격·확인일·링크 5칸, 모바일은 확인일을 상품 칸 안으로 넣어 4칸). 칩·검색과 연동, 표의 상품 이름을 누르면 그 상품 카드로.
  - **핫딜**: 상황·감정 4칩 + 기준 줄(`2026-12-19 목록 유지 (2026-12-20 갱신 0건 · 쿠팡 파트너스 세션 만료)`) + `냥박사 특가에서도 보기` 배너(`http://nyangbaksa.kro.kr/`). 카드에 `오늘의 특가` 배지, 생활 카드 중 핫딜에도 있는 12종에는 `핫딜에도 →` 배지.
  - 카드: 짧은 이름·상품명·가격(정가·할인%)·`priceNote`·판매처/제휴 여부·평점/리뷰·확인일(null 이면 `원본 목록 기준`)·`angle`·`note`·`상품 보러 가기 →`(`rel="sponsored noopener"`)·`이 상품 링크`. 판매처는 `network: naver` 면 `네이버`.
  - 검색: 생활·핫딜에서는 상품명·짧은 이름·카테고리 이름·상품별 keywords·situation/mood 라벨(기존 terms)로 거르고, 상태 줄에 `‘가습기’ — 생활 1종 · 핫딜 0종` 처럼 개수 표시. 코디·뷰티 탭에서 검색해도 상태 줄에 생활·핫딜 개수를 덧붙임.
  - **딥링크**: `#living-<slug>`(예 `#living-scrubber`) → 생활 탭·그 용도 칩·그 카드만 + `상품 코드` 안내 줄·`전체 상품 보기` 버튼, `#hotdeal-<slug>`(예 `#hotdeal-margaret`) → 핫딜 탭·그 상황 칩·그 카드만, `?item=living-<slug>`·`?living=<slug>`·`?hotdeal=<slug>`·`#item-<slug>` 도 동일. 없는 코드면 그 탭 전체 + `찾을 수 없다` 안내, 뒤로 가기로 해시가 사라지면 포커스 해제. 기존 `?set=`·`#look-` 딥링크는 그대로 동작(테스트 확인).
  - 초안 문구 검수: 카드에 보이는 내부 메모 `(GitHub만)` 표기를 `개별 확인일 미기재` 로 정리(찰떡파이·사과쿠키·오메가3 3종), `tabs[].intro`·`searchPlaceholder` 을 화면용으로 다듬음. 가격·할인율·후기·링크 값은 변경 없음.
  - 고지: 가격 확인일 문구에 생활·핫딜(2026-12-16~19)·`원본 목록 기준`·용도 아이콘 안내 추가. about.html 에 생활·핫딜 항목과 냥박사 특가 링크 추가. README 에 `data/living.json` 스키마·딥링크 정리.
- **검증(로컬, Chromium headless 390·320·360·375·414·480·760·1024·1280 — `shots/tmp-*.png`)**: 탭 4개 전환·힌어 탭 숨김, 생활 카드 37종(placeholder 1 = 라빌리 5G)·핫딜 12종, 생활 6칩/핫딜 4칩 각 카테고리 수 6/8/6/9/3/5 · 4/3/3/2, 용품 시트 37행·칩 선택 6행·검색 `가습기` 1종, 딥링크 `#living-scrubber`·`#hotdeal-margaret`·`?item=living-humidifier`·`#living-nope`·`?set=`·`#look-` 정상, 뒤로/앞으로·칩/검색/탭 클릭 시 포커스 해제 정상, 전 너비 가로 넘침 0, 콘솔·JS 오류 0, 기존 코디 116·뷰티 96세트 및 칩 필터(격식·행사 6·스킨케어 22·남성 55) 회귀 없음, `data/looks.json` 변경 0(git diff 없음).
- **커밋**: `386f231` feat: 온핏 생활·핫딜 4탭 확장.

## 2026-12-22 추가 — 카테고리 감점 전수 확인 · 메인 순서 개편(히어로→검색→최근본→20개 더보기) · 카카오톡 공유 복구 · 상품 링크 .html

이두환 님(`@leeduhwan15`) 쪽 새 지침 2건과 07:16 추가 지시 2건을 함께 반영했습니다.

- **카테고리 감점 전수 확인**: `assets/ranking.js`·`assets/app.js`·`assets/admin.js`·`assets/hero-rotate.js`·`assets/analytics.js` 및 `scripts/`·`data/` 전체를 검색한 결과, 카테고리별 감점·페널티·할인 계수·같은 카테고리 연속 감점 로직은 **없습니다**(제거할 코드 없음). 랭킹은 `ranking.js` 의 `scoreOf` = `7일 card_click×wCardClick7d + 7일 set_view×wSetView7d + 기간 card_click×wCardClick30d + 기간 buy_click×wBuyClick30d` 순수 집계 점수만 쓰고, A 인기(점수 내림차순)·B 성장(점수 가중 셔플)·C 무데이터(60분 슬롯 결정적 셔플)로 나눕니다. 히어로 가중치는 `hero-rotate.js` 의 기본 weight × 클릭 성과 배수(반감기·평활) × Supabase `public_set_ranking` 집계 배수뿐이고 카테고리 항목은 후보 필터·가중치 어디에도 없습니다. 카테고리는 사용자가 칩을 눌렀을 때의 필터(`matchesIndex`)에만 쓰입니다.
- **메인 화면 순서 개편(`index.html`, `assets/app.js`, `assets/style.css`)**:
  - `<main>` 순서: `hero`(히어로 미리보기) → `ai-note` → `index-bar`(검색) → `tabbar`(코디·뷰티·생활·핫딜, 스크롤 중 상단 고정) → `recent-sec`(최근 본 세트) → 세트 목록(`sec-style`…). 기존 탭바·`hero-rotate.js`(3초 자동 넘김·212세트 가중 순환·`setRanking`)는 그대로 유지.
  - **최근 본 세트**: localStorage **`onfit_recent_looks_v1`** 에 세트 ID를 최신순·중복 제거·최대 6개 저장. 딥링크(`?set=`·`#look-`)·히어로 `이 세트 보기`·세트 카드 클릭·최근 본 카드 클릭 시 기록하고, 메인 화면에 카드(모델 컷·키커·제목)로 보여 줍니다. 기록이 없으면 `#recent-sec` 는 `hidden`, `기록 지우기` 버튼도 있음.
  - **더보기**: `PAGE_SIZE = 20` — 코디·뷰티·생활·핫딜 카드 목록을 20개씩 먼저 그리고 `더보기 (N개 남음)` 버튼으로 20개씩 추가. 검색·필터·성별·탭 전환·순위(정렬) 갱신 시 노출 개수를 20으로 리셋하고, 남은 수가 0이거나 포커스/용품 시트 보기면 버튼 숨김. `더보기` 클릭으로 안 열린 세트가 히어로에 뜨면 `이 세트 보기` 가 목록을 그 세트까지 펼쳐 스크롤합니다.
  - 캐시 버전: `style.css?v=20261222s3` · `app.js?v=20261222r8` · `share.js?v=20261222sh2` (style.css/share.js 를 참조하는 전체 HTML 32개 갱신).
- **카카오톡 공유 복구(`assets/share.js`, `assets/style.css`)**: 공유 모달 `share-opts` 맨 위에 `.share-opt--kakao`(카카오 옐로 `#FEE500`) 버튼을 상시 노출. `window.ONFIT_CONFIG.kakaoJsKey` 또는 `<meta name="kakao-app-key">` 가 있으면 카카오 JS SDK 를 불러와 초기화하고 `window.Kakao.Share.sendDefault`(feed)로 공유하며, 앱키/SDK 가 없거나 미초기화면 제목·URL 을 클립보드에 복사하고 `카카오톡에 붙여넣기 해 주세요` 토스트+힌트를 표시. 모바일 `navigator.share` 공유 시트는 기존처럼 우선 동작. (repo 에 카카오 앱키·기존 카카오 공유 코드는 없었음 — git 이력 확인)
- **상품 직링크 `.html` 보완(`assets/app.js`)**: `productLinkUrl(id)` → `SHARE_BASE + 'p/' + encodeURIComponent(id) + '.html'` (기존 `p/<id>` 는 확장자 누락). `p/` 참조 곳 전수 확인 결과 다른 누락 없음(`build-product-pages.py`·sitemap 은 이미 `.html`).
- **검증(로컬 Chromium headless 1280·390)**: 데스크톱/모바일 순서(hero→검색→탭바→최근본→세트), 최초 최근본 `hidden`, 20개+더보기(96→76…), 카드 클릭·딥링크·히어로 버튼 기록, 최대 6개·중복 제거·지우기, 검색/카테고리/탭 전환 리셋, 생활 20+17·핫딜 12(버튼 없음), 히어로 3초 전환·후보 212(116+96), 카카오 버튼(#FEE500)·폴백 토스트·복사·mailto, `navigator.share` 유지, `p/<id>.html` 200 — 40/40 통과, 콘솔·JS 오류 0·가로 넘침 0. 스크린샷/리포트 `work/onfit-ui-1222-verify/`.


## 2026-12-22 추가 — 유사어 사전 병합본 · 즉시 이미지 4건 연결 · P0 납품 19컷 검수 교체 · 업로드 검수지침 문서화

김은정 님 태블릿(@kimeunjeong560) 측 우선 요청 4건과 이채원 님(@leechaewon145) 측 P0 납품 19컷을 검수해 반영했습니다.

- **유사어 사전(`data/0-emotion-synonyms.json`)**: 2026-12-22 병합본(45,249B)으로 교체 — 신규 201건(`mood` +59단어: confidence +17 · flutter +6 · calm +8 · refresh +5 · comfort +13 · reassure +10, `situation` +70단어: work +10 · workout +1 · date +27 · inlaws +12 · gather +14 · home +6, `extra.seasonWeatherToKeys` +22키, `extra.eventsToKeys` +50키). 기존 단어 삭제 0, 20키(mood 8 · situation 12) 유지, `priority` 15개·`extra.meta` 동일, `_meta` 없음.
- **즉시 이미지 4건 연결(`data/looks.json` top-level `items[]`)**: `search-022`←`assets/img/models/beauty-eye-wrinkle-care-d1.webp` · `search-025`←`beauty-semi-matte-base-d1.webp` · `search-026`←`beauty-concealer-base-d1.webp` · `search-104`←`beauty-toneup-sunbase-d1.webp`. 4건 모두 기존 `image` 없음 → 상세 컷 연결, `p/search-0xx.html` 직링크 페이지·OG(`assets/img/og/p-search-0xx.jpg`) 재생성.
- **P0 납품 19컷 검수·교체**: 이채원 님 납품 19컷(전량 900×1200 WebP)을 `assets/img/models/`에 반영. dHash-16(16×16) 최근접 거리 50~97로 자동 반려 기준(≤10) 여유 통과, 19컷 상호 거리 최소 20 초과, 육안 검수 위반(정장·레이스 캐미솔·2줄 이상 목걸이·손·입·얼굴 붕괴·비율) 0. `beauty-cleansing`·`beauty-daily-moisture`는 `modelImage`를 새 모델 컷(`assets/img/models/beauty-cleansing.webp`·`beauty-daily-moisture.webp`)으로 교체(이전: 제품 단독 사진 `assets/img/beauty-cleansing.jpg`·`assets/img/madeca-cream.jpg`, `imageNote` 제거), 19세트 `modelAlt`를 새 컷에 맞게 갱신, 변경 세트 `s/*.html`·OG 이미지(`assets/img/og/{세트ID}.jpg`) 재생성.
- **업로드 검수지침 문서화**: `docs/onfit-upload-audit-guide.md` 추가(2026-12-22 확정본, 2,439B).

## 2026-12-29 추가 — 핫딜 45회차: 순샘 주방세제·위니스트 군인 핫팩 2종 추가 (핫딜 10 → 12종)

- **소스**: 양이 135차 정기 핫딜 스캔(`memory/clones/601560df-kimeunjeong727/pickle/2026-12-29-0823/received/0-hotdeal-scan-2026-12-29-0900.md`, 2026-12-29 09:00 KST) 신규 통과 비식품 2종. 커밋 **`a467794`** · GitHub Pages `built`(a467794, 55s, 2026-12-29T00:32:15Z→00:33:09Z).
  - 직전 `11255c2`·`20b5145` 두 푸시의 Pages 빌드가 `errored`("Page build failed.") 상태였으나, `20b5145`는 되돌리지 않고 이번 커밋 푸시로 빌드가 정상 `built`로 복귀.
- **추가 1 — `hotdeal-soonsaem-dish-detergent-3p` (`HD-1223-241`)**: 순샘 베이킹소다 피톤치드향 주방세제 리필, 1.4L, 3개 · **6,280원**(쿠팡 와우회원가 · 일반 8,850원 · 정가 20,700원 · 70%↓ · 무료배송 로켓배송) · 쿠팡 파트너스 `pageKey=59120556` · 쿠팡 골드박스 `37918` + 에펨코리아 `10700032001`(12/29 08:35) · 3회 등장 중 일반·와우 역대 최저 · 사진 `assets/img/living/soonsaem-dish-detergent-3p.jpg`(1000×1000 JPG 151,215B, 쿠팡 CDN 1000x1000ex 공식 이미지) · OG 800×419 63,469B · `p/hotdeal-soonsaem-dish-detergent-3p.html`.
- **추가 2 — `hotdeal-winist-military-hotpack-50` (`HD-1223-242`)**: 위니스트 국내생산 대용량 군인 핫팩 160g 50개 대형 · **16,910원**(G마켓 쿠폰가: 21,000−2,100−1,050−940 · 개당 약 338원 · 무료배송 롯데택배 · 19%↓) · G마켓 `goodscode=4888272496`(비제휴) · 에펨코리아 `10699924834`(06:49) + 뽐뿌 `759423`(08:59:55) 2출처 · 사진 `assets/img/living/winist-military-hotpack-50.jpg`(600×600 JPG 104,142B, G마켓 대표 이미지 `gdimg.gmarket.co.kr/4888272496/still/1000` WebP 첫 프레임·흰 배경 변환) · OG 800×419 89,170B · `p/hotdeal-winist-military-hotpack-50.html`.
- **데이터**: `data/living.json` items 44→46 · `tabs[hotdeal].categories[living].itemIds` 6→8 · `counts.hotdealCards` 10→12 · `data/index.json` `categories.hotdeal` living desc에 2종 이름 추가 · `python3 scripts/build-product-pages.py` → 상품 페이지 470개(424+46) · `sitemap.xml` 변동 0. `looks.json`·`living-pros-cons.json`·`living-picks.json`·일반 생활 34종은 변경 없음.
- **라이브 검증(200 · SHA-256 일치)**: `http://onfit.kro.kr/data/living.json`(hotdealCards 12 · items 46) · `data/index.json` · 사진 2·OG 2 · `p/hotdeal-*.html` 2개(→ `?p=` 이동) · 390px `#hotdeal` 화면: 오늘 딜 4개(세이피 KF94·도블레 도마·순샘 주방세제·위니스트 핫팩)·생활·주방 4칩·사진 전부 로드·콘솔 오류 0·생활 탭 34종 유지 — `work/hd135/round45/verify_live45.py` **16/16 PASS** · 스크린샷 `work/hd135/round45/screens/hotdeal-top-390.png`·`hotdeal-390.png`. (앞선 12/27~12/28 딜은 `dealDate`가 지나 목록에서 내려간 상태 — 앱의 당일 딜 규칙대로.)
- **링크 확인(2026-12-29 09:31)**: 쿠팡 파트너스 `pageKey=59120556` → HTTP 302 → `coupang.com/vp/products/59120556`(lptag=AF9747118) · G마켓 상품 URL curl 403(봇 차단)이나 `web_fetch` 정상(16,910원 쿠폰가·무료배송 롯데택배·오늘출발 12시 전 확인).

## 2026-12-29 추가 — 핫딜 47회차: 샥즈 오픈런 프로 2 미니·참그린 식세기 세제 2종 추가 (핫딜 12 → 14종)

- **소스**: 양이 136차 정기 핫딜 스캔(`memory/clones/601560df-kimeunjeong727/pickle/2026-12-29-0823/received/0-hotdeal-scan-2026-12-29-1000.md`, 2026-12-29 10:00 KST) 신규 통과 비식품 2종. 반영 전 `git pull --rebase`로 원격 `44cfc9f`(#66 모델 컷 교체) 동기화. 커밋 **`451ede7`** · GitHub Pages `built`(451ede7, 2026-12-29T01:27:13Z→01:27:49Z).
- **추가 1 — `hotdeal-shokz-openrun-pro2-mini` (`HD-1223-243`)**: 샥즈 오픈런 프로 2 미니 스포츠 블루투스 방수 골전도 이어폰, 블랙, S821 · **139,000원**(쿠팡 와우회원가 · 일반 149,000원 · 정가 269,000원 · 48%↓ · 무료배송) · 쿠팡 파트너스 `pageKey=9794307265` · 쿠팡 골드박스 `87003`(12/29 첫 등장·리뷰 518·평점 4.5) + 에펨코리아 `10700086103`(12/29 09:11, `vendorItemId=93318269190` 완전 일치) · 사진 `assets/img/living/shokz-openrun-pro2-mini.jpg`(1000×1000 JPG 46,931B, goldbox.today 87003 og:image — 쿠팡 CDN 1000x1000ex) · OG 800×419 30,351B · `p/hotdeal-shokz-openrun-pro2-mini.html` · 카테고리 가전·디지털(`appliance`).
- **추가 2 — `hotdeal-chamgreen-truewash-dw-refill-3p` (`HD-1223-244`)**: 참그린 트루워시 식기세척기 액체세제 리필 1.15L×3개 (옵션2) · **13,532원**(옵션2 기본가 19,900원 · 쿠폰 15%+20% 쿠폰가 · 개당 약 4,510원 · 32%↓ · 무료배송) · 오늘의집 `store.ohou.se/goods/3830436`(비제휴, `network: ohou`) · 에펨코리아 `10699509662`(12/29 09:29) + 뽐뿌 `759430`(12/29 09:57:28) 2출처 · 사진 `assets/img/living/chamgreen-truewash-dw-refill-3p.jpg`(1000×1000 JPG 134,471B, 오늘의집 대표 이미지 `prs.ohousecdn.com/.../v1-437268352606336.jpg` w=1200 → 1000 리사이즈) · OG 800×419 64,792B · `p/hotdeal-chamgreen-truewash-dw-refill-3p.html` · 카테고리 생활·주방(`living`).
- **데이터**: `data/living.json` items 47→49 · `tabs[hotdeal].categories[living].itemIds` 8→9(참그린) · `[appliance].itemIds` 2→3(샥즈) · `counts.hotdealCards` 12→14(생활 35 유지) · `data/index.json` `categories.hotdeal` living·appliance desc 갱신 · `python3 scripts/build-product-pages.py` → 상품 페이지 473개(424+49) · `sitemap.xml` `posts/winter-outing-oatmeal.html` lastmod 12-28→12-29(44cfc9f가 12-29 수정) 1줄 외 변동 0. `looks.json`·`living-pros-cons.json`·`living-picks.json`·기존 생활 35종·기존 핫딜 12종 무변경. 이월 1건(ASUS ROG 20주년 세트 15,990,000원) 미추가.
- **라이브 검증(200 · SHA-256 일치)**: `http://onfit.kro.kr/data/living.json`(hotdealCards 14 · items 49 · 로컬과 바이트 일치) · `data/index.json` · `sitemap.xml` · 사진 2·OG 2 · `p/hotdeal-*.html` 2개(→ `?p=hotdeal-*` 이동) · 390px `#hotdeal` 화면: 오늘 딜 6개(샥즈·참그린·위니스트·순샘·도블레·세이피), 칩 생활·주방 5/가전·디지털 1, 신규 카드 사진 1000px 로드, 샥즈 `sponsored noopener` 파트너스 링크·참그린 직링크 `noopener`, 콘솔 오류 0 — `work/hd47/verify_live.py` **14/14 PASS** · 스크린샷 `work/hd47/screens/hotdeal-390-top.png`. (12/27~12/28 `dealDate` 딜은 앱의 당일 딜 규칙대로 목록에서 내려간 상태.)
- **링크 확인(2026-12-29 10:29)**: 쿠팡 파트너스 `pageKey=9794307265` → HTTP 302 → `coupang.com/vp/products/9794307265`(lptag=AF9747118, ctag=9794307265) · 오늘의집 `3830436` `web_fetch` 200(대표 16,500원·옵션2 리필 1.15L 3개 19,900원·무료배송).

## 2026-12-29 추가 — 핫딜 49회차: AMD 7800X3D 가격 정정(357,700원) + 핫딜 상품 딥링크 수정

- **소스**: 양이 137차 정기 핫딜 스캔(`memory/clones/601560df-kimeunjeong727/pickle/2026-12-29-0823/received/0-hotdeal-scan-2026-12-29-1100.md`, 2026-12-29 11:00 KST, 유효 85건 / 13개 카테고리) — 등록 14종 전원 생존, `201` AMD 7800X3D 판매가 365,000원·맞춤가 357,700원 보고. 신규 통과 2건(`HD-1223-245` ASUS ROG 20주년 세트 15,990,000원 · `HD-1223-246` 러닝양말 5켤레 4,870원)은 미등록 보류, 만료 2건(`234`·`235`)은 사이트 반영 없음.
- **가격 정정 — `hotdeal-amd-ryzen-7800x3d-multipack` (`HD-1223-201`)**: 킹덤몰 `https://www.kingdommol.com/shop/product_detail.html?pd_no=110252` 직접 확인(euc-kr · 180,549B · md5 `820ae9f3ecfbf3ca15d461195dccfd28`) — **판매가 365,000원 / 맞춤가 357,700원**, 품절 아님. `data/living.json`: `price` 343,000→**357,700** · `origPrice` 350,000→**365,000** · `discount` 2% 유지 · `priceNote` "맞춤가 357,700원 · 판매가 365,000원 · 멀티팩(쿨러 미포함) · 무료배송" · `basis` "킹덤몰 · 판매가 365,000원 → 맞춤가 357,700원·무료배송·멀티팩(쿨러 미포함)·품절 아님 · 퀘이사존·아카라이브 2출처 (2026-12-27 확인 · 2026-12-28 재확인 · 2026-12-29 11:00 기준 가격 인상 반영)" · `checkedAt`/`linkCheckedAt` 2026-12-29 · `dealDate` 2026-12-27 유지. `python3 scripts/build-product-pages.py` → `p/hotdeal-amd-ryzen-7800x3d-multipack.html` 재생성(title/description/OG 357,700원 · 정가 365,000원). `counts.hotdealCards 14`·`items 49`·기존 생활 35종 무변경.
  - 커밋 **`7415d42`** `fix(온핏): 핫딜 49회차 — AMD 7800X3D 가격 정정 (343,000→357,700원)` (2파일, +13/−13) → Pages `built`(2026-12-29T02:25:29Z→02:26:01Z). 반영 전 `git pull --rebase`로 `b796168` 동기화.
- **핫딜 상품 딥링크 수정 — `assets/app.js`·`index.html`**: 검증 중 발견한 기존 버그 — 핫딜 상품 `p/hotdeal-*.html`이 보내는 `?p=hotdeal-…`가 "‘hotdeal-…’ 상품을 찾을 수 없어 전체 세트를 보여 드립니다"로 뜨고 `#hotdeal-<slug>` 퍼머링크도 같은 증상(등록 핫딜 14종 전부). 원인은 ① looks.json 후처리에서 `living-` 접두만 제외하고 `hotdeal-` 접두를 제외하지 않아 living.json 딥링크를 덮어씀 ② `#hotdeal-<slug>` 해시가 id를 `living-`+slug로 변환(실제 id는 `hotdeal-`+slug) ③ `?hotdeal=`·`?item=`도 같은 이유로 실패.
  - 수정: looks.json 조건에 `&& pWanted.indexOf('hotdeal-') !== 0` 추가 · `hotdealIdFrom()` 신설(`#hotdeal-<slug>`·`?hotdeal=` → `hotdeal-<slug>`, 중복 접두 정규화로 slug가 `hotdeal-`로 시작하는 `yejimiin`·`roroboa`도 매칭) · `livingIdFrom()`이 `hotdeal-` id 통과 · `applyItemDeepLink()`의 axis 미지정 시 아이템 tabs로 생활/핫딜 추론 · `index.html` app.js 캐시버전 `v=20261229a1→a2`.
  - 커밋 **`e7c8162`** `fix(온핏): 핫딜 상품 딥링크(?p=hotdeal-...) 및 #hotdeal- 해시 매핑 버그 수정` (2파일, +16/−5) → Pages `built`(2026-12-29T02:33:49Z→02:34:36Z).
- **라이브 검증**: `work/hd49/verify_live.py` **23/23 PASS**(핫딜 딥링크 수정 후 기준 — 라이브 `data/living.json` 200·로컬 바이트 일치 SHA-256 `8d52db412ae28855…`·price 357,700·origPrice 365,000·구 가격 343,000 없음·hotdealCards 14/items 49 · `p/hotdeal-amd-…html` 200·357,700원/365,000원 · 390px `#hotdeal` 오늘 딜 6개 · `?p=` 딥링크 지난 딜 카드 357,700원·킹덤몰 noopener · 콘솔 오류 0) · `work/hd49/verify_live_deeplink.py` **21/21 PASS**(라이브 `assets/app.js` 로컬 일치 `2b8cd9b041df88a3…` · `?p=hotdeal-amd-ryzen-7800x3d-multipack` → 핫딜 탭 지난 딜 카드 357,700원/정가 365,000원·킹덤몰 noopener · `?p=hotdeal-shokz-openrun-pro2-mini` → 오늘 딜 1개 보는 중 139,000원 · `?p=living-winix-heater-fbhe150-pwk` → 생활 탭 위닉스 카드 · `?p=femiryworld-camel-single-long-coat` 코디·`?p=cushion` 뷰티 pick-row 강조 · `#hotdeal-amd-…`·`#hotdeal-shokz-…`·`#hotdeal-yejimiin-…` 카드 · 기본 탭 오늘 딜 6장/생활 35종/코디·뷰티 렌더 · 콘솔 오류 0) · 로컬 `work/hd49/verify_local_deeplink.py` **38/38 PASS** · 스크린샷 `work/hd49/screens/live-p-hotdeal-amd-390.png` 外.

## 2026-12-29 추가 — 네이버 제휴 2건(#88 릴리이브·#90 아로마티카) + 핫딜 139차(201 가격 정정·신규 2종 → 핫딜 16종)

- **네이버 쇼핑커넥트 회신 `1a2bfefbf3e6e1c4`(2026-12-29 12:54 KST, 온핏 신규 비제휴 93건 요청)**: 발급 O 2건(`#88`·`#90`) 반영, 미적용 X 91건은 기존 링크 유지. 처리 내역은 `work/gmail-30min-2026-12-26/APPLIED.md`.
  - **#88 릴리이브 스칼프턴 시카 PDRN 브러쉬 앰플 100ml** (`lilyeve-scalpturn-cica-pdrn-brush-ampoule-100ml`, 뷰티 #38 `beauty-scalp-scaling`): 제휴 링크 `brandconnect.naver.com/affiliates/1033072786528032?channelProductNo=12079309789&ac=b_ed` 반영 · `affiliate: true`·`network: naver`·`seller: 릴리이브`·`linkCheckedAt: 2026-12-29`. 도착 페이지 = 릴리이브 네이버 브랜드스토어 상품번호 12079309789, 정가 40,000원 → 28% 할인 **28,800원**(기존 CJ온스타일 가격 동일), 배송비 3,000원(70,000원 이상 무료), 평점 4.79·리뷰 1,848. #38 세트 판매처 표기·합계 70,000원 유지.
  - **#90 아로마티카 티트리 퓨리파잉 헤어 토닉 100ML** (`aromatica-tea-tree-purifying-tonic-100ml`, 뷰티 #47 `beauty-scalp-flake-ampoule`): 제휴 링크 `brandconnect.naver.com/affiliates/1033072910898784?channelProductNo=354461217&ac=b_ed` 반영 · `affiliate: true`·`network: naver`·`seller: 아로마티카`·`linkCheckedAt: 2026-12-29`. 도착 페이지 = 아로마티카 네이버 브랜드스토어 상품번호 354461217, 정가 20,000원 → 20% 할인 **16,000원**(기존 29CM 20,000원에서 정정)·무료배송·평점 4.84·리뷰 5,851 → `price` 20,000→16,000 · `origPrice` 20,000 · `discount` 20. #47 `pieces`·`match`·`note` 합계 99,000→**95,000원**.
  - **⚠ 회신 URL 형식**: 회신의 `/1028992401369984/affiliates/…`(계정번호 경로)는 curl·브라우저 모두 404 → 기존 온핏 네이버 제휴 링크(17종)와 같은 `/affiliates/{id}?channelProductNo=…&ac=b_ed` 형식으로 반영(같은 어필리에이트 ID·channelProductNo, 브라우저 200 → 상품 페이지 리다이렉트 확인).
- **핫딜 139차 스캔**(`0-hotdeal-scan-2026-12-29-1300.md`, 13:00 KST, 유효 90건/13개 카테고리):
  - **`201` AMD 7800X3D 가격 정정**: 킹덤몰 `pd_no=110252` curl 200(euc-kr · 180,574B · md5 `f8305429644b5c8dc3d40be3490437bc`) — **판매가 355,000원 / 맞춤가 347,900원** → `hotdeal-amd-ryzen-7800x3d-multipack` `price` 357,700→**347,900** · `origPrice` 365,000→**355,000** · `discount` 2 유지 · `priceNote` "맞춤가 347,900원 · 판매가 355,000원 · 멀티팩(쿨러 미포함) · 무료배송" · `basis`·`checkedAt`/`linkCheckedAt` 갱신. `p/hotdeal-amd-ryzen-7800x3d-multipack.html` 재생성.
  - **신규 1 — `hotdeal-fiji-moraxella-laundry-detergent-herb-3p` (`HD-1223-249`)**: 피지 모락셀라 실내건조 세탁세제 허브향 2.1L+1L+냄새제거부스터 N단독기획 · **19,900원**(17% 쿠폰가 · 페이지 23,900원/정가 42,900원 44%↓ · 무료배송) · 네이버 LG생활건강 브랜드스토어 `11896593622`(비제휴) · 생활·주방 · 뽐뿌 `759465`(11:48) + 어미새 `218090746`(11:56) 2출처 · 공식 브랜드스토어 베스트 1위 확인(23,900원·평점 4.85·리뷰 9,459) · 사진 `assets/img/living/fiji-moraxella-laundry-detergent-herb-3p.jpg`(1000×1000 JPG 178,369B, 네이버 shop-phinf 대표 이미지) · OG 800×419.
  - **신규 2 — `hotdeal-gillette-proshield-chill-blades-16p` (`HD-1223-250`)**: 질레트 프로쉴드 칠 면도날 16입 + 면도기 핸들 + 미니젤 증정 · **45,832원**(조건가: 페이지 69,900원 → 상품쿠폰 20% + 장바구니 2,000원 + 토스페이 15% 결제할인 · 정가 109,900원 36%↓ · 개당 약 2,865원 · 무료배송) · 오늘의집 `2873035`(비제휴) · 뷰티·욕실 · 에펨코리아 `10699499682`(00:02) + 어미새 `218085557`(12:14) 2출처 · 오늘의집 2873035 확인(69,900원 36%·리뷰 75·토스 최대 15% 결제할인) · 사진 `assets/img/living/gillette-proshield-chill-blades-16p.jpg`(1000×1000 JPG 168,745B, 오늘의집 대표 이미지) · OG 800×419.
  - **데이터**: `data/living.json` items 49→51 · hotdeal 생활·주방 9→10(피지) · 뷰티·욕실 2→3(질레트) · `counts.hotdealCards` 14→**16** · `data/index.json` `categories.hotdeal` living·beauty desc 갱신 · `python3 scripts/build-product-pages.py` → 상품 페이지 539개(488+51) · `sitemap.xml` 변동 0. `looks.json`·일반 생활 35종·기존 핫딜 14종(가격 정정 1종 제외) 무변경.
- **커밋·배포**: **`7eb42cb`** `fix(온핏): 네이버 제휴 2건(#88·#90) 및 핫딜 139차 반영` (12파일 +192/−42) → GitHub Pages `built`(2026-12-29T04:39:54Z→04:40:29Z).
- **라이브 검증(`work/hd139/verify_live.py`, 390px)**: **48/48 PASS** — 라이브 `data/living.json`·`data/looks.json`·`data/index.json`·`p/` 5개·사진 2·OG 2 로컬 바이트 일치 · `?set=beauty-scalp-scaling`(28,800원·릴리이브·합계 70,000원·`sponsored noopener` 링크) · `?set=beauty-scalp-flake-ampoule`(16,000원·아로마티카·합계 95,000원·99,000 없음·`sponsored noopener`) · `?p=hotdeal-amd-ryzen-7800x3d-multipack`(347,900원/355,000원·357,700 없음·킹덤몰 noopener) · `?p=hotdeal-fiji…`(19,900원/23,900원) · `?p=hotdeal-gillette…`(45,832원/69,900원·조건가 문구) · `#hotdeal` 오늘 딜 8개(기존 6+신규 2) · 신규 카드 사진 로드 · `p/` → `?p=` 리다이렉트 · 콘솔 오류 0 · 스크린샷 `work/hd139/screens/`.
- **미등록 보류**: 없음(139차 신규 2건 모두 등록). 이전 보류 유지: `HD-1223-245` ASUS ROG 20주년 세트 · `HD-1223-246` 러닝양말 5켤레. (138차 스캔의 신규 통과 `HD-1223-247` 피죤 드라이시트 240매 · `HD-1223-248` 앙블랑 휴대 물티슈 12팩은 이번 브리프 범위 밖으로 미등록.)

## 2026-12-29 추가 — 생활 탭 일주일 계획(2026-12-30~2027-01-05) 생활상품 4종 등록 (생활 35→39종)

- **출처**: 2026-12-29 19:29 KST Gmail `1a2c1596d516e90c` `[Muse가 보낸 메일] 온핏 일주일 계획과 실어야 하는 상품 목록 — 피클 작업 지침`. 온핏 생활 탭에 없던 생활상품 4종을 실상품·실가격·실판매 URL·대표 이미지로 확인해 등록. 모두 **비제휴(affiliate:false)** 실판매 URL 그대로(쇼핑커넥트 제휴 발급 전까지). 네이버 브랜드스토어·스마트스토어 2종은 추후 발급 요청용 채널 상품번호를 함께 기록.
  1. **`living-lg-codezero-a9-ax920bwe` — LG 코드제로 오브제컬렉션 A9 무선청소기 AX920BWE** (12/30 수 연말 대청소 글 핵심 · 최우선)
     - 판매처: **LG전자 공식몰** · 실판매 URL `https://www.lge.co.kr/product/vacuum-cleaners/ax920bwe-bkor1` · 모델코드 `AX920BWE`(구성 O920BWE 본체 + T-ST4WL 올인원타워 · 카밍 베이지 · 흡입 전용)
     - 가격: **760,000원**(정가 1,180,000원, 35% 할인 · 쿠폰 적용 시 710,000원 · 최대혜택가 660,300원) · 무료배송·설치비 무료 · 평점 4.9·리뷰 1,578건 · 최근 7일 244대 판매 · 최대 흡입력 280W·약 2.49kg
     - 근거: LG전자 공식몰 상품 페이지 직접 확인(2026-12-29 19:36 KST). 다나와 최저 665,630원·쿠팡 716,500원 등도 확인했으나 공식몰을 등록 URL로 채택. (네이버 브랜드스토어에는 해당 모델 미취급 — brand.naver.com/lge 베스트 상품에 없음)
     - 대표 이미지: `assets/img/living/lg-codezero-a9-ax920bwe.jpg` (LG 공식몰 갤러리 `static.lge.co.kr/kr/images/vacuum-cleaners/md10328840/gallery/large01.jpg` 2000×2000 → 1000×1000 JPG)
  2. **`living-philips-airfryer-na342-00` — 필립스 3000시리즈 에어프라이어 7.2L NA342/00 + 베이킹트레이** (1/1 금 새해 집밥 글 핵심)
     - 판매처: **필립스생활가전코리아 공식 네이버 브랜드스토어** · 실판매 URL `https://brand.naver.com/philipsdomesticappliances/products/11255636949` · **channelProductNo(상품번호) `11255636949`** · 모델코드 `NA342/00`(7.2L 바스켓형 · 상단 투명창 · 2000W)
     - 가격: **169,000원**(정가 279,000원, 39% 할인 · 쿠폰할인가 168,000원) · 무료배송 · 평점 4.88·리뷰 1,640건·구매 1,630 · 베이킹트레이 포함
     - 근거: 네이버 쇼핑 검색(2026-12-29)에서 판매자 "필립스생활가전코리아공식" 공식 브랜드스토어 상품 확인 + 브랜드스토어 페이지 평점 4.88(1,640건 리뷰) 확인. (네이버 가격비교 최저 123,360원은 제3자 판매자라 제외)
     - 대표 이미지: `assets/img/living/philips-airfryer-na342-00.jpg` (브랜드스토어 대표 이미지 `shop-phinf.pstatic.net/20261222_157/..._347394348.jpg?type=o1000` 1000×1000 JPG)
  3. **`living-roborock-qrevo-l-pro` — 로보락 Qrevo L Pro 로봇청소기** (1/3 일 로봇청소기 글 핵심)
     - 판매처: **로보락 공식 수입사 (주)한의코퍼레이션의 '로보락판매점' 네이버 스마트스토어** · 실판매 URL `https://smartstore.naver.com/roborock/products/13297904540` · **channelProductNo(상품번호) `13297904540`** · 모델코드 `Qrevo L Pro`(RRE0PEE · 화이트)
     - 가격: **559,000원**(정가 1,190,000원, 53% 할인 · 쿠폰할인가 558,000원) · 무료배송 · 평점 4.87·리뷰 2,211건 · 흡입력 18,500Pa·고온 물걸레 세척(최대 75℃)·온풍 건조·자동 먼지 비움·자동 물통 채움·물걸레 리프팅 10mm
     - 근거: 네이버 쇼핑 검색(2026-12-29)에서 로보락판매점 559,000원·평점 4.87(2,211건) 확인, N프라이스·프라이스토리 2026-12-28 19:00~12-29 00:30 관측가 559,000원 일치. 스마트스토어 주소는 공개 리뷰 인용(2026-12-22)에서 확인. (로보락 공식 브랜드스토어 brand.naver.com/roborock은 S10/S9 시리즈만 취급, Qrevo L Pro 미등록)
     - 대표 이미지: `assets/img/living/roborock-qrevo-l-pro.jpg` (로보락판매점 판매 페이지 대표 제품 컷, 흰 배경 860×860)
  4. **`living-nespresso-essenza-mini-c30` — 네스프레소 에센자 미니 C30 캡슐커피머신 (화이트, C30-WH)** (1/5 화 커피머신 글 핵심)
     - 판매처: **네스프레소 공식몰** · 실판매 URL `https://www.nespresso.com/kr/ko/order/machines/original/essenza-mini-c30-w-ref` · 모델코드 `C30-WH`(에센자 미니 C30 화이트)
     - 가격: **219,000원** · 머신 페이백(커피 12회 분할 할인) 적용가 88,920원(최대 130,080원 페이백) · 웰컴 기프트 오리지널 커피 7캡슐 · 19bar·물통 0.6L·2.3kg·예열 약 25초
     - 근거: 네스프레소 공식몰 상품 페이지 라이브 확인(2026-12-29 19:39 KST). 네이버 검색(2026-12-29)에서 네이버 공식스토어 스타터팩 148,560원(정가 218,560원, 32% 할인, 쿠폰할인가 147,560원, 평점 4.92·리뷰 1,947건)도 확인했으나 공식스토어 상품 URL을 확보하지 못해 공식몰 상품 페이지를 등록 URL로 채택(스타터팩 가격은 basis에 기록).
     - 대표 이미지: `assets/img/living/nespresso-essenza-mini-c30.jpg` (네스프레소 공식몰 갤러리 `essenza-mini-C-gallery-3.jpg` 화이트 C30 800×800 JPG)
- **데이터**: `data/living.json` items 51→55 · 생활가전 itemIds 21→25 · `counts.livingCards` 35→**39** · note 갱신 · `data/index.json` `updated` 2026-12-29(생활 카테고리 4개 품목은 기존 desc의 로봇청소기·무선청소기·에어프라이어·커피머신에 이미 포함 → desc 변경 없음) · `index.html`·`assets/app.js` "생활 39종 전체"·"생활가전 25종" 표기, `app.js?v=20261229a3` · `python3 scripts/build-product-pages.py` → 상품 페이지 543개(488+55) · `p/living-*.html` 4개·OG 800×419 4장 신규, 기존 파일 변동 0.
- **커밋·배포**: **`fb192ef`** `feat(온핏): 생활 탭 일주일 계획 생활상품 4종 추가 — LG 코드제로 A9 AX920BWE·필립스 NA342/00·로보락 Qrevo L Pro·네스프레소 에센자 미니 C30 (생활 35→39종)` (16파일 +307/−15) → GitHub Pages `built`(commit `fb192ef3570a3d9c3046f57b8fc455152d290629`).
- **라이브 검증(`work/onfit-living-week/verify_live.py`, 390px)**: **54/54 PASS** — 라이브 `data/living.json`·`data/index.json`·`index.html`·`assets/app.js`·`p/` 4개·사진 4·OG 4 로컬 바이트 일치 · `?p=living-lg-codezero-a9-ax920bwe`(760,000원/1,180,000원/35%·평점 4.9·리뷰 1,578·LG전자 공식몰 `rel=noopener`·`target=_blank`) · `?p=living-philips-airfryer-na342-00`(169,000원/279,000원/39%·평점 4.88·필립스 브랜드스토어 `noopener`) · `?p=living-roborock-qrevo-l-pro`(559,000원/1,190,000원/53%·평점 4.87·로보락판매점 `noopener`) · `?p=living-nespresso-essenza-mini-c30`(219,000원·88,920원 페이백 문구·공식몰 `noopener`) · 생활 탭 `전체 39` 칩·그리드 39종·신규 4종 카드 사진 로드(naturalWidth 800~1000)·`생활 39종 전체` 제목 · `p/` → `?p=` 4건 리다이렉트 · 콘솔 오류 0 · 스크린샷 `work/onfit-living-week/screens/`(live-p-*-390.png 4장·live-living-all-390.png).
- **미등록 보류**: 없음(4종 모두 등록). 참고: 로보락 Qrevo L Pro는 로보락 공식 브랜드스토어에 없어 공식 수입사 스마트스토어를, 네스프레소 에센자 미니 C30은 네이버 공식스토어 상품 URL 미확보로 공식몰 페이지를 등록 URL로 사용. 추후 쇼핑커넥트 제휴 발급 가능 상품: 필립스 `11255636949`(brand.naver.com/philipsdomesticappliances), 로보락 `13297904540`(smartstore.naver.com/roborock).

## 2026-12-30 추가 — 핫딜 138·140차 미등록 3종 반영(피죤 드라이시트·앙블랑 물티슈·세타필 로션 세트) — 핫딜 16→19종

- **소스**: 양이 138차 정기 스캔(`memory/clones/601560df-kimeunjeong727/pickle/2026-12-29-0823/received/0-hotdeal-scan-2026-12-29-1200.md`, 12/29 12:00 KST) 신규 통과 2종(`HD-1223-247` 피죤 드라이시트·`HD-1223-248` 앙블랑 물티슈) + 140차 정기 스캔(`…0-hotdeal-scan-2026-12-29-1400.md`, 12/29 14:00 KST) 신규 통과 1종(`HD-1223-251` 세타필 로션 세트) — 핸드오프 `handoffs/🔥-온핏-핫딜-138-140차-3건-확인-등록`. 반영 전 `git pull --rebase`(origin/main `40f97d4` 동기화, 변경 0).
- **2026-12-30 04:04~04:14 KST 직접 재확인(전부 판매중·품절 아님 → 3종 모두 등록, 보류 0건)**:
  - **`hotdeal-pigeon-signature-dryer-sheet-240` (`HD-1223-247`) — 드라이시트 건조기용 피죤 시그니처 120매 x1개+40매x2개+1개p(향3종택1) 총240매** · **19,510원**(쿠폰가 · 판매가 23,500원 · 할인률 16% · [피죤]마트&라이프 건조기용120매 10%할인 −2,350원 · [누구나] SUPER 마트&라이프 7% 쿠폰 −1,640원 · 무료배송 CJ택배) · G마켓 `2133979989`(피죤공식몰, 비제휴).
    - 근거: 에펨코리아 `10700389515`(12/29 11:36) + 더쿠 `4446135166`(12/29 11:50) 2출처. G마켓 페이지 직접 확인(Chrome 04:14 · web_fetch 04:04): 19,510원 쿠폰가·판매가 23,500원·무료배송 CJ택배·평점 4.5·상품평 242·"30일 내 가장 저렴한 가격"·"가격인하! 평소보다 2,420원 저렴해졌어요"·1/7(목) 도착 88%·구매하기/쿠폰받기 버튼 활성. 사진 `assets/img/living/pigeon-signature-dryer-sheet-240.jpg`(1000×1000 JPG 511,092B, `gdimg.gmarket.co.kr/2133979989/still/1000`).
  - **`hotdeal-enblanc-portable-wipes-12p` (`HD-1223-248`) — 앙블랑 휴대 물티슈 12팩 (20매×12팩, 총 240매)** · **4,900원**(쿠폰 적용가·쿠폰 받기 필요 · 페이지 판매가 16,000원(할인 전 44,000원 63%↓) · 배송비 3,500원(네이버 멤버십 무료배송·N내일배송) · 선착순 2,027명 한정 3차 물량 추가 입고) · 네이버 브랜드스토어 `enblanc` `13971930801`(비제휴).
    - 근거: 더쿠 `4446113324`(12/29 11:07) + 어미새 `218085674`(12/29 11:18) 2출처. 12/29 138차 시점 2차 물량은 품절 댓글(어미새 "주문중 품절됐네요")·지름알림 판매종료 표기였으나, **2026-12-30 04:07 KST Playwright 직접 확인**: 제목 `[3차 물량 추가 입고] 앙블랑 휴대 물티슈 12팩 4,900원` · 상세문 "3차 물량 추가 오픈… 선착순 2,027명 한정 수량… 4,900원 특별 혜택가 그대로" · 판매가 16,000원(63%↓)·배송비 3,500원·N내일배송 12/31 도착 · `productStatusType SALE`·`stockQuantity 3,896`·schema.org `InStock`·`soldout false`·구매하기 버튼 활성·"최근 1주간 5,111명 구매". 사진 `assets/img/living/enblanc-portable-wipes-12p.jpg`(1000×1000 JPG 93,800B, 브랜드스토어 공식 대표 이미지 `shop-phinf.pstatic.net/20261228_79/…_1544397164.jpg?type=o1000` — '앙블랑이 쏜다 2027명 한정 수량' 공식 포스터).
  - **`hotdeal-cetaphil-moisturising-lotion-set` (`HD-1223-251`) — 세타필 로션 473ml 3개 + 118ml 로션 2개 + 50g 크림 + 샤워글러브 증정** · **25,410원**(시크릿 쿠폰 적용가·대상자 한정 · [누구나] 쿠폰가 27,900원 · 판매가 49,900원 · 무료배송(1.5만원 이상)·스타배송) · G마켓 `3108637509`(갈더마코리아 공식, 비제휴).
    - 근거: 뽐뿌 `759454`(12/29 11:13) + 에펨코리아 `10700696806`(12/29 13:50) + 어미새 `218104378`(12/29 13:53) 3출처(시크릿 적용 25,410원·일반 쿠폰 27,900원 일치). G마켓 페이지 직접 확인(Chrome 04:14 · web_fetch 04:08): **판매가 49,900원 → 27,900원 쿠폰가(44%↓)** = G마켓 추가할인 −12,020원 + [누구나] 세타필 스타배송 20% 중복쿠폰 −9,980원(쿠폰받기 버튼) · 평점 4.8·상품평 21,195 · 스타배송 내일(목) 12/31 도착보장(밤 12시 전 주문 시) · 무료배송(1.5만원 이상 구매 시) · 해외배송 가능 표기 · 구매하기 활성. **25,410원은 비로그인 페이지에 표시되지 않는 시크릿 쿠폰 대상가**(커뮤니티 3출처·지름알림 "지마켓 할인 카드 7% 추가 할인" 문구)라 priceNote에 "대상자 한정·[누구나] 27,900원" 병기. 사진 `assets/img/living/cetaphil-moisturising-lotion-set.jpg`(1000×1000 JPG 237,074B, `gdimg.gmarket.co.kr/3108637509/still/1000`, 473ml 3병 컷).
- **데이터**: `data/living.json` items 55→58 · `tabs[hotdeal].categories[living].itemIds` 10→12(피죤·앙블랑) · `[beauty].itemIds` 3→4(세타필) · `counts.hotdealCards` 16→**19** · `data/index.json` `categories.hotdeal` living·beauty desc 갱신 · `dealDate`/`checkedAt`/`linkCheckedAt` 모두 2026-12-30(오늘의 딜 3종으로 노출).
  - **표기 수정**: 오늘의 딜 카드(`buildDealCard`) 부제가 `item.category` 를 그대로 써서 신규 3종을 `category: living/beauty` 로 넣으면 카드에 "beauty · 오늘 올라옴" 처럼 영문 내부값이 노출됨 → 3종 `category` 를 한글 라벨(`생활·주방`/`뷰티·욕실`)로 넣고 필터용 값은 `hotdealCategoryId`(`living`/`beauty`)로 분리(기존 초기 핫딜 항목과 동일 형식). `index.html`·`assets/app.js` 는 변경 없음(핫딜 개수·칩 desc 모두 데이터에서 동적으로 읽고 `living.json` 은 `cache:'no-store'` 로 받음).
- **산출물**: 사진 3장 · `assets/img/og/p-hotdeal-*.jpg`(800×419) 3장 · `p/hotdeal-pigeon-signature-dryer-sheet-240.html`·`p/hotdeal-enblanc-portable-wipes-12p.html`·`p/hotdeal-cetaphil-moisturising-lotion-set.html` 3개 신규 · `python3 scripts/build-product-pages.py` → 상품 페이지 546개(488+58) · `sitemap.xml` 변동 0.
- **커밋·배포**: **`7892401`** `feat(온핏): 핫딜 138·140차 미등록 3종 추가 — 피죤 드라이시트·앙블랑 물티슈·세타필 로션 세트 (핫딜 16→19종)` (11파일 +221/−5) → GitHub Pages `built`(2026-12-29T19:21:35Z→19:22:13Z).
- **라이브 검증(`work/hd138-140/verify_live.py`, 390px)**: **43/43 PASS** — 라이브 `data/living.json`(hotdealCards 19·items 58·livingCards 39)·`data/index.json`·`p/` 3개·사진 3·OG 3 로컬 바이트(SHA-256) 일치 · `#hotdeal` 오늘의 딜 3개(세타필·앙블랑·피죤) · 카드 부제 한글 라벨(`생활·주방 · 오늘 올라옴`/`뷰티·욕실 · 오늘 올라옴`, `living ·`/`beauty ·` 없음) · 사진 3장 1000px 로드 · 390px 가로 넘침 0 · `?p=hotdeal-pigeon…`(19,510원/23,500원·G마켓 피죤공식몰 noopener)·`?p=hotdeal-enblanc…`(4,900원/16,000원·쿠폰 적용가·배송비 3,500원·네이버 noopener)·`?p=hotdeal-cetaphil…`(25,410원/49,900원·27,900원·시크릿 문구·갈더마코리아 noopener) · `#hotdeal-<slug>` 3개 카드만 보기 · `p/` 3개 → `?p=` 리다이렉트 · 생활 탭 39종 유지 · 콘솔 오류 0 · 스크린샷 `work/hd138-140/screens/`. 로컬 `work/hd138-140/verify_local.py` 16/16 PASS.
- **참고(종료 임박)**: 같은 날 04:10 KST 카카오 톡딜 확인 — `212` 로로보아 푹 IH 곰솥 12L(29,900원·주문 693개·11,856명·리뷰 4) · `213` 예지미인 롱 팬티라이너 323개(톡딜가 16,900원~·최대혜택 15,900원·주문 2,219개·6,744명·리뷰 2,838) 모두 "톡딜 종료임박"·기간 `12/27 17:00 ~ 12/30 23:59` 진행 중(오늘 23:59 종료 예정).
- **미등록 보류**: 없음.

## 2026-12-30 추가 — 핫딜 141차 이상 2건(201·242) 점검·수정: AMD 7800X3D(킹덤몰) 품절 제거 · 위니스트 군인 핫팩 가격 정정 — 핫딜 19→18종

- **소스**: 양이 141차 정기 스캔(`memory/clones/601560df-kimeunjeong727/pickle/2026-12-30-0445/received/0-hotdeal-scan-2026-12-30-0400.md`, 04:01~04:30 KST) — 활성 핫딜 16종 재확인 중 `201` 확인 불가(킹덤몰 도메인 응답 이상) · `242` 가격 변동 의심(19,950원). 핸드오프 `handoffs/🔥-온핏-핫딜-141차-이상-2건-201-242-점검-수정`. 반영 전 `git pull --rebase`(origin/main `073d172` 동기화, 변경 0).
- **`201` `hotdeal-amd-ryzen-7800x3d-multipack` — 품절로 카드 제거**: 2026-12-30 04:46~04:56 KST 직접 재확인.
  - 스캔이 본 루트 이상(`whoisdomain.kr/forward`)과 달리 **`https://www.kingdommol.com/shop/product_detail.html?pd_no=110252` 은 정상 응답 200**(euc-kr · 180,199B · md5 `1074e6f1041684609bc270514dbf9ad3`, curl + web_fetch + Chrome 04:57 모두 동일) — 사이트는 다시 열려 있음. DNS `www.kingdommol.com` → 58.229.184.105.
  - 그러나 상품 페이지 구매 영역이 `<a class="btn soldout soldout1"><span>품절</span> 상품입니다.</a>` · 본문 "품절 상품입니다." 표시 → **판매 중지(품절)**. 가격 표시는 판매가 355,000원(맞춤가 347,900원, 로그인 영역) 그대로.
  - 조치: `data/living.json` items 58→**57** · `tabs[hotdeal].categories[appliance].itemIds` 3→**2**(보스 QC 울트라·샥즈 오픈런 프로 2 미니) · `counts.hotdealCards` 19→**18** · `living.json` appliance desc·`data/index.json` hotdeal appliance desc에서 AMD 문구 제거 · `assets/img/living/amd-ryzen-7800x3d-multipack.jpg` 삭제 · `build-product-pages.py` 가 `p/hotdeal-amd-ryzen-7800x3d-multipack.html`·`assets/img/og/p-hotdeal-amd-ryzen-7800x3d-multipack.jpg` 정리(상품 페이지 546→545개).
- **`242` `hotdeal-winist-military-hotpack-50` — 가격 정정(16,910→19,950원)**: 2026-12-30 04:47~04:48 KST G마켓 `4888272496` 직접 확인(web_fetch + Chrome, 비로그인).
  - 페이지: **할인률 5% · 기존가 21,000원 → 19,950원 쿠폰가** · 쿠폰 내역 `판매가 21,000원 → [누구나] SUPER 마트&라이프 5% 쿠폰 −1,050원 → 쿠폰가 19,950원` · 평점 4.6·상품평 133개 · 구매하기/쿠폰받기 활성 · 오늘출발(오후 12시 전)·내일 12/31 도착확률 93%·무료배송 롯데택배 → **재고 정상**. 기존 등록가 16,910원(19%↓)은 판매자 −2,100·추가할인 −1,050이 함께 있던 조건가로, 그 할인이 종료되어 5% 쿠폰만 남음.
  - 조치: `price` 16,910→**19,950** · `origPrice` 21,000 유지 · `discount` 19→**5** · `priceNote` "G마켓 쿠폰가(판매가 21,000원 → [누구나] SUPER 마트&라이프 5% 쿠폰 −1,050원) · 개당 약 399원 · 무료배송" · `checkedAt`/`linkCheckedAt` 2026-12-30 · `basis` 갱신(카드 근거 라벨에 옛 가격이 남지 않게 "판매자 할인 종료로 등록가 인상 반영"으로 표기) · `dealDate` 2026-12-29 유지(오늘의 딜로 올리지 않음) · `p/hotdeal-winist-military-hotpack-50.html` 재생성(19,950원/정가 21,000원/5%).
  - `data/index.json` living desc의 "위니스트 군인 핫팩 160g 50개 대형"은 이름만 있어 변경 없음.
- **커밋·배포**: **`786e128`** `fix(온핏): 핫딜 141차 — AMD 7800X3D(킹덤몰) 품절 제거 · 위니스트 핫팩 가격 정정 … (핫딜 19→18종)` (6파일 +16/−94) → GitHub Pages `built`(2026-12-29T19:50:30Z→19:51:21Z) → **`720e45d`** `fix(온핏): 핫딜 242 위니스트 basis 문구에서 옛 가격 제거` → Pages `built`(19:54:19Z).
- **라이브 검증(`work/hd141/verify_live.py`, 390px)**: **34/34 PASS** — 라이브 `data/living.json`(hotdealCards 18·items 57·livingCards 39·SHA-256 `f0dd4d94…`)·`data/index.json`·`p/hotdeal-winist-…html`·사진·OG 로컬 바이트 일치 · 삭제 반영 404(`p/hotdeal-amd-…html`·`assets/img/living/amd-…jpg`·`assets/img/og/p-hotdeal-amd-…jpg`) · `?p=hotdeal-winist-…` 지난 딜 카드 19,950원/21,000원/5%·구가 16,910 없음·G마켓 직판매 `rel=noopener target=_blank` · `#hotdeal-winist-…` 지난 딜 1개 보는 중 · `?p=`/`#hotdeal-amd-…` 카드 없음 · `#hotdeal` 오늘의 딜 3개(피죤·앙블랑·세타필) 유지·사진 3장 1000px 로드·390px 가로 넘침 0 · `p/hotdeal-winist-…html` → `?p=` 리다이렉트 · 생활 탭 39종 유지 · 콘솔 오류 0 · 스크린샷 `work/hd141/screens/`(live-p-hotdeal-winist-390.png·live-hotdeal-top-390.png·live-p-hotdeal-amd-gone-390.png). 증빙: `work/hd141/km110252_20261230_0447.html`·`km_110252_body.txt`·`km_110252_soldout_1280.png`(킹덤몰 품절) / `gm_4888272496` G마켓 확인.
- **건드리지 않음(브리프 지시)**: `HD-1223-252` AULA 독거미 F87S(지마켓 `4950028367`, 46,500~46,900원·해외배송·상품평 0·90일 최저 42,810원 대비 +9% 열위) → **등록 보류**(`CONFIRM.md` 기록만). `238` 세이피 KF94 100매 → 상품 생존(7,700원~·12/31 23:59) → 카드 유지.

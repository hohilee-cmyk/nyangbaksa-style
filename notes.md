# 운영 메모 — 링크·가격 확인 기록 (2026-12-17)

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

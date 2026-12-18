# 온핏 ONFIT — 냥박사의 스타일 노트 (nyangbaksa-style)

패션 코디 · 뷰티(화장품·미용) 두 축으로 운영하는 정적 사이트입니다. 사이트 이름은 「온핏 ONFIT」이며, 로고·파비콘은 CI(`assets/img/onfit-logo.svg`, 아치 테두리 + 단풍잎 심볼)를 씁니다. 색은 CI의 살구·로즈·라벤더에서 가져와 아이보리 바탕(`#fdf8f5`)에 연한 포인트로만 씁니다.
GitHub Pages(`main` 브랜치 `/ (root)`)에 올려 `https://hohilee-cmyk.github.io/nyangbaksa-style/` 로 서비스하는 것을 전제로 만들었습니다.
- 특가 사이트(`nyangbaksa-deals`)와는 별개의 저장소이며, 그 저장소의 파일과 `data/items.json` 은 이 사이트와 무관합니다.
- 프레임워크·빌드 없음. HTML + CSS + 바닐라 JS + JSON 하나(`data/looks.json`).

## 폴더

```
index.html                 홈(히어로 → 코디 세트 → 뷰티 세트 → 최근 글 → 고지)
about.html                 사이트 소개
privacy.html               개인정보처리방침
posts/                     글 8편 (코디 6 + 뷰티 2)
assets/style.css           스타일 (모바일 우선)
assets/app.js              data/looks.json 을 읽어 세트·글 목록 렌더
assets/img/                상품 사진(판매처 제공 실제 이미지) + 온핏 로고·심볼·앱 아이콘
assets/img/og/             og:image 용 800px 폭 JPG(세트별·홈·글) — 자동 생성
s/{세트ID}.html            세트별 정적 공유 페이지(카톡 미리보기용 og:* + ?set= 리다이렉트) — 자동 생성
scripts/build-share-pages.py  looks.json 과 posts/*.html 로 s/*.html·og 이미지·글 og 메타를 다시 만드는 스크립트
data/looks.json            세트·상품·글 데이터 (아래 스키마)
robots.txt / sitemap.xml
.nojekyll                  GitHub Pages 에서 Jekyll 처리 생략
notes.md                   확인한 링크 표·가격·추가 예정 목록(운영 메모)
```

## data/looks.json 스키마

```json
{
  "site": "냥박사의 스타일 노트",
  "updated": "YYYY-MM-DD",
  "priceCheckedAt": "YYYY-MM-DD",
  "items": [
    {
      "id": "knit",
      "name": "상품명(판매 페이지 표기 그대로)",
      "price": 19800,
      "origPrice": 95240,
      "discount": 79,
      "url": "https://link.coupang.com/a/XXXX",
      "image": "assets/img/knit.jpg",
      "category": "상의",
      "axis": "style",
      "volume": "(화장품만) 145ml",
      "functionality": "(화장품만) 기능성 표시 확인 결과",
      "checkedAt": "YYYY-MM-DD",
      "seller": "쿠팡",
      "affiliate": true,
      "short": "짧은 이름(히어로 구성 표시용)"
    },
    {
      "id": "coat-camel",
      "name": "일반 판매처 상품명",
      "price": 54000,
      "url": "https://판매처/상품",
      "category": "아우터",
      "axis": "style",
      "checkedAt": "2026-12-17",
      "seller": "로미스토리",
      "affiliate": false,
      "colorName": "카멜(촬영 확인)",
      "swatch": "#b98f61",
      "note": "색상 옵션·소재 상세 미확인"
    }
  ],
  "looks": [
    {
      "id": "style-work-knit",
      "type": "style",
      "name": "겨울 출근 니트",
      "situation": ["work"],
      "mood": [],
      "keyMain": "색은 세 개면 충분합니다",
      "keySub": "이 색대로 출근이 끝납니다",
      "story": [
        { "tab": "감성", "body": "이 차림일 때의 기분 1~2문장" },
        { "tab": "상황", "body": "어떤 장면·일정에 맞는지 1~2문장" },
        { "tab": "이야기", "body": "색·소재·관리법에 얽힌 짧은 배경 1~2문장" }
      ],
      "hook": "위는 크림, 겉은 카멜, 아래는 검정 — 색은 셋뿐이다",
      "why": "왜 이렇게 입는지 한 단락",
      "gender": "women",
      "seasons": ["winter"],
      "items": ["knit", "earrings", "backpack"],
      "post": "posts/knit-layering.html"
    },
    {
      "id": "beauty-hair",
      "type": "beauty",
      "name": "겨울 모발 마무리 2단계",
      "situation": [],
      "mood": [],
      "keyMain": "에센스는 마른 머리보다 젖은 머리에",
      "keySub": "겨울에 머리가 뻣뻣해지는 날",
      "hook": "헹굼 다음 순서 하나만 바꿔도 결이 달라짐",
      "beautyCategory": "hair-body",
      "items": ["conditioner", "hair_essence"],
      "post": "posts/winter-hair.html"
    }
  ],
  "posts": [
    { "title": "글 제목", "path": "posts/xxx.html", "summary": "한 줄 요약", "axis": "style", "date": "YYYY-MM-DD" }
  ]
}
```

### 필드 규칙

| 필드 | 값 |
|---|---|
| `type` | `"style"`(코디) 또는 `"beauty"`(뷰티) — 두 축은 화면·필터·상품이 서로 섞이지 않습니다. |
| `situation` | 상황 태그의 배열(한 세트에 하나). 상황 필터는 상단 **상황·감정 인덱스** 하나로 통일되어 있고(2026-12-18 두환님 지시로 세트 섹션의 상황 칩 줄은 삭제), `data/index.json` 의 `terms`(`field: situation`)에 단어를 넣으면 인덱스 칩이 자동으로 생깁니다. 카드 윗줄에는 `index.json` 의 `label`(경조사·면접·출근·나들이 등)이 나옵니다. |
| `mood` | 이 차림일 때의 기분 태그 배열. 2026-12-18 확정된 감정 8단어(`confidence` 자신감 · `flutter` 설렘 · `calm` 차분함 · `refresh` 기분전환 · `ease` 여유 · `comfort` 편안함 · `fresh` 산뜻함 · `reassure` 든든함) 중 **하나만** 적습니다. `data/index.json` 의 `terms`(field: `mood`)와 같은 key입니다. |
| `story` | 세트 구성 아래 짧은 이야기 3칸(스토리 탭). `[{ "tab": "감성"\|"상황"\|"이야기", "body": "짧은 글" }]`. 탭 이름은 `감성 / 상황 / 이야기`로 확정. **세 칸 모두 1~2문장씩 채우는 것이 원칙**(빈 칸은 패널이 숨겨져 눌러도 아무것도 안 보임). - `감성` = 이 차림일 때의 기분, `상황` = 어울리는 장면·일정, `이야기` = 색·소재·관리법에 얽힌 **블로그·SNS 글 1편으로 이어지는 질문 훅**(예: "카멜과 크림을 나란히 두면 왜 안정되어 보일까요?"). 이야기 뒤에는 `post` 상세 글 링크(`이 세트 설명 더 읽기 →`)가 이어 붙는다. 상품 스펙·가격·효능을 새로 쓰지 않습니다. 원리 설명(`why`)은 스토리 탭이 아니라 세트 구성 본문(상품 목록 바로 위)에 그대로 둡니다. |
| `keyMain` / `keySub` | 카드 맨 윗줄 두 줄. `keyMain` = 그 세트의 **관찰·테크닉 한 문장**(예: "색은 세 개면 충분합니다"), `keySub` = 그게 통하는 **상황·기분 한 문장**(예: "이 색대로 출근이 끝납니다"). 룩 제목(`name`)은 키워드 자리에 쓰지 않고, 코디 카드에서는 `keySub` 아래 작은 회색 줄로만 나옵니다. |
| `hook` | 예전 한 줄 훅. `keyMain`/`keySub` 가 없을 때 대신 쓰입니다(남겨 두되 새 문구는 `keyMain`/`keySub` 에 씁니다). |
| `gender` | `style` 세트만: `"women"` \| `"men"` \| `"unisex"` (필터: 코디 세트 영역의 작은 보조 칩 전체/여성/남성/공용) |
| `seasons` | `"winter"` \| `"spring"` \| `"summer"` \| `"autumn"` 배열 (카드에 태그로 표시) |
| `beautyCategory` | `beauty` 세트만: `"lip"` \| `"base"` \| `"skin"` \| `"hair-body"` (필터: 전체/립/베이스/스킨케어·클렌징/헤어·바디) |
| `items` | `items[].id` 배열. 카드에 상품 사진·상품명·가격·`보러 가기`(새 창)가 나오고 합계가 자동 계산됩니다. |
| `post` | 그 세트와 이어지는 글 경로. 글 → 세트(`next-set` 버튼), 세트 → 글(`관련 글 읽기`) 양방향 링크입니다. |
| `url` | 쿠팡 상품은 쿠팡 파트너스 단축 링크(`https://link.coupang.com/a/...`, `lptag=AF9747118` 302 확인 완료). 그 밖의 판매처는 확인한 상품 상세 페이지의 일반 링크. |
| `seller` / `affiliate` / `network` | 판매처 이름과 제휴 여부. `affiliate: true` 면 카드에 판매처 옆 `제휴 링크`를 표시하고 `rel="sponsored noopener"`로 엽니다. `network`는 `coupang`(쿠팡 파트너스) 또는 `adpick`(애드픽). `false` 면 판매처 이름만 표시하고 `rel="noopener"`로 엽니다. 발급한 애드픽 링크는 `data/affiliate-links.json`에 기록합니다. |
| `swatch` / `colorName` | 상품 사진을 저장소에 두지 못한 경우 색 견본(HEX)과 확인한 색 이름. `image` 가 없으면 견본으로 표시하며 깨진 `<img>` 는 나오지 않습니다. |
| `note` | 미확인 항목·배송비 등 확인 범위 메모. 카드 하단 또는 글 상품 줄에 표시합니다. |
| `image` | 저장소 안의 파일만 사용(외부 핫링크 금지). 판매처 제공 실제 상품 이미지, 492×492 JPEG. 없으면 `swatch` 색 견본으로 대체. |
| `modelImage` / `imageNote` | 카드 맨 위 착장 컷. `modelImage` 가 없는 세트는 가짜 착장 사진 대신 **구성 패널**(상품 사진을 01·02·03 으로 나란히 놓은 줄)로 그리고, 캡션에 `imageNote`(기본 `세트 구성 상품 사진 · 모델 착장 컷 아님`)를 답니다. |
| `pieces` | 모델 컷도 상품 사진도 없는 세트의 구성 항목 메모 배열 `[{ "label": "아우터", "name": "...", "meta": "소재 · 예상 가격대" }]`. `modelImage` 와 연결된 상품이 모두 비면 01·02… 목록 패널로 그려지고, 그 세트가 히어로에 걸리면 사진 대신 문장 패널(`.hero--text`)로 보여 줍니다. 상품 링크·확정가가 없을 때만 쓰고, 상품이 확인되면 `items` 로 옮깁니다. **모델 컷(`modelImage`)은 있는데 연결 상품이 없는 세트**(예: `style-daily-camel-cream`)도 `pieces` 로 구성을 남길 수 있습니다 — 카드에는 착장 컷이 그려지고 구성 항목 패널은 나오지 않으므로, 예상 가격대는 `note` 에 함께 적어 화면에서 보이게 합니다. |
| `functionality` | 화장품의 기능성화장품 표시 확인 결과. 확인되지 않았으면 효능 문구를 쓰지 않습니다. |

### data/index.json — 상황·감정 인덱스

헤더 아래 인덱스 검색 영역과 칩은 이 파일 하나로 만들어진다(단어가 비면 영역 전체가 숨는다). 2026-12-18 두환님 확정으로 **상황 11개 · 감정 8개**가 들어가 있다.

```json
{
  "updated": "YYYY-MM-DD",
  "searchPlaceholder": "상황·감정으로 찾기 (예: 출근 단정)",
  "terms": [
    { "key": "interview", "label": "면접", "field": "situation", "aliases": ["면접복장", "면접룩"] },
    { "key": "calm", "label": "차분함", "field": "mood", "aliases": ["차분한", "단정한", "단정", "깔끔한"] }
  ]
}
```

- `terms[].key` — `looks[].situation` / `looks[].mood` 에 적을 값(영문 slug).
- `terms[].label` — 화면에 보이는 말(한국어). 칩·검색어로 쓰인다.
- `terms[].field` — `situation` 또는 `mood`. 화면에서 `상황` / `감정` 두 줄로 나뉜다.
- `terms[].aliases` — 같은 단어로 검색되게 묶는 말. 감정 축은 실제 기분 단어를 라벨로 쓰고, 패션 형용사(`단정한`·`깔끔한`·`꾸안꾸`·`미니멀`·`화사한` 등)는 여기에 넣어 `출근 단정` 같은 검색이 계속 걸리게 한다.
- `terms[].emptyHint` — 그 단어로 걸리는 세트가 하나도 없을 때 상태 줄에 덧붙일 한 줄(지금은 `나들이`).
- **한 세트는 상황 1개 + 감정 1개만 갖는다(1:1).** 축마다 대표 값 하나.
- 단어를 누르면 코디·뷰티 두 탭 모두 그 태그가 붙은 세트만 즉시 남고(아래 세트 목록·개수·히어로가 함께 바뀐다), 다시 누르면 해제된다. **상황 줄과 감정 줄은 각각 독립된 필터 축**이라 둘 다 고르면 둘 다 맞는 세트만 남는다(예: `출근` + `차분함` → 코디 2 · 뷰티 2, 검색 `출근 단정`과 같은 AND).
- **상황 줄·감정 줄 맨 앞에 각각 `전체` 칩**이 있다. 초기(검색·선택 없음)에는 둘 다 켜짐(로즈 채움)이고, 그 줄의 단어를 고르면 그 줄의 `전체`만 꺼진다. `상황 > 전체`는 상황 선택을, `감정 > 전체`는 감정 선택을 풀며(검색어가 걸려 있으면 검색어도 함께 비움), 다른 줄·성별·뷰티 카테고리 필터는 그대로 둔다. 검색어가 있거나 두 줄 선택이 비었을 때 성별/카테고리 필터는 각자의 `전체` 칩이 담당한다.
- 검색창은 띄어쓰기를 지운 부분일치라 `출근단정` = `출근 단정한` = `출근` + `단정`이고, 단어로 알아보지 못한 말(`코트`, `쿠션`)은 세트 본문 글에서 찾는다.
- `코디` / `뷰티` 탭 바는 헤더 바로 아래, 상황·감정 인덱스 검색 영역 **위**에 있다. 스크롤 중에는 화면 위에 고정되고, 다른 탭으로 옮기면 그 카테고리 시작점으로 스크롤된다.

#### 지금 세트가 있는 단어 / 아직 없는 단어

| 축 | 세트 있음 | 아직 없음(칩을 누르면 빈 결과 안내) |
|---|---|---|
| 상황 | `work` 출근 7 · `daily` 데일리 4 · `gather` 파티 3 · `outing` 나들이 3 · `ceremony` 경조사 3 · `inlaws` 상견례 2 · `interview` 면접 1 · `workout` 운동 1 · `travel` 여행 1 · `blinddate` 소개팅 1 · `date` 데이트 1 | (없음) |
| 감정 | `calm` 차분함 9 · `ease` 여유 6 · `confidence` 자신감 4 · `comfort` 편안함 3 · `fresh` 산뜻함 2 · `reassure` 든든함 2 · `flutter` 설렘 1 · `refresh` 기분전환 1 | (없음) |

> `home`(집)·`gather`(모임)는 예전 1단계 칩이 쓰던 key라서 `gather` 를 `파티` 인덱스 단어와 같이 씁니다(`home` 은 인덱스 단어 없이 `집` 세트로만 남아 있다). `outing` **나들이**는 2026-12-18 두환님이 정한 상황어로, 예전 `주말`을 대표 단어에서 내리고 `주말·주말룩·주말코디`를 `aliases` 로만 남긴 것입니다(그래서 `주말` 검색도 나들이로 걸린다). 두 주말 세트는 1:1 규칙 때문에 각각 `home`·`gather` 로 두었고 `emptyHint` 로 안내합니다. 빈 단어는 세트를 새로 만들 때 채웁니다.

## 세트·상품 추가 절차

1. 쿠팡 파트너스에서 상품을 확인하고 `간편 링크 만들기`(또는 상품 링크 → `링크 생성`)로 단축 URL을 만든다.
2. `curl -s -o /dev/null -D - "https://link.coupang.com/a/XXXX" -A 'Mozilla/5.0' | grep -i location` 로 **302 + `lptag=AF9747118`** 을 확인한다.
3. 상품 사진은 파트너스 응답의 `product[image]`(쿠팡 CDN)에서 받아 600px 이하 JPEG로 `assets/img/` 에 저장한다.
4. `data/looks.json` 의 `items` 에 한 줄, `looks` 에 세트 하나를 추가한다. 화면은 자동 반영된다.
5. 새 글을 쓰면 `posts/` 에 파일을 만들고 `posts` 배열에 제목·요약을 추가한다(홈 최근 글 5편에 자동 노출). `sitemap.xml` 에도 URL을 넣는다.
6. 일반 판매처 상품은 사진을 저장소에 복사하지 않고 `swatch` 색 견본으로 표시한다(외부 핫링크 금지).
7. CSS·JS를 고치면 `?v=20261217d` 같은 버전 쿼리를 올린다.

## 지키는 규칙

- AI로 만든 모델이 상품을 입은 사진, 가상 착장 합성, '직접 찍은 것처럼 보이는' 연출은 쓰지 않습니다. 상품 사진은 판매처 제공 이미지만 사용합니다.
- 글은 체험 후기가 아니라 **고르는 기준·사이즈 판단·사용 순서·색 조합** 정보형으로 씁니다.
- 화장품: 기능성화장품으로 표시된 제품만 판매 페이지 문구를 인용할 수 있고(출처 표시), 일반 화장품은 판매처가 쓴 효능 문구도 옮기지 않습니다. 체험 서술("촉촉하다", "발림성이 좋다") 금지.
- 결제·광고 집행·유료 플랜 없음. 실명·전화번호·주소·개인 아이디 없음. 폼·로그인·개인정보 수집 없음.
- 애드센스 코드는 각 페이지 `<head>` 의 `<!-- ADSENSE -->` 자리에만 넣습니다(현재는 주석만).

## 배포

1. GitHub 에서 `nyangbaksa-style` 저장소를 **Public** 으로 만든다(빈 저장소, README 체크 안 함).
2. `git remote add origin https://github.com/hohilee-cmyk/nyangbaksa-style.git && git push -u origin main`
3. 저장소 Settings → Pages → Source `Deploy from a branch`, Branch `main`, 폴더 `/ (root)` → Save.
4. 1~3분 뒤 `https://hohilee-cmyk.github.io/nyangbaksa-style/` 접속 확인.

## 로컬 확인

```
python3 -m http.server 8099
# http://127.0.0.1:8099/
```
`fetch('data/looks.json')` 를 쓰므로 `file://` 로 직접 열면 목록이 비어 보입니다. 서버로 열어 확인하세요.

## 세트별 공유 페이지 (`s/*.html`, `scripts/build-share-pages.py`) — 2026-12-18 추가

- 카카오톡·메신저 스크래퍼는 JavaScript를 실행하지 않고 HTML의 `og:*` 메타만 읽는다. 그래서 세트마다
  그 세트의 모델/상품 사진을 `og:image`로 담은 정적 페이지 `s/{세트ID}.html`을 만들어 두고, 카드의
  `공유하기` 버튼은 `https://hohilee-cmyk.github.io/nyangbaksa-style/s/{세트ID}.html`을 공유한다.
  이 주소를 사람이 열면 바로 `../?set={세트ID}`로 이동한다(meta refresh + `location.replace` + 폴백 링크).
- `og:title` = `{keyMain} · 온핏 ONFIT`, `og:description` = `{name} — {keySub}`,
  `og:image` = `assets/img/og/{세트ID}.jpg`(800px 폭 JPG, 모델 컷 `.webp`·`.jpg` 또는 모델 컷이 없는
  세트는 key 상품 사진에서 변환), `og:url` = `.../s/{세트ID}.html`.
- `posts/*.html` 머리에도 글별 `og:*` 블록(`<!-- OG:START -->…<!-- OG:END -->`)을 넣는다 — 연결된 세트의
  모델 컷, 없으면 본문 첫 상품 사진(`assets/img/og/post-{글}.jpg`)을 쓴다.
- 홈 `index.html`의 기본 `og:image`는 `assets/img/og/home.jpg`(히어로 세트의 모델 컷).
- 세트·글을 추가하거나 고친 뒤에는 저장소 루트에서 `python3 scripts/build-share-pages.py`를 실행해
  `s/*.html`·`assets/img/og/*.jpg`·글 og 메타를 다시 만든다(세트 목록에서 빠진 이전 산출물은 지운다).

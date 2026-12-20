# 온핏 ONFIT — 냥박사의 스타일 노트 (nyangbaksa-style)

패션 코디 · 뷰티(화장품·미용) · 생활(생활용품 시트) · 핫딜(오늘의 특가) 네 탭으로 운영하는 정적 사이트입니다. 사이트 이름은 「온핏 ONFIT」이며, 로고·파비콘은 CI(`assets/img/onfit-logo.svg`, 아치 테두리 + 단풍잎 심볼)를 씁니다. 색은 CI의 살구·로즈·라벤더에서 가져와 아이보리 바탕(`#fdf8f5`)에 연한 포인트로만 씁니다.
GitHub Pages(`main` 브랜치 `/ (root)`)에 올려 `https://hohilee-cmyk.github.io/nyangbaksa-style/` 로 서비스하는 것을 전제로 만들었습니다.
- 특가 사이트(`nyangbaksa-deals`)와는 별개의 저장소입니다. 핫딜 탭은 같은 상품(같은 단축 링크)을 따로 담아 보여 주고, 더 많은 특가는 `https://hohilee-cmyk.github.io/nyangbaksa-deals/` 로 바로가기 배너를 겁니다.
- 프레임워크·빌드 없음. HTML + CSS + 바닐라 JS + JSON(`data/looks.json`, `data/index.json`, `data/living.json`).

## 폴더

```
index.html                 홈(히어로 → 코디 세트 → 뷰티 세트 → 생활 용품 시트 → 오늘의 핫딜 → 최근 글 → 고지)
about.html                 사이트 소개
privacy.html               개인정보처리방침
posts/                     글 8편 (코디 6 + 뷰티 2)
assets/style.css           스타일 (모바일 우선)
assets/app.js              data/looks.json·data/index.json·data/living.json 을 읽어 세트·생활·핫딜·글 목록 렌더
assets/img/                상품 사진(판매처 제공 실제 이미지) + 온핏 로고·심볼·앱 아이콘
assets/img/living/         생활·핫딜 상품 사진 36장(쿠팡 파트너스 상품 컷 24 + 특가 사이트와 같은 상품 12) — 1종은 사진 없음(용도 아이콘)
assets/img/og/             og:image 용 800px 폭 JPG(세트별·홈·글) — 자동 생성
s/{세트ID}.html            세트별 정적 공유 페이지(카톡 미리보기용 og:* + ?set= 리다이렉트) — 자동 생성
scripts/build-share-pages.py  looks.json 과 posts/*.html 로 s/*.html·og 이미지·글 og 메타를 다시 만드는 스크립트
data/looks.json            코디·뷰티 세트·상품·글 데이터 (아래 스키마, 212세트·159상품)
data/index.json            탭별 통합 카테고리 칩(코디 5 · 뷰티 6 · 생활 6 · 핫딜 4) + 검색어(상황·감정) 색인
data/living.json           생활·핫딜 상품 37종 + 탭별 카테고리 정의 (아래 「생활·핫딜」 절)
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
| `category` | 2026-12-20 통합 카테고리 key. 코디 5개(`daily` 데일리·출근 · `outing` 나들이·여행 · `date` 데이트·모임 · `formal` 격식·행사 · `home` 집콕·산책) / 뷰티 6개(`skincare` · `cleansing` · `base` · `eye_lip` · `hair` · `body_scent`). 상단 **상황·감정 인덱스** 칩은 지금 탭의 `data/index.json` `categories[axis][]` 로 그려지고, 이 값으로 세트를 거릅니다. 관리자 편집(`edits.js`)도 이 필드를 씁니다. |
| `situation` | 예전 상황 태그의 배열(한 세트에 하나). 2026-12-20부터 상단 칩에는 쓰지 않고 검색어·별칭과 카드 윗줄 표시에만 씁니다. 카드 윗줄에는 `index.json` 의 `terms` label(경조사·면접·출근·나들이 등)이 나옵니다. |
| `mood` | 이 차림일 때의 기분 태그 배열. 2026-12-18 확정된 감정 8단어(`confidence` 자신감 · `flutter` 설렘 · `calm` 차분함 · `refresh` 기분전환 · `ease` 여유 · `comfort` 편안함 · `fresh` 산뜻함 · `reassure` 든든함) 중 **하나만** 적습니다. `data/index.json` 의 `terms`(field: `mood`)와 같은 key입니다. |
| `story` | 세트 구성 아래 짧은 이야기 3칸(스토리 탭). `[{ "tab": "감성"\|"상황"\|"이야기", "body": "짧은 글" }]`. 탭 이름은 `감성 / 상황 / 이야기`로 확정. **세 칸 모두 1~2문장씩 채우는 것이 원칙**(빈 칸은 패널이 숨겨져 눌러도 아무것도 안 보임). - `감성` = 이 차림일 때의 기분, `상황` = 어울리는 장면·일정, `이야기` = 색·소재·관리법에 얽힌 **블로그·SNS 글 1편으로 이어지는 질문 훅**(예: "카멜과 크림을 나란히 두면 왜 안정되어 보일까요?"). 이야기 뒤에는 `post` 상세 글 링크(`이 세트 설명 더 읽기 →`)가 이어 붙는다. 상품 스펙·가격·효능을 새로 쓰지 않습니다. 원리 설명(`why`)은 스토리 탭이 아니라 세트 구성 본문(상품 목록 바로 위)에 그대로 둡니다. |
| `keyMain` / `keySub` | 카드 맨 윗줄 두 줄. `keyMain` = 그 세트의 **관찰·테크닉 한 문장**(예: "색은 세 개면 충분합니다"), `keySub` = 그게 통하는 **상황·기분 한 문장**(예: "이 색대로 출근이 끝납니다"). 룩 제목(`name`)은 키워드 자리에 쓰지 않고, 코디 카드에서는 `keySub` 아래 작은 회색 줄로만 나옵니다. |
| `hook` | 예전 한 줄 훅. `keyMain`/`keySub` 가 없을 때 대신 쓰입니다(남겨 두되 새 문구는 `keyMain`/`keySub` 에 씁니다). |
| `gender` | `style` 세트만: `"women"` \| `"men"` \| `"unisex"` (필터: 코디 세트 영역의 작은 보조 칩 전체/여성/남성/공용) |
| `seasons` | `"winter"` \| `"spring"` \| `"summer"` \| `"autumn"` 배열 (카드에 태그로 표시) |
| `beautyCategory` | 예전 뷰티 분류(`"lip"` \| `"base"` \| `"skin"` \| `"hair-body"`). 2026-12-20부터 화면 필터는 `category` 6개를 쓰고 이 값은 호환용으로 남깁니다. |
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

### data/index.json — 상황·감정 인덱스 · 탭별 통합 카테고리

헤더 아래 인덱스 검색 영역과 칩은 이 파일 하나로 만들어진다(단어·카테고리가 비면 영역 전체가 숨는다).
2026-12-20부터 상단 칩은 **탭마다 6개 이하 통합 카테고리**다 — 2026-12-19 김은정 님(양이) 통합 구조안을 그대로 반영했다. `코디` 탭을 누르면 코디 5개, `뷰티` 탭을 누르면 뷰티 6개, `생활` 탭을 누르면 생활 6개(용도), `핫딜` 탭을 누르면 핫딜 4개(상황·감정) 칩 한 줄로 바뀐다. `categories.living`·`categories.hotdeal` 은 2026-12-20 생활·핫딜 탭과 함께 추가됐고, 상품 목록은 `data/living.json` 에 따로 둔다.

```json
{
  "updated": "YYYY-MM-DD",
  "searchPlaceholder": "상황·감정으로 찾기 (예: 출근 단정)",
  "categories": {
    "style":  [ { "key": "daily", "label": "데일리·출근", "desc": "…" }, … 5개 ],
    "beauty": [ { "key": "skincare", "label": "스킨케어", "desc": "…" }, … 6개 ]
  },
  "terms": [
    { "key": "interview", "label": "면접", "field": "situation", "aliases": ["면접복장", "면접룩"] },
    { "key": "calm", "label": "차분함", "field": "mood", "aliases": ["차분한", "단정한", "단정", "깔끔한"] }
  ]
}
```

- `categories[axis][]` — 그 탭의 상단 칩 목록(코디 5개 · 뷰티 6개). `key` 는 `looks[].category` 와 같은 값이고 `label` 이 칩 글자다. 칩을 누르면 그 카테고리 세트만 남고, 다시 누르면 해제된다(상태 줄의 `지우기` 로도 풀린다). 카테고리는 탭별로 따로 기억한다(코디 `격식·행사` 와 뷰티 `스킨케어` 는 서로 영향을 주지 않는다).
- `terms[]` — 예전 상황 11개 · 감정 8개 단어. 2026-12-20부터 **상단 칩에는 내리고 검색어·별칭으로만** 쓴다(`looks[].situation`·`looks[].mood` 와 함께). `terms[].key`·`label`·`aliases` 는 검색창이 띄어쓰기 없는 부분일치로 알아듣고(`출근단정` = `출근` + `단정`), 카테고리 이름(`스킨케어`·`헤어` 등)과 key 도 검색어로 알아듣는다. 단어로 알아보지 못한 말(`코트`, `쿠션`)은 세트 본문 글에서 찾는다.
- 검색어를 입력하면 그 검색은 코디·뷰티 두 탭 모두에 걸리고(상태 줄 `‘출근 단정’ — 코디 15세트 · 뷰티 3세트`), 카테고리 선택은 비워진다.
- `코디` / `뷰티` 탭 바는 헤더 바로 아래, 상황·감정 인덱스 검색 영역 **위**에 있다. 스크롤 중에는 화면 위에 고정되고, 다른 탭으로 옮기면 그 카테고리 시작점으로 스크롤된다.
- 세트 수(2026-12-20): 코디 `daily` 35 · `outing` 33 · `date` 24 · `formal` 6 · `home` 18 / 뷰티 `skincare` 22 · `cleansing` 10 · `base` 21 · `eye_lip` 15 · `hair` 13 · `body_scent` 15.

### data/living.json — 생활 · 핫딜 (2026-12-20 추가)

`data/looks.json`(코디·뷰티 212세트·159상품)은 건드리지 않고, 생활용품·특가 상품만 이 파일에 따로 담는다. 김은정 님(`@kimeunjeong727`, 양이)이 2026-12-20 보낸 `onfit-living-hotdeal-20261220.json` 초안을 검수해 반영한 것.

```json
{
  "site": "온핏", "updated": "2026-12-20", "priceCheckedAt": "2026-12-16~2026-12-19",
  "dealsSite": { "label": "냥박사 특가", "url": "https://hohilee-cmyk.github.io/nyangbaksa-deals/" },
  "tabs": [
    { "id": "living", "label": "생활", "kind": "용품 시트", "title": "생활 용품 시트", "intro": "…",
      "searchPlaceholder": "생활용품 찾기 (예: 가습기 건조기)",
      "categories": [ { "id": "kitchen", "label": "주방·설거지", "kind": "용도", "desc": "…", "keywords": [ … ], "itemIds": [ "living-scrubber", … ] }, … 6개 ] },
    { "id": "hotdeal", "label": "핫딜", "kind": "오늘의 특가", "title": "오늘의 핫딜", "asOf": "2026-12-19 목록 유지 (…)",
      "categories": [ { "id": "snack", "label": "출출할 때", "itemIds": [ … ] }, … 4개 ] }
  ],
  "items": [
    { "id": "living-scrubber", "slug": "scrubber", "short": "3M 수세미", "name": "…", "price": 7990, "origPrice": 19800, "discount": 59,
      "priceNote": null, "url": "https://link.coupang.com/a/…", "image": "assets/img/living/scrubber.jpg",
      "categoryId": "kitchen", "category": "주방·설거지", "hotdealCategoryId": null,
      "axis": "living", "tabs": [ "living" ], "checkedAt": "2026-12-16", "seller": "쿠팡", "affiliate": true, "network": "coupang",
      "reviewCount": null, "rating": null, "angle": null, "note": null,
      "situation": [ "daily", "home" ], "mood": [ "ease" ], "keywords": [ … ] }
  ]
}
```

- **상품 37종** = `2-products.md` 유래 25종 + `1-daily-products.md` 사이트 특가 목록(12/19 유지) 12종. 핫딜 12종은 모두 생활 탭에도 있고, 같은 `id`(예: `living-margaret`)를 쓴다.
- **하위 카테고리(탭별 6개 이하)** — 생활 6개(용도): `kitchen` 주방·설거지 6 · `clean` 청소·공기 8 · `winter-laundry` 겨울나기·빨래 6 · `pantry` 먹거리·간식·건강 9 · `body` 몸·위생 3 · `rest` 침구·휴식·반려 5 / 핫딜 4개(상황·감정): `snack` 출출할 때 4 · `meal` 한 끼 뚝딱 3 · `home-care` 집안·가족 챙길 때 3 · `self-care` 나를 챙길 때 2. 칩 구성의 원본은 `tabs[].categories` 이고 `data/index.json` `categories.living`·`categories.hotdeal` 에 같은 key·label 이 들어 있다(칩 그리기·검색용).
- **카드 요소**: `short` 제목 · `name` 부제 · `price`(+`origPrice`·`discount`) · `priceNote` 조건 · `checkedAt` 확인일(`null` 이면 `원본 목록 기준`) · `rating`·`reviewCount`·`ratingNote` · `angle` 해결 고민 · `note` 주의 메모 · `situation`·`mood`(기존 slug) · `keywords`(검색 보조: 라면·과자·음료·반려동물 등 상품명에 없는 말).
- **이미지**: `image` 는 `assets/img/living/{slug}.jpg` 또는 `null`. 36종은 실제 상품 사진(쿠팡 파트너스 상품 컷 24종 + 특가 사이트 `nyangbaksa-deals` 와 같은 단축 링크의 같은 상품 사진 12종), `living-ravili-feeder` 1종만 원본에 사진이 없어(CDN 404) **용도 아이콘 + `imageNote`** 로 표시하고 다른 상품 사진으로 대신하지 않는다.
- **버튼 링크**: `url` 은 원본 단축 링크 그대로(쿠팡 36 · 네이버 `naver.me` 1 = `living-omega3`). `affiliate: true` 면 `rel="sponsored noopener"`, 새 창.
- **제외(초안대로)**: 링크 미발급 후보 4종 · 가격검증 탈락 4종 · 기존 뷰티 상품 중복(헤드앤숄더 샴푸) 1 · 파트너스 블랙리스트 2 · 검색 링크/가격 미확인 4건.

#### 생활 · 핫딜 화면 동작 (`assets/app.js`)

- 상위 탭은 `코디 · 뷰티 · 생활 · 핫딜` 4개(`.tab[data-tab="style|beauty|living|hotdeal"]`). 히어로(모델 컷)와 AI 안내 줄은 코디·뷰티에서만 보이고, 생활·핫딜에서는 숨는다.
- **생활 탭**: 용도 6칩 + 보기 방식 토글 `카드 보기` / `용품 시트 (표)`. 용품 시트는 용도·상품·가격·확인일·링크 5칸 표이고(휴대폰은 확인일 칸을 상품 칸 안으로 넣어 4칸), 위 칩·검색과 연동된다. 표의 상품 이름을 누르면 그 상품 카드로 간다.
- **핫딜 탭**: 상황·감정 4칩 + 기준 줄(`asOf`) + `냥박사 특가에서도 보기` 바로가기 배너(`dealsSite.url`).
- **검색(상황·감정 인덱스)**: 생활·핫딜 탭에서는 `상품명 · 짧은 이름 · 카테고리 이름 · keywords · situation/mood 라벨(기존 terms)` 부분일치로 거른다. 상태 줄은 `‘가습기’ — 생활 1종 · 핫딜 0종` 처럼 개수를 보여 준다.
- **딥링크(상품 코드)** — 블로그·유튜브에서 그 상품으로 바로 열기:
  - `#living-<slug>` 예) `#living-scrubber`, `#living-humidifier` → 생활 탭 · 그 용도 칩 · 그 카드만
  - `#hotdeal-<slug>` 예) `#hotdeal-margaret` → 핫딜 탭 · 그 상황 칩 · 그 카드만
  - `?item=living-<slug>`(생활) · `?living=<slug>` · `?hotdeal=<slug>` · `#item-<slug>` 도 같다. `#living` / `#hotdeal` 만 붙이면 그 탭만 연다.
  - 카드의 `이 상품 링크` 가 이 주소를 만들고, 딥링크로 들어가면 `상품 코드` 안내 줄과 `전체 상품 보기` 버튼이 뜬다. 없는 상품 코드면 그 탭 전체 목록을 보여 주고 `찾을 수 없다` 안내를 띄운다. 뒤로 가기로 해시가 사라지면 포커스도 풀린다.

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

## 상품별 직링크 페이지 (`p/*.html`, `scripts/build-product-pages.py`) — 2026-12-21 추가

- 블로그·유튜브 설명란에 상품 하나만 붙여 넣는 주소다. `https://onfit.kro.kr/p/{상품ID}` (파일은 `p/{상품ID}.html`, GitHub Pages가 확장자 없는 주소도 같은 파일로 연결한다).
- 코디·뷰티 상품 159개(`data/looks.json` items) + 생활·핫딜 상품 37개(`data/living.json` items) = 196개. 상품·가격·링크는 두 데이터 파일에서 읽기만 한다.
- 각 페이지는 상품 이미지·상품명·가격(확인된 값만)을 `og:*` 메타에 담아 카톡·X 미리보기를 띄우고, 사람이 열면 `../?p={상품ID}`로 이동한다. 사진이 없는 상품(검색 링크 등)은 그 상품이 든 세트의 모델 컷, 그것도 없으면 `assets/img/og/home.jpg`를 대신 쓴다.
- `assets/app.js`의 `?p={상품ID}` 처리: 코디·뷰티 상품이면 그 상품이 든 세트를 열고 그 상품 줄로 스크롤·강조(`.pick-row--focus`), 세트가 없는 단품은 그 상품만 담은 임시 세트 카드로 보여 준다. 생활·핫딜 상품은 기존 한 상품 보기(`?item=`)와 같은 화면으로 연다.
- 상품 줄(세트 카드 안)과 생활·핫딜 상품 카드 아래에 「이 상품 링크 복사」 버튼(`[data-copy-link]`)이 있다 — `https://onfit.kro.kr/p/{상품ID}`를 클립보드에 넣는다.
- `scripts/build-product-pages.py`는 `p/*.html`·`assets/img/og/p-*.jpg`(상품 사진 800px JPG)를 다시 만들고 `sitemap.xml`에 `/s/` 212개·`/p/` 196개 항목을 갱신한다(나머지 항목은 유지). 상품이 바뀌면 `python3 scripts/build-product-pages.py`를 다시 실행한다.

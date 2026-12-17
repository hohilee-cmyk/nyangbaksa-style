# 냥박사의 스타일 노트 (nyangbaksa-style)

패션 코디 · 뷰티(화장품·미용) 두 축으로 운영하는 정적 사이트입니다.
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
assets/img/                상품 사진(판매처 제공 실제 이미지) + 냥박사 캐릭터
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
      "concept": "한 줄 컨셉",
      "gender": "women",
      "seasons": ["winter"],
      "items": ["knit", "earrings", "backpack"],
      "post": "posts/knit-layering.html"
    },
    {
      "id": "beauty-hair",
      "type": "beauty",
      "name": "겨울 모발 마무리 2단계",
      "concept": "한 줄 컨셉",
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
| `gender` | `style` 세트만: `"women"` \| `"men"` \| `"unisex"` (필터: 전체/여성/남성/공용) |
| `seasons` | `"winter"` \| `"spring"` \| `"summer"` \| `"autumn"` 배열 (카드에 태그로 표시) |
| `beautyCategory` | `beauty` 세트만: `"lip"` \| `"base"` \| `"skin"` \| `"hair-body"` (필터: 전체/립/베이스/스킨케어·클렌징/헤어·바디) |
| `items` | `items[].id` 배열. 카드에 상품 사진·상품명·가격·`보러 가기`(새 창)가 나오고 합계가 자동 계산됩니다. |
| `post` | 그 세트와 이어지는 글 경로. 글 → 세트(`next-set` 버튼), 세트 → 글(`관련 글 읽기`) 양방향 링크입니다. |
| `url` | 쿠팡 상품은 쿠팡 파트너스 단축 링크(`https://link.coupang.com/a/...`, `lptag=AF9747118` 302 확인 완료). 그 밖의 판매처는 확인한 상품 상세 페이지의 일반 링크. |
| `seller` / `affiliate` / `network` | 판매처 이름과 제휴 여부. `affiliate: true` 면 카드에 판매처 옆 `제휴 링크`를 표시하고 `rel="sponsored noopener"`로 엽니다. `network`는 `coupang`(쿠팡 파트너스) 또는 `adpick`(애드픽). `false` 면 판매처 이름만 표시하고 `rel="noopener"`로 엽니다. 발급한 애드픽 링크는 `data/affiliate-links.json`에 기록합니다. |
| `swatch` / `colorName` | 상품 사진을 저장소에 두지 못한 경우 색 견본(HEX)과 확인한 색 이름. `image` 가 없으면 견본으로 표시하며 깨진 `<img>` 는 나오지 않습니다. |
| `note` | 미확인 항목·배송비 등 확인 범위 메모. 카드 하단 또는 글 상품 줄에 표시합니다. |
| `image` | 저장소 안의 파일만 사용(외부 핫링크 금지). 판매처 제공 실제 상품 이미지, 492×492 JPEG. 없으면 `swatch` 색 견본으로 대체. |
| `functionality` | 화장품의 기능성화장품 표시 확인 결과. 확인되지 않았으면 효능 문구를 쓰지 않습니다. |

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

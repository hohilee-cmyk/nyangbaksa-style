# 온핏 생활 37종 장단점 페이지 (`/living/`)

- 주소: `http://onfit.kro.kr/living/` (저장소 `living/index.html`)
- 화면 구성: 상단 4탭 GNB(코디·뷰티·생활·핫딜, 현재 탭 = 생활) → 용도 칩(6개 + 전체)·검색 → 상품 카드 37종
- 카드 내용: 상품 사진(없으면 용도 아이콘) · 용도 · 짧은 이름 · 상품명 · 가격(확인일) · **장점** · **주의할 점** · 이런 집에 맞아요(한 줄) · 출처
- 링크: 상품 이름·「상품 상세 보기」 → `../p/{상품ID}.html` (그 상품만 여는 딥링크, `../?p={상품ID}` 로 이동) / 「판매처에서 보기」 → `data/living.json` 의 `url` / 「이 상품 링크 복사」 → `http://onfit.kro.kr/p/{상품ID}`

## 데이터

| 파일 | 쓰는 곳 | 비고 |
|---|---|---|
| `data/living.json` | 상품명·가격·사진·링크·카테고리 | 기존 생활 탭과 같은 원본. 이 페이지는 값을 바꾸지 않고 읽기만 한다. |
| `data/living-pros-cons.json` | 장점(`pros`)·주의(`cons`)·어울리는 사람(`forWhom`)·출처(`source`) | **1차 초안(draft-1).** 김은정 님(@kimeunjeong560) 측 준비본이 오면 이 파일만 덮어쓰면 된다. |

### `data/living-pros-cons.json` 스키마

```json
{
  "site": "온핏",
  "updated": "2026-12-21",
  "status": "draft-1",
  "note": "1차 초안 안내",
  "items": [
    {
      "id": "living-scrubber",
      "name": "스카치브라이트 3M 버블버블 일회용 롤 수세미 28개입, 2개",
      "short": "3M 수세미",
      "category": "주방·설거지",
      "categoryId": "kitchen",
      "pros": ["…", "…"],
      "cons": ["…", "…"],
      "forWhom": "…",
      "source": "data/living.json — 판매가 확인 2026-12-16"
    }
  ]
}
```

- `items[].id` 는 `data/living.json` 의 상품 id 와 같아야 카드에 가격·사진·링크가 붙는다(매칭되는 living 상품이 없으면 이름과 장단점만 표시).
- 준비본의 필드 이름이 다르면 `living/living.js` 의 `buildCard()`·`matches()` 에서 읽는 키만 맞춰 주면 된다.
- 글은 `data/living.json` 의 상품명·가격·카테고리·확인일·`note`·`priceNote`·`angle`·`keywords` 안의 사실만 근거로 썼고, 스펙에 없는 효능·성능 주장은 넣지 않았다.

## 수정할 때

- 화면: `living/index.html` · `living/living.js` · `assets/style.css` 끝의 `/living/` 블록
- 링크 진입점: `index.html` 생활 탭의 「생활용품 37종 장단점 한눈에 보기 →」, `sitemap.xml` 의 `/living/`

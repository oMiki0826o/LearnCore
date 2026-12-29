---
{
  "id": "space-geometry",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "空間中的直線與平面",
  "category": "幾何與三角函數",
  "topicIds": [
    "space-geometry"
  ],
  "summary": "涵蓋三垂線定理、兩面角、平面方程式、空間直線參數式與比例式、點到平面距離、投影點與對稱點、以及歪斜線距離。",
  "questionCount": 10,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q11",
      "year": 111,
      "number": "11",
      "label": "111 學測・第 11 題"
    },
    {
      "id": "tw-gsat-math-a-111-q16",
      "year": 111,
      "number": "16",
      "label": "111 學測・第 16 題"
    },
    {
      "id": "tw-gsat-math-a-111-q17",
      "year": 111,
      "number": "17",
      "label": "111 學測・第 17 題"
    },
    {
      "id": "tw-gsat-math-a-112-q16",
      "year": 112,
      "number": "16",
      "label": "112 學測・第 16 題"
    },
    {
      "id": "tw-gsat-math-a-112-q17",
      "year": 112,
      "number": "17",
      "label": "112 學測・第 17 題"
    },
    {
      "id": "tw-gsat-math-a-113-q18",
      "year": 113,
      "number": "18",
      "label": "113 學測・第 18 題"
    },
    {
      "id": "tw-gsat-math-a-113-q20",
      "year": 113,
      "number": "20",
      "label": "113 學測・第 20 題"
    },
    {
      "id": "tw-gsat-math-a-114-q14",
      "year": 114,
      "number": "14",
      "label": "114 學測・第 14 題"
    },
    {
      "id": "tw-gsat-math-a-115-q19",
      "year": 115,
      "number": "19",
      "label": "115 學測・第 19 題"
    },
    {
      "id": "tw-gsat-math-a-115-q20",
      "year": 115,
      "number": "20",
      "label": "115 學測・第 20 題"
    }
  ]
}
---
# 空間中的直線與平面

涵蓋三垂線定理、兩面角、平面方程式、空間直線參數式與比例式、點到平面距離、投影點與對稱點、以及歪斜線距離。

## 核心定義與觀念架構

空間中平面由一點與法向量 $\vec{n}=(a,b,c)$ 唯一決定（$ax+by+cz=d$）；空間直線則由一點與方向向量 $\vec{v}=(l,m,n)$ 以參數式表示。兩空間直線除平行、相交、重合外，尚有不共面的「歪斜線」。

## 必考公式、規則與重點整理

- 點到平面距離：$d(P(x_0,y_0,z_0), E) = \frac{|ax_0+by_0+cz_0-d|}{\sqrt{a^2+b^2+c^2}}$。
- 投影點與對稱點：過 $P$ 沿法向量 $\vec{n}$ 作直線 $P + t\vec{n}$，代入平面求得 $t_0$ 即得投影點，對稱點為 $P + 2t_0\vec{n}$。
- 兩平面夾角：$\cos\theta = \frac{|\vec{n}_1\cdot\vec{n}_2|}{|\vec{n}_1||\vec{n}_2|}$（銳角）；直線與平面夾角 $\sin\phi = \frac{|\vec{v}\cdot\vec{n}|}{|\vec{v}||\vec{n}|}$。
- 歪斜線距離：取兩方向向量外積 $\vec{n} = \vec{v}_1\times\vec{v}_2$，再算連接兩線上各一點之向量 $\vec{P_1P_2}$ 在 $\vec{n}$ 上的投影長 $\frac{|\vec{P_1P_2}\cdot\vec{n}|}{|\vec{n}|}$。

## 學測常見題型與解題策略

1. 空間直線問題一律先寫成「參數式」，求交點、垂足（點到線距離）或線在平面上的投影都會極度清晰。
2. 幾何題若未給坐標且具明顯垂直結構，善用「三垂線定理」直接找直角與兩面角。
3. 球面與平面相交成圓，截面圓半徑 $r = \sqrt{R^2 - d^2}$，與平面圓的弦長公式完全類比。

## 易錯觀念與陷阱辨析

1. 把直線與平面的夾角公式錯用成 $\cos\phi$，其實方向向量與法向量夾角的「餘角」才是線面夾角，故應用 $\sin\phi$。
2. 判斷兩空間直線相交與否，必須讓兩條線各自用「不同參數 $t, s$」聯立求解，不可共用同一參數 $t$。

## 相關歷屆試題（111–115）

- 115 學測：第 19 題（`tw-gsat-math-a-115-q19`）、第 20 題（`tw-gsat-math-a-115-q20`）
- 114 學測：第 14 題（`tw-gsat-math-a-114-q14`）
- 113 學測：第 18 題（`tw-gsat-math-a-113-q18`）、第 20 題（`tw-gsat-math-a-113-q20`）
- 112 學測：第 16 題（`tw-gsat-math-a-112-q16`）、第 17 題（`tw-gsat-math-a-112-q17`）
- 111 學測：第 11 題（`tw-gsat-math-a-111-q11`）、第 16 題（`tw-gsat-math-a-111-q16`）、第 17 題（`tw-gsat-math-a-111-q17`）

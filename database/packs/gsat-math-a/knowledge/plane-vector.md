---
{
  "id": "plane-vector",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "平面向量",
  "category": "幾何與三角函數",
  "topicIds": [
    "plane-vector"
  ],
  "summary": "涵蓋向量加減與線性組合、分點公式與共線定理、內積定義與投影、柯西不等式向量形式以及二階行列式求面積。",
  "questionCount": 20,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q03",
      "year": 111,
      "number": "3",
      "label": "111 學測・第 3 題"
    },
    {
      "id": "tw-gsat-math-a-111-q08",
      "year": 111,
      "number": "8",
      "label": "111 學測・第 8 題"
    },
    {
      "id": "tw-gsat-math-a-111-q09",
      "year": 111,
      "number": "9",
      "label": "111 學測・第 9 題"
    },
    {
      "id": "tw-gsat-math-a-112-q06",
      "year": 112,
      "number": "6",
      "label": "112 學測・第 6 題"
    },
    {
      "id": "tw-gsat-math-a-112-q15",
      "year": 112,
      "number": "15",
      "label": "112 學測・第 15 題"
    },
    {
      "id": "tw-gsat-math-a-112-q18",
      "year": 112,
      "number": "18",
      "label": "112 學測・第 18 題"
    },
    {
      "id": "tw-gsat-math-a-112-q19",
      "year": 112,
      "number": "19",
      "label": "112 學測・第 19 題"
    },
    {
      "id": "tw-gsat-math-a-112-q20",
      "year": 112,
      "number": "20",
      "label": "112 學測・第 20 題"
    },
    {
      "id": "tw-gsat-math-a-113-q10",
      "year": 113,
      "number": "10",
      "label": "113 學測・第 10 題"
    },
    {
      "id": "tw-gsat-math-a-113-q12",
      "year": 113,
      "number": "12",
      "label": "113 學測・第 12 題"
    },
    {
      "id": "tw-gsat-math-a-113-q16",
      "year": 113,
      "number": "16",
      "label": "113 學測・第 16 題"
    },
    {
      "id": "tw-gsat-math-a-113-q18",
      "year": 113,
      "number": "18",
      "label": "113 學測・第 18 題"
    },
    {
      "id": "tw-gsat-math-a-113-q19",
      "year": 113,
      "number": "19",
      "label": "113 學測・第 19 題"
    },
    {
      "id": "tw-gsat-math-a-114-q06",
      "year": 114,
      "number": "6",
      "label": "114 學測・第 6 題"
    },
    {
      "id": "tw-gsat-math-a-114-q11",
      "year": 114,
      "number": "11",
      "label": "114 學測・第 11 題"
    },
    {
      "id": "tw-gsat-math-a-115-q05",
      "year": 115,
      "number": "5",
      "label": "115 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-a-115-q06",
      "year": 115,
      "number": "6",
      "label": "115 學測・第 6 題"
    },
    {
      "id": "tw-gsat-math-a-115-q10",
      "year": 115,
      "number": "10",
      "label": "115 學測・第 10 題"
    },
    {
      "id": "tw-gsat-math-a-115-q14",
      "year": 115,
      "number": "14",
      "label": "115 學測・第 14 題"
    },
    {
      "id": "tw-gsat-math-a-115-q15",
      "year": 115,
      "number": "15",
      "label": "115 學測・第 15 題"
    }
  ]
}
---
# 平面向量

涵蓋向量加減與線性組合、分點公式與共線定理、內積定義與投影、柯西不等式向量形式以及二階行列式求面積。

## 核心定義與觀念架構

平面向量同時兼具「大小」與「方向」，坐標化後 $\vec{u} = (u_1, u_2)$ 可將幾何問題（角度、垂直、平行、面積、重心與外心）直接轉化為代數運算。

## 必考公式、規則與重點整理

- 內積定義與坐標運算：$\vec{u}\cdot\vec{v} = |\vec{u}||\vec{v}|\cos\theta = u_1v_1 + u_2v_2$；垂直 $\iff \vec{u}\cdot\vec{v} = 0$。
- 正射影：$\vec{u}$ 在 $\vec{v}$ 上的正射影為 $\frac{\vec{u}\cdot\vec{v}}{|\vec{v}|^2}\vec{v}$，正射影長為 $\frac{|\vec{u}\cdot\vec{v}|}{|\vec{v}|}$。
- 分點與共線：若 $\vec{OP} = x\vec{OA} + y\vec{OB}$，則 $P, A, B$ 共線 $\iff x + y = 1$；若 $x, y \ge 0$ 且 $x+y=1$，則 $P$ 在線段 $\overline{AB}$ 上。
- 平行四邊形與三角形面積：由 $\vec{u}=(u_1, u_2), \vec{v}=(v_1, v_2)$ 所張平行四邊形面積為 $|\det(\vec{u}, \vec{v})| = |u_1v_2 - u_2v_1|$，三角形面積為其一半。

## 學測常見題型與解題策略

1. 遇到三角形內點、重心、內心或斜坐標系問題，優先用「線性組合＋共線係數和為 1」建立方程。
2. 求兩向量之和／差的長度（如 $|\vec{a} + 2\vec{b}|$），一律先「平方展開」轉為內積計算。
3. 題目若給規則圖形（矩形、正六邊形、直角三角形），直接建立直角坐標系往往最穩最快。

## 易錯觀念與陷阱辨析

1. 將向量內積誤當成具有結合律：$(\vec{a}\cdot\vec{b})\vec{c} \ne \vec{a}(\vec{b}\cdot\vec{c})$。
2. 計算正射影時分母寫成 $|\vec{v}|$ 而忘記平方（正射影向量分母是 $|\vec{v}|^2$，投影長才是 $|\vec{v}|$）。

## 相關歷屆試題（111–115）

- 115 學測：第 5 題（`tw-gsat-math-a-115-q05`）、第 6 題（`tw-gsat-math-a-115-q06`）、第 10 題（`tw-gsat-math-a-115-q10`）、第 14 題（`tw-gsat-math-a-115-q14`）、第 15 題（`tw-gsat-math-a-115-q15`）
- 114 學測：第 6 題（`tw-gsat-math-a-114-q06`）、第 11 題（`tw-gsat-math-a-114-q11`）
- 113 學測：第 10 題（`tw-gsat-math-a-113-q10`）、第 12 題（`tw-gsat-math-a-113-q12`）、第 16 題（`tw-gsat-math-a-113-q16`）、第 18 題（`tw-gsat-math-a-113-q18`）、第 19 題（`tw-gsat-math-a-113-q19`）
- 112 學測：第 6 題（`tw-gsat-math-a-112-q06`）、第 15 題（`tw-gsat-math-a-112-q15`）、第 18 題（`tw-gsat-math-a-112-q18`）、第 19 題（`tw-gsat-math-a-112-q19`）、第 20 題（`tw-gsat-math-a-112-q20`）
- 111 學測：第 3 題（`tw-gsat-math-a-111-q03`）、第 8 題（`tw-gsat-math-a-111-q08`）、第 9 題（`tw-gsat-math-a-111-q09`）

---
{
  "id": "space-vector",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "空間向量",
  "category": "幾何與三角函數",
  "topicIds": [
    "space-vector"
  ],
  "summary": "延伸平面向量至三維空間，重點包含空間距離、內積與夾角、外積（法向量與空間面積）、以及三階行列式求平行六面體體積。",
  "questionCount": 15,
  "relatedQuestions": [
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
      "id": "tw-gsat-math-a-112-q05",
      "year": 112,
      "number": "5",
      "label": "112 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-a-112-q06",
      "year": 112,
      "number": "6",
      "label": "112 學測・第 6 題"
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
      "id": "tw-gsat-math-a-113-q02",
      "year": 113,
      "number": "2",
      "label": "113 學測・第 2 題"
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
      "id": "tw-gsat-math-a-113-q20",
      "year": 113,
      "number": "20",
      "label": "113 學測・第 20 題"
    },
    {
      "id": "tw-gsat-math-a-114-q06",
      "year": 114,
      "number": "6",
      "label": "114 學測・第 6 題"
    },
    {
      "id": "tw-gsat-math-a-115-q05",
      "year": 115,
      "number": "5",
      "label": "115 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-a-115-q18",
      "year": 115,
      "number": "18",
      "label": "115 學測・第 18 題"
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
# 空間向量

延伸平面向量至三維空間，重點包含空間距離、內積與夾角、外積（法向量與空間面積）、以及三階行列式求平行六面體體積。

## 核心定義與觀念架構

空間向量 $\vec{u} = (u_1, u_2, u_3)$ 除具備內積運算外，三維空間獨有的「外積」$\vec{u} \times \vec{v}$ 會產生同時垂直於 $\vec{u}$ 與 $\vec{v}$ 的新向量，是求平面法向量與空間面積的關鍵工具。

## 必考公式、規則與重點整理

- 空間內積：$\vec{u}\cdot\vec{v} = u_1v_1 + u_2v_2 + u_3v_3 = |\vec{u}||\vec{v}|\cos\theta$。
- 外積坐標與幾何意義：$\vec{u}\times\vec{v} = (u_2v_3 - u_3v_2,\; u_3v_1 - u_1v_3,\; u_1v_2 - u_2v_1)$，其長度 $|\vec{u}\times\vec{v}| = |\vec{u}||\vec{v}|\sin\theta$ 即所張平行四邊形面積。
- 平行六面體與四面體體積：由 $\vec{u}, \vec{v}, \vec{w}$ 所張平行六面體體積 $V = |(\vec{u}\times\vec{v})\cdot\vec{w}| = |\det(\vec{u}, \vec{v}, \vec{w})|$；四面體體積為 $\frac{1}{6}V$。
- 空間柯西不等式：$(a_1^2+a_2^2+a_3^2)(b_1^2+b_2^2+b_3^2) \ge (a_1b_1+a_2b_2+a_3b_3)^2$。

## 學測常見題型與解題策略

1. 面對正立方體、正四面體、四角錐等立體圖形，優先挑選對稱中心或直角頂點建坐標系。
2. 求兩非平行向量的公垂向量或平面法向量，直接取外積並將公因數約簡至最簡整數比。
3. 三維線性極值問題（如已知 $x^2+y^2+z^2=r^2$ 求 $ax+by+cz$ 極值）優先套空間柯西不等式。

## 易錯觀念與陷阱辨析

1. 外積滿足反交換律 $\vec{u}\times\vec{v} = -(\vec{v}\times\vec{u})$，順序顛倒會變號。
2. 四面體體積係數是 $\frac{1}{6}$ 而非 $\frac{1}{3}$ 或 $\frac{1}{2}$。

## 相關歷屆試題（111–115）

- 115 學測：第 5 題（`tw-gsat-math-a-115-q05`）、第 18 題（`tw-gsat-math-a-115-q18`）、第 19 題（`tw-gsat-math-a-115-q19`）、第 20 題（`tw-gsat-math-a-115-q20`）
- 114 學測：第 6 題（`tw-gsat-math-a-114-q06`）
- 113 學測：第 2 題（`tw-gsat-math-a-113-q02`）、第 18 題（`tw-gsat-math-a-113-q18`）、第 19 題（`tw-gsat-math-a-113-q19`）、第 20 題（`tw-gsat-math-a-113-q20`）
- 112 學測：第 5 題（`tw-gsat-math-a-112-q05`）、第 6 題（`tw-gsat-math-a-112-q06`）、第 16 題（`tw-gsat-math-a-112-q16`）、第 17 題（`tw-gsat-math-a-112-q17`）
- 111 學測：第 16 題（`tw-gsat-math-a-111-q16`）、第 17 題（`tw-gsat-math-a-111-q17`）

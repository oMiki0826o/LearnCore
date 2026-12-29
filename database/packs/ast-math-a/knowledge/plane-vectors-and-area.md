---
{
  "id": "plane-vectors-and-area",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "平面向量和差軌跡、內積與行列式面積",
  "category": "解析幾何",
  "topicIds": [
    "geometry-3"
  ],
  "summary": "運用極化恆等式、圓參數式與二階行列式處理向量長度、夾角與平行四邊形面積極值。",
  "questionCount": 4,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-112-q01",
      "year": 112,
      "number": "1"
    },
    {
      "id": "tw-ast-math-a-112-q12",
      "year": 112,
      "number": "12"
    },
    {
      "id": "tw-ast-math-a-114-q11",
      "year": 114,
      "number": "11"
    },
    {
      "id": "tw-ast-math-a-115-q08",
      "year": 115,
      "number": "8"
    }
  ]
}
---
## 核心定義與觀念架構
平面向量的長度平方與內積滿足平行四邊形法則與極化恆等式；當向量終點受限於固定長度條件時，其幾何意義對應平面上的圓。

## 必考公式、規則與重點整理
- 極化恆等式：$|\vec{u} + \vec{v}|^2 - |\vec{u} - \vec{v}|^2 = 4(\vec{u} \cdot \vec{v})$。
- 面積公式：$|\vec{u}||\vec{v}|\sin\theta = |\det(\vec{u}, \vec{v})| = \dfrac{1}{2}|\det(\vec{u}+\vec{v}, \vec{u}-\vec{v})| \le \dfrac{1}{2}|\vec{u}+\vec{v}||\vec{u}-\vec{v}|$。
- 圓軌跡極值：若 $|\vec{v} - \vec{c}| = r$，則 $|\vec{v}|$ 介於 $\bigl||\vec{c}| - r\bigr|$ 與 $|\vec{c}| + r$ 之間。

## 學測常見題型與解題策略
已知 $\vec{u} - \vec{v}$ 與 $|\vec{u} + \vec{v}|$ 時，立刻代換消元看出圓心與半徑，並視需要引入圓的參數式 $(\cos\phi, \sin\phi)$ 將幾何問題轉為三角疊合。

## 易錯觀念與陷阱辨析
內積為負值並不代表兩向量不能平行（反向平行時 $\theta = 180^\circ$，內積為 $-|\vec{u}||\vec{v}| < 0$）；估計面積上界時不可直接把 $|\vec{u}|_{\max}$ 與 $|\vec{v}|_{\max}$ 相乘。

## 相關歷屆試題（111–115）
- 112 分科測驗・第 1 題（`tw-ast-math-a-112-q01`）
- 112 分科測驗・第 12 題（`tw-ast-math-a-112-q12`）
- 114 分科測驗・第 11 題（`tw-ast-math-a-114-q11`）
- 115 分科測驗・第 8 題（`tw-ast-math-a-115-q08`）

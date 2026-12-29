---
{
  "id": "circle-and-tangent",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "圓與直線距離及切線斜率",
  "category": "解析幾何",
  "topicIds": [
    "geometry-1"
  ],
  "summary": "利用圓心到直線距離與半徑的關係，處理圓上最短距離與外點切線斜率問題。",
  "questionCount": 7,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-111-q05",
      "year": 111,
      "number": "5"
    },
    {
      "id": "tw-ast-math-a-112-q12",
      "year": 112,
      "number": "12"
    },
    {
      "id": "tw-ast-math-a-112-q13",
      "year": 112,
      "number": "13"
    },
    {
      "id": "tw-ast-math-a-112-q14",
      "year": 112,
      "number": "14"
    },
    {
      "id": "tw-ast-math-a-113-q10",
      "year": 113,
      "number": "10"
    },
    {
      "id": "tw-ast-math-a-114-q03",
      "year": 114,
      "number": "3"
    },
    {
      "id": "tw-ast-math-a-115-q10",
      "year": 115,
      "number": "10"
    }
  ]
}
---
## 核心定義與觀念架構
坐標平面上圓與直線的相對位置由圓心到直線的距離 $d$ 與半徑 $r$ 決定：當 $d > r$ 時不相交，$d = r$ 時相切，$d < r$ 時相交於兩點。

## 必考公式、規則與重點整理
- 點 $(x_0, y_0)$ 到直線 $ax + by + c = 0$ 之距離：$d = \dfrac{|ax_0 + by_0 + c|}{\sqrt{a^2 + b^2}}$。
- 圓外直線到圓上點的最短距離：$d_{\min} = d(O', L) - r$；最長距離：$d_{\max} = d(O', L) + r$。
- 過原點作圓心在 $(k, 0)$、半徑 $r$ 之圓的切線，切線斜率滿足 $\dfrac{|mk|}{\sqrt{m^2 + 1}} = r$，或由直角三角形得 $\sin\alpha = \dfrac{r}{|k|}$。

## 學測常見題型與解題策略
當題目只給距離倍數關係而未給實際長度時，切線斜率僅取決於比值 $\dfrac{r}{|k|}$，可透過比例消去 $r$ 直接求解，無須假設額外數值。

## 易錯觀念與陷阱辨析
題目問「圓上的點到直線之最短距離」時務必減去半徑 $r$；求過圓外一點的切線通常有兩條，斜率多具對稱性（如 $\pm$），不可漏掉負斜率。

## 相關歷屆試題（111–115）
- 111 分科測驗・第 5 題（`tw-ast-math-a-111-q05`）
- 112 分科測驗・第 12 題（`tw-ast-math-a-112-q12`）
- 112 分科測驗・第 13 題（`tw-ast-math-a-112-q13`）
- 112 分科測驗・第 14 題（`tw-ast-math-a-112-q14`）
- 113 分科測驗・第 10 題（`tw-ast-math-a-113-q10`）
- 114 分科測驗・第 3 題（`tw-ast-math-a-114-q03`）
- 115 分科測驗・第 10 題（`tw-ast-math-a-115-q10`）

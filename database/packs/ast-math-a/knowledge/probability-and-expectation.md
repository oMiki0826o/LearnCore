---
{
  "id": "probability-and-expectation",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "古典機率、期望值與不等式綜合",
  "category": "機率與統計",
  "topicIds": [
    "probability-2"
  ],
  "summary": "結合機率歸一化條件與期望值線性代換，並串聯等差、等比與算幾不等式。",
  "questionCount": 7,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-111-q09",
      "year": 111,
      "number": "9"
    },
    {
      "id": "tw-ast-math-a-112-q07",
      "year": 112,
      "number": "7"
    },
    {
      "id": "tw-ast-math-a-113-q04",
      "year": 113,
      "number": "4"
    },
    {
      "id": "tw-ast-math-a-114-q12",
      "year": 114,
      "number": "12"
    },
    {
      "id": "tw-ast-math-a-114-q13",
      "year": 114,
      "number": "13"
    },
    {
      "id": "tw-ast-math-a-114-q14",
      "year": 114,
      "number": "14"
    },
    {
      "id": "tw-ast-math-a-115-q04",
      "year": 115,
      "number": "4"
    }
  ]
}
---
## 核心定義與觀念架構
離散隨機變數的機率分布滿足 $p_k \ge 0$ 與 $\sum p_k = 1$，期望值為各可能值以其機率加權之平均：$E(X) = \sum x_k p_k$。

## 必考公式、規則與重點整理
- 歸一化消元：三事件中常用 $p_2 = 1 - p_1 - p_3$ 將期望值改寫為僅含兩變數的線性式。
- 等比例縮放：$p_k = \dfrac{n_k}{N}$ 保持線性齊次關係（如等差與三角不等式），但涉及倒數結構時需配合算幾不等式判斷上下界。

## 學測常見題型與解題策略
遇到抽象符號 $n_k, p_k$ 的多選題，一方面用代數恆等式嚴謹證明，另一方面可用小正整數反例（如 $1, 2, 4$）快速排除錯誤選項。

## 易錯觀念與陷阱辨析
使用算幾不等式估算分母下界後，取倒數務必記得不等號要反轉（分母有最小值 $\implies$ 分數有最大值）。

## 相關歷屆試題（111–115）
- 111 分科測驗・第 9 題（`tw-ast-math-a-111-q09`）
- 112 分科測驗・第 7 題（`tw-ast-math-a-112-q07`）
- 113 分科測驗・第 4 題（`tw-ast-math-a-113-q04`）
- 114 分科測驗・第 12 題（`tw-ast-math-a-114-q12`）
- 114 分科測驗・第 13 題（`tw-ast-math-a-114-q13`）
- 114 分科測驗・第 14 題（`tw-ast-math-a-114-q14`）
- 115 分科測驗・第 4 題（`tw-ast-math-a-115-q04`）

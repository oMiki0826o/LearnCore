---
{
  "id": "ftc-and-extrema",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "微積分基本定理與閉區間最值",
  "category": "微積分",
  "topicIds": [
    "calculus-2",
    "calculus-3"
  ],
  "summary": "運用積分上限函數微分、上下限相等為零的性質，結合臨界點與端點求閉區間極值。",
  "questionCount": 15,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-111-q14",
      "year": 111,
      "number": "14"
    },
    {
      "id": "tw-ast-math-a-111-q15",
      "year": 111,
      "number": "15"
    },
    {
      "id": "tw-ast-math-a-111-q16",
      "year": 111,
      "number": "16"
    },
    {
      "id": "tw-ast-math-a-111-q17",
      "year": 111,
      "number": "17"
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
      "id": "tw-ast-math-a-113-q15",
      "year": 113,
      "number": "15"
    },
    {
      "id": "tw-ast-math-a-113-q16",
      "year": 113,
      "number": "16"
    },
    {
      "id": "tw-ast-math-a-113-q17",
      "year": 113,
      "number": "17"
    },
    {
      "id": "tw-ast-math-a-114-q15",
      "year": 114,
      "number": "15"
    },
    {
      "id": "tw-ast-math-a-114-q16",
      "year": 114,
      "number": "16"
    },
    {
      "id": "tw-ast-math-a-114-q17",
      "year": 114,
      "number": "17"
    },
    {
      "id": "tw-ast-math-a-115-q12",
      "year": 115,
      "number": "12"
    },
    {
      "id": "tw-ast-math-a-115-q13",
      "year": 115,
      "number": "13"
    },
    {
      "id": "tw-ast-math-a-115-q14",
      "year": 115,
      "number": "14"
    }
  ]
}
---
## 核心定義與觀念架構
微積分基本定理建立了微分與定積分的互逆關係：對積分上限變數求導即可還原被積函數，是分科測驗微積分題組的核心工具。

## 必考公式、規則與重點整理
- 定積分歸零性質：$\displaystyle\int_a^a f(t)\,dt = 0$。
- 微積分基本定理：若 $F(x) = \displaystyle\int_a^x f(t)\,dt$，則 $F'(x) = f(x)$ 且 $F(a) = 0$。
- 閉區間 $[\alpha, \beta]$ 最值法：比較所有臨界點（$F'(x) = 0$ 且落在區間內）與兩端點 $x = \alpha, \beta$ 的函數值，取最大與最小者。

## 學測常見題型與解題策略
看到形如 $[q(x)]^2 = x\displaystyle\int_a^x p(t)\,dt$ 的積分方程時，先代 $x = a$ 與前方因式零點求條件，消去外層因式後再兩邊微分即可解出未知多項式。

## 易錯觀念與陷阱辨析
計算定積分原函數時不可漏掉下限代入的常數項（特別當下限非 $0$，如 $a = 1$）；求閉區間最值時不可只檢驗極值點而遺漏區間端點。

## 相關歷屆試題（111–115）
- 111 分科測驗・第 14 題（`tw-ast-math-a-111-q14`）
- 111 分科測驗・第 15 題（`tw-ast-math-a-111-q15`）
- 111 分科測驗・第 16 題（`tw-ast-math-a-111-q16`）
- 111 分科測驗・第 17 題（`tw-ast-math-a-111-q17`）
- 112 分科測驗・第 13 題（`tw-ast-math-a-112-q13`）
- 112 分科測驗・第 14 題（`tw-ast-math-a-112-q14`）
- 113 分科測驗・第 15 題（`tw-ast-math-a-113-q15`）
- 113 分科測驗・第 16 題（`tw-ast-math-a-113-q16`）
- 113 分科測驗・第 17 題（`tw-ast-math-a-113-q17`）
- 114 分科測驗・第 15 題（`tw-ast-math-a-114-q15`）
- 114 分科測驗・第 16 題（`tw-ast-math-a-114-q16`）
- 114 分科測驗・第 17 題（`tw-ast-math-a-114-q17`）
- 115 分科測驗・第 12 題（`tw-ast-math-a-115-q12`）
- 115 分科測驗・第 13 題（`tw-ast-math-a-115-q13`）
- 115 分科測驗・第 14 題（`tw-ast-math-a-115-q14`）

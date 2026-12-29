---
{
  "id": "probability-expectation-binomial",
  "packId": "tw-ast-math-b",
  "subject": "math-yi",
  "title": "條件機率、期望值線性性與二項分布",
  "category": "機率與統計",
  "topicIds": [
    "stats-2",
    "stats-3"
  ],
  "summary": "整合樣本空間條件機率、全機率與期望值線性性質，以及獨立白努利試驗的二項分布計算。",
  "questionCount": 4,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-b-114-q03",
      "year": 114,
      "number": "3"
    },
    {
      "id": "tw-ast-math-b-114-q09",
      "year": 114,
      "number": "9"
    },
    {
      "id": "tw-ast-math-b-115-q03",
      "year": 115,
      "number": "3"
    },
    {
      "id": "tw-ast-math-b-115-q07",
      "year": 115,
      "number": "7"
    }
  ]
}
---
## 核心定義與觀念架構
條件機率縮小樣本空間至給定事件；期望值滿足線性性質 $E(aX + bY) = aE(X) + bE(Y)$（不需獨立）；$n$ 次獨立重複試驗中成功次數服從二項分布 $B(n, p)$。

## 必考公式、規則與重點整理
- 條件機率：$P(E \mid F) = \dfrac{P(E \cap F)}{P(F)}$；獨立事件滿足 $P(E \mid F) = P(E)$。
- 二項分布：$P(X = k) = C(n, k) p^k (1 - p)^{n - k}$。
- 不放回抽樣中，每次抽到特定元素的邊際機率皆相同，故樣本平均數的期望值恆等於母體平均數。

## 學測常見題型與解題策略
處理「至少 $k$ 次」機率優先用 $1$ 減去補集；處理「至少連續 $2$ 次」等小樣本序列題時，直接依成功總次數列出合法序列型態再乘以對應機率最穩妥。

## 易錯觀念與陷阱辨析
計算二項分布時最常忘記乘上組合係數 $C(n, k)$；條件機率則常誤以全樣本空間當分母而算成聯合機率。

## 相關歷屆試題（114–115）
- 114 分科測驗・第 3 題（`tw-ast-math-b-114-q03`）
- 114 分科測驗・第 9 題（`tw-ast-math-b-114-q09`）
- 115 分科測驗・第 3 題（`tw-ast-math-b-115-q03`）
- 115 分科測驗・第 7 題（`tw-ast-math-b-115-q07`）

---
{
  "id": "probability",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "機率、條件機率與期望值",
  "category": "機率與統計",
  "topicIds": [
    "probability"
  ],
  "summary": "包含古典機率、條件機率與貝氏定理、獨立事件判定、樹狀圖分析、重複試驗（二項分布）與數學期望值。",
  "questionCount": 10,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q05",
      "year": 111,
      "number": "5",
      "label": "111 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-a-111-q13",
      "year": 111,
      "number": "13",
      "label": "111 學測・第 13 題"
    },
    {
      "id": "tw-gsat-math-a-112-q06",
      "year": 112,
      "number": "6",
      "label": "112 學測・第 6 題"
    },
    {
      "id": "tw-gsat-math-a-112-q08",
      "year": 112,
      "number": "8",
      "label": "112 學測・第 8 題"
    },
    {
      "id": "tw-gsat-math-a-113-q11",
      "year": 113,
      "number": "11",
      "label": "113 學測・第 11 題"
    },
    {
      "id": "tw-gsat-math-a-113-q15",
      "year": 113,
      "number": "15",
      "label": "113 學測・第 15 題"
    },
    {
      "id": "tw-gsat-math-a-114-q01",
      "year": 114,
      "number": "1",
      "label": "114 學測・第 1 題"
    },
    {
      "id": "tw-gsat-math-a-114-q15",
      "year": 114,
      "number": "15",
      "label": "114 學測・第 15 題"
    },
    {
      "id": "tw-gsat-math-a-115-q01",
      "year": 115,
      "number": "1",
      "label": "115 學測・第 1 題"
    },
    {
      "id": "tw-gsat-math-a-115-q13",
      "year": 115,
      "number": "13",
      "label": "115 學測・第 13 題"
    }
  ]
}
---
# 機率、條件機率與期望值

包含古典機率、條件機率與貝氏定理、獨立事件判定、樹狀圖分析、重複試驗（二項分布）與數學期望值。

## 核心定義與觀念架構

古典機率要求樣本空間中每個基本事件出現機會均等；條件機率 $P(B|A)$ 是在已知事件 $A$ 發生下重新縮減樣本空間後事件 $B$ 發生的機率。期望值 $E(X)$ 則衡量隨機變數長期重複試驗下的平均結果。

## 必考公式、規則與重點整理

- 加法定理：$P(A \cup B) = P(A) + P(B) - P(A \cap B)$。
- 條件機率與乘法定理：$P(B|A) = \frac{P(A \cap B)}{P(A)}$，$P(A \cap B) = P(A)P(B|A)$。
- 貝氏定理：$P(A_i|B) = \frac{P(A_i)P(B|A_i)}{\sum_j P(A_j)P(B|A_j)}$。
- 獨立事件：$A, B$ 獨立 $\iff P(A \cap B) = P(A)P(B)$。
- 期望值與線性性質：$E(X) = \sum x_i p_i$，$E(aX + b) = aE(X) + b$；二項分布 $B(n, p)$ 之期望值為 $np$。

## 學測常見題型與解題策略

1. 遇到篩檢陽性／抽箱子／多階段決策問題，立刻畫「樹狀圖」或列「$2\times 2$ 列聯表」，分母為所有滿足已知條件的分支之和。
2. 計算多顆球、多張牌或多次抽獎的總期望值，善用「期望值可加性」$E(X_1 + X_2) = E(X_1) + E(X_2)$（即使不獨立也成立！）。

## 易錯觀念與陷阱辨析

1. 混淆「互斥（$P(A\cap B)=0$）」與「獨立（$P(A\cap B)=P(A)P(B)$）」，兩非空事件互斥時必定不獨立。
2. 誤用「每個樣本點不等機率」的空間去算古典機率（如兩顆相同骰子點數和不可把 $(1,2)$ 與 $(2,1)$ 視為同一樣本點）。

## 相關歷屆試題（111–115）

- 115 學測：第 1 題（`tw-gsat-math-a-115-q01`）、第 13 題（`tw-gsat-math-a-115-q13`）
- 114 學測：第 1 題（`tw-gsat-math-a-114-q01`）、第 15 題（`tw-gsat-math-a-114-q15`）
- 113 學測：第 11 題（`tw-gsat-math-a-113-q11`）、第 15 題（`tw-gsat-math-a-113-q15`）
- 112 學測：第 6 題（`tw-gsat-math-a-112-q06`）、第 8 題（`tw-gsat-math-a-112-q08`）
- 111 學測：第 5 題（`tw-gsat-math-a-111-q05`）、第 13 題（`tw-gsat-math-a-111-q13`）

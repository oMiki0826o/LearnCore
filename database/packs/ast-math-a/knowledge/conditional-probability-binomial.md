---
{
  "id": "conditional-probability-binomial",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "條件機率、貝氏定理與二項分布",
  "category": "機率與統計",
  "topicIds": [
    "probability-1",
    "probability-2"
  ],
  "summary": "結合獨立重複試驗的二項分布公式與貝氏定理，求解多階段條件機率。",
  "questionCount": 3,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-112-q07",
      "year": 112,
      "number": "7"
    },
    {
      "id": "tw-ast-math-a-115-q04",
      "year": 115,
      "number": "4"
    },
    {
      "id": "tw-ast-math-a-115-q11",
      "year": 115,
      "number": "11"
    }
  ]
}
---
## 核心定義與觀念架構
重複進行 $n$ 次獨立且成功機率皆為 $p$ 的伯努利試驗，成功次數 $X$ 服從二項分布 $B(n, p)$。在已知結果事件 $W$ 發生的條件下反推前因事件 $A_i$ 的機率，即為貝氏定理。

## 必考公式、規則與重點整理
- 二項分布：$P(X = k) = C^n_k p^k (1 - p)^{n - k}$。
- 條件機率與貝氏定理：$P(A_i \mid W) = \dfrac{P(A_i \cap W)}{\sum_j P(A_j \cap W)}$。

## 學測常見題型與解題策略
面對兩階段以上試驗的條件機率題，建議先列表列出所有符合條件的路徑，並在分子與分母中先約去共同的分母冪次（例如 $3^5 \cdot 2^5$），改用整數相加約分，可大幅降低計算錯誤。

## 易錯觀念與陷阱辨析
務必仔細閱讀點數條件是否包含端點（例如「大於 $4$ 點」僅含 $5, 6$，不含 $4$）；各階段組合數 $C^n_k$ 不可遺漏。

## 相關歷屆試題（111–115）
- 112 分科測驗・第 7 題（`tw-ast-math-a-112-q07`）
- 115 分科測驗・第 4 題（`tw-ast-math-a-115-q04`）
- 115 分科測驗・第 11 題（`tw-ast-math-a-115-q11`）

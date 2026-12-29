---
{
  "id": "infinite-geometric-series",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "無窮等比級數收斂與求和",
  "category": "數與代數",
  "topicIds": [
    "algebra-1"
  ],
  "summary": "利用收斂條件 |r|<1 與求和公式 a1/(1-r) 處理級數方程與隔項求和問題。",
  "questionCount": 4,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-111-q08",
      "year": 111,
      "number": "8"
    },
    {
      "id": "tw-ast-math-a-113-q08",
      "year": 113,
      "number": "8"
    },
    {
      "id": "tw-ast-math-a-114-q05",
      "year": 114,
      "number": "5"
    },
    {
      "id": "tw-ast-math-a-115-q02",
      "year": 115,
      "number": "2"
    }
  ]
}
---
## 核心定義與觀念架構
無窮等比數列 $\{a_n\}$ 滿足 $a_n = a_1 r^{n-1}$，其無窮級數 $\sum_{n=1}^{\infty} a_n$ 的部分和極限存在與否，完全取決於公比 $r$ 是否嚴格落於 $(-1, 1)$。

## 必考公式、規則與重點整理
- 收斂充要條件（$a_1 \neq 0$）：$-1 < r < 1$。
- 收斂級數和：$S = \dfrac{a_1}{1 - r}$。
- 隔項取子級數（如奇數項 $a_1 + a_3 + a_5 + \cdots$）：首項仍為 $a_1$，公比變為 $r^2$，和為 $\dfrac{a_1}{1 - r^2}$。

## 學測常見題型與解題策略
先確認題目是否宣告級數收斂以建立不等式 $-1 < r < 1$，再將級數和化為有理式解方程式，最後務必把超出 $(-1, 1)$ 或違反非零條件的增根剔除。

## 易錯觀念與陷阱辨析
解出二次或三次多項式根後，最常遺漏收斂檢驗而誤選大於 $1$ 的正根；另需留意題目是否限制 $r \neq 0$。

## 相關歷屆試題（111–115）
- 111 分科測驗・第 8 題（`tw-ast-math-a-111-q08`）
- 113 分科測驗・第 8 題（`tw-ast-math-a-113-q08`）
- 114 分科測驗・第 5 題（`tw-ast-math-a-114-q05`）
- 115 分科測驗・第 2 題（`tw-ast-math-a-115-q02`）

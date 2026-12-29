---
{
  "id": "sequences-and-decimals",
  "packId": "tw-ast-math-b",
  "subject": "math-yi",
  "title": "循環小數化分數與等差等比數列轉換",
  "category": "數與代數",
  "topicIds": [
    "algebra-1"
  ],
  "summary": "掌握純循環小數的分數轉換，以及等差數列透過指數對應成等比數列的結構性質。",
  "questionCount": 2,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-b-114-q01",
      "year": 114,
      "number": "1"
    },
    {
      "id": "tw-ast-math-b-115-q08",
      "year": 115,
      "number": "8"
    }
  ]
}
---
## 核心定義與觀念架構
循環小數本質上為收斂的無窮等比級數，化為有理分數後可精確進行四則運算；等差數列 $\{a_n\}$ 經指數函數 $b_n = 10^{a_n}$ 映射後，公差轉化為公比 $10^d$，成為等比數列。

## 必考公式、規則與重點整理
- 純循環小數：$0.\overline{a} = \dfrac{a}{9}$、$0.\overline{ab} = \dfrac{ab}{99}$。
- 等差中項與等比中項：若 $a_3, a_4, a_5$ 成等差，則 $a_4 = \dfrac{a_3 + a_5}{2}$ 且 $10^{a_4} = \sqrt{10^{a_3} \cdot 10^{a_5}}$。

## 學測常見題型與解題策略
遇到循環小數運算一律先化為分數再乘除；遇到 $10^{a_n}$ 結合等差數列的題型，直接取常用對數將條件轉回等差數列公差關係最直覺。

## 易錯觀念與陷阱辨析
切忌將有限小數近似直接乘除（會漏掉循環節進位）；計算 $\log\dfrac{A+B}{2}$ 與 $\dfrac{\log A + \log B}{2}$ 時不可混為一談。

## 相關歷屆試題（114–115）
- 114 分科測驗・第 1 題（`tw-ast-math-b-114-q01`）
- 115 分科測驗・第 8 題（`tw-ast-math-b-115-q08`）

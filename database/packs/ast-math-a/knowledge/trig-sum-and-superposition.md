---
{
  "id": "trig-sum-and-superposition",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "三角函數和差角與正餘弦疊合",
  "category": "函數與三角",
  "topicIds": [
    "trig-1"
  ],
  "summary": "透過和差角展開統一角度，再以正餘弦疊合求出振幅與極值。",
  "questionCount": 6,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-111-q07",
      "year": 111,
      "number": "7"
    },
    {
      "id": "tw-ast-math-a-111-q11",
      "year": 111,
      "number": "11"
    },
    {
      "id": "tw-ast-math-a-112-q09",
      "year": 112,
      "number": "9"
    },
    {
      "id": "tw-ast-math-a-113-q01",
      "year": 113,
      "number": "1"
    },
    {
      "id": "tw-ast-math-a-114-q01",
      "year": 114,
      "number": "1"
    },
    {
      "id": "tw-ast-math-a-115-q03",
      "year": 115,
      "number": "3"
    }
  ]
}
---
## 核心定義與觀念架構
同頻率的正弦與餘弦線性組合可合成為單一正弦函數，從而直接讀出週期、振幅（最大與最小值）以及極值發生的角度。

## 必考公式、規則與重點整理
- 正弦和差角：$\sin(\alpha \pm \beta) = \sin\alpha\cos\beta \pm \cos\alpha\sin\beta$。
- 疊合公式：$a\sin x + b\cos x = \sqrt{a^2 + b^2}\sin(x + \phi)$，其中 $\cos\phi = \dfrac{a}{\sqrt{a^2+b^2}}$、$\sin\phi = \dfrac{b}{\sqrt{a^2+b^2}}$。
- 對所有實數 $x$，最大值為 $\sqrt{a^2 + b^2}$，最小值為 $-\sqrt{a^2 + b^2}$。

## 學測常見題型與解題策略
當式子出現 $\sin(x + c)$ 與 $\sin x, \cos x$ 混雜時，先將相位偏移項用和差角公式展開並合併同類項，再進行疊合。

## 易錯觀念與陷阱辨析
不可將各項分別取最大值再相加，因為各三角函數未必在同一個 $x$ 值同時達到最大值；若題目有限制 $x$ 的範圍，還需檢查相位角是否掃過 $\dfrac{\pi}{2}$。

## 相關歷屆試題（111–115）
- 111 分科測驗・第 7 題（`tw-ast-math-a-111-q07`）
- 111 分科測驗・第 11 題（`tw-ast-math-a-111-q11`）
- 112 分科測驗・第 9 題（`tw-ast-math-a-112-q09`）
- 113 分科測驗・第 1 題（`tw-ast-math-a-113-q01`）
- 114 分科測驗・第 1 題（`tw-ast-math-a-114-q01`）
- 115 分科測驗・第 3 題（`tw-ast-math-a-115-q03`）

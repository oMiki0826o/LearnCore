---
{
  "id": "sequence",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "數列與級數",
  "category": "數與代數",
  "topicIds": [
    "sequence"
  ],
  "summary": "整理等差與等比數列級數、遞迴關係式、數學歸納法、以及常用求和公式（$\\sum$ 運算與裂項相消）。",
  "questionCount": 10,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q04",
      "year": 111,
      "number": "4",
      "label": "111 學測・第 4 題"
    },
    {
      "id": "tw-gsat-math-a-112-q07",
      "year": 112,
      "number": "7",
      "label": "112 學測・第 7 題"
    },
    {
      "id": "tw-gsat-math-a-112-q08",
      "year": 112,
      "number": "8",
      "label": "112 學測・第 8 題"
    },
    {
      "id": "tw-gsat-math-a-112-q09",
      "year": 112,
      "number": "9",
      "label": "112 學測・第 9 題"
    },
    {
      "id": "tw-gsat-math-a-113-q03",
      "year": 113,
      "number": "3",
      "label": "113 學測・第 3 題"
    },
    {
      "id": "tw-gsat-math-a-113-q08",
      "year": 113,
      "number": "8",
      "label": "113 學測・第 8 題"
    },
    {
      "id": "tw-gsat-math-a-114-q07",
      "year": 114,
      "number": "7",
      "label": "114 學測・第 7 題"
    },
    {
      "id": "tw-gsat-math-a-115-q03",
      "year": 115,
      "number": "3",
      "label": "115 學測・第 3 題"
    },
    {
      "id": "tw-gsat-math-a-115-q08",
      "year": 115,
      "number": "8",
      "label": "115 學測・第 8 題"
    },
    {
      "id": "tw-gsat-math-a-115-q15",
      "year": 115,
      "number": "15",
      "label": "115 學測・第 15 題"
    }
  ]
}
---
# 數列與級數

整理等差與等比數列級數、遞迴關係式、數學歸納法、以及常用求和公式（$\sum$ 運算與裂項相消）。

## 核心定義與觀念架構

數列為定義在正整數上的函數，級數則是數列各項之和 $S_n = \sum_{k=1}^n a_k$。遞迴關係透過初始項 $a_1$ 與前後項規則（如 $a_{n+1} = p a_n + q$）定義整個數列。

## 必考公式、規則與重點整理

- 等差數列：$a_n = a_1 + (n-1)d$，$S_n = \frac{n(a_1 + a_n)}{2} = \frac{n[2a_1 + (n-1)d]}{2}$。
- 等比數列：$a_n = a_1 r^{n-1}$；當 $r \ne 1$ 時 $S_n = \frac{a_1(1 - r^n)}{1 - r}$。
- 常見求和：$\sum_{k=1}^n k = \frac{n(n+1)}{2}$，$\sum_{k=1}^n k^2 = \frac{n(n+1)(2n+1)}{6}$，$\sum_{k=1}^n k^3 = \left[\frac{n(n+1)}{2}\right]^2$。
- 前 $n$ 項和還原通項：$a_1 = S_1$，$a_n = S_n - S_{n-1}$（$n \ge 2$）。

## 學測常見題型與解題策略

1. 遇到複雜遞迴式先手算前 4～5 項觀察週期性、差階規律或平移成等比數列（設 $a_{n+1} - c = p(a_n - c)$）。
2. 分式求和優先嘗試部分分式拆解（裂項相消：$\frac{1}{k(k+1)} = \frac{1}{k} - \frac{1}{k+1}$）。
3. 等差數列求 $S_n$ 極值時，找最後一個正項（或負項），亦可用二次函數頂點檢驗。

## 易錯觀念與陷阱辨析

1. 由 $S_n$ 求 $a_n$ 時忘記分開檢查 $n = 1$ 是否符合 $S_n - S_{n-1}$ 公式。
2. 等比級數求和未先確認公比 $r$ 是否可能等於 $1$。

## 相關歷屆試題（111–115）

- 115 學測：第 3 題（`tw-gsat-math-a-115-q03`）、第 8 題（`tw-gsat-math-a-115-q08`）、第 15 題（`tw-gsat-math-a-115-q15`）
- 114 學測：第 7 題（`tw-gsat-math-a-114-q07`）
- 113 學測：第 3 題（`tw-gsat-math-a-113-q03`）、第 8 題（`tw-gsat-math-a-113-q08`）
- 112 學測：第 7 題（`tw-gsat-math-a-112-q07`）、第 8 題（`tw-gsat-math-a-112-q08`）、第 9 題（`tw-gsat-math-a-112-q09`）
- 111 學測：第 4 題（`tw-gsat-math-a-111-q04`）

---
{
  "id": "statistics",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "數據分析",
  "category": "機率與統計",
  "topicIds": [
    "statistics"
  ],
  "summary": "涵蓋一維數據集中與離散趨勢（平均數、中位數、標準差、百分位數）、數據線性平移伸縮、標準化（Z 分數）、以及二維散佈圖、相關係數與最小平方法迴歸直線。",
  "questionCount": 7,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q03",
      "year": 111,
      "number": "3",
      "label": "111 學測・第 3 題"
    },
    {
      "id": "tw-gsat-math-a-112-q03",
      "year": 112,
      "number": "3",
      "label": "112 學測・第 3 題"
    },
    {
      "id": "tw-gsat-math-a-113-q05",
      "year": 113,
      "number": "5",
      "label": "113 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-a-113-q09",
      "year": 113,
      "number": "9",
      "label": "113 學測・第 9 題"
    },
    {
      "id": "tw-gsat-math-a-113-q13",
      "year": 113,
      "number": "13",
      "label": "113 學測・第 13 題"
    },
    {
      "id": "tw-gsat-math-a-114-q12",
      "year": 114,
      "number": "12",
      "label": "114 學測・第 12 題"
    },
    {
      "id": "tw-gsat-math-a-115-q09",
      "year": 115,
      "number": "9",
      "label": "115 學測・第 9 題"
    }
  ]
}
---
# 數據分析

涵蓋一維數據集中與離散趨勢（平均數、中位數、標準差、百分位數）、數據線性平移伸縮、標準化（Z 分數）、以及二維散佈圖、相關係數與最小平方法迴歸直線。

## 核心定義與觀念架構

一維數據分析以算術平均數 $\mu$ 與標準差 $\sigma$ 描述中心與離散程度；二維數據分析則以相關係數 $r$ 衡量兩變數的「線性相關」強弱與方向，並以迴歸直線進行趨勢預測。

## 必考公式、規則與重點整理

- 平均數與標準差：$\mu_X = \frac{1}{n}\sum x_i$，$\sigma_X = \sqrt{\frac{1}{n}\sum (x_i - \mu_X)^2} = \sqrt{\frac{1}{n}\sum x_i^2 - \mu_X^2}$。
- 線性變換：若 $y_i = ax_i + b$，則 $\mu_Y = a\mu_X + b$，$\sigma_Y = |a|\sigma_X$。
- 標準化：$z_i = \frac{x_i - \mu_X}{\sigma_X}$，標準化後平均數為 $0$、標準差為 $1$。
- 相關係數：$r = \frac{\sum (x_i - \mu_X)(y_i - \mu_Y)}{n \sigma_X \sigma_Y} = \frac{1}{n}\sum z_{x_i} z_{y_i}$，恆有 $-1 \le r \le 1$；對 $X, Y$ 做正向線性變換時 $r$ 不變，若一正一負則 $r$ 變號。
- 最適（迴歸）直線：必通過 $(\mu_X, \mu_Y)$，方程式為 $y - \mu_Y = r\frac{\sigma_Y}{\sigma_X}(x - \mu_X)$。

## 學測常見題型與解題策略

1. 判斷標準差大小不必硬算，先看資料與平均數的偏離程度（越集中越小、兩端極端值越多越大）。
2. 迴歸直線斜率 $m = r\frac{\sigma_Y}{\sigma_X}$，注意若把 $X, Y$ 角色互換，兩條迴歸直線不相同，但皆過 $(\mu_X, \mu_Y)$ 且斜率乘積為 $r^2$。

## 易錯觀念與陷阱辨析

1. 相關係數 $r = 0$ 只代表「無線性相關」，不代表兩變數無關（例如完美的拋物線分布 $r$ 也可為 $0$）。
2. 誤把相關係數 $r$ 當成迴歸直線斜率 $m$，忘記乘上 $\frac{\sigma_Y}{\sigma_X}$。

## 相關歷屆試題（111–115）

- 115 學測：第 9 題（`tw-gsat-math-a-115-q09`）
- 114 學測：第 12 題（`tw-gsat-math-a-114-q12`）
- 113 學測：第 5 題（`tw-gsat-math-a-113-q05`）、第 9 題（`tw-gsat-math-a-113-q09`）、第 13 題（`tw-gsat-math-a-113-q13`）
- 112 學測：第 3 題（`tw-gsat-math-a-112-q03`）
- 111 學測：第 3 題（`tw-gsat-math-a-111-q03`）

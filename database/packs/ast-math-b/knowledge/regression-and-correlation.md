---
{
  "id": "regression-and-correlation",
  "packId": "tw-ast-math-b",
  "subject": "math-yi",
  "title": "雙變量散布圖、相關係數與迴歸直線",
  "category": "機率與統計",
  "topicIds": [
    "stats-4"
  ],
  "summary": "掌握迴歸直線必過平均數點、斜率與相關係數及標準差之關係，以及兩軸互換後的斜率變化。",
  "questionCount": 2,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-b-114-q05",
      "year": 114,
      "number": "5"
    },
    {
      "id": "tw-ast-math-b-115-q09",
      "year": 115,
      "number": "9"
    }
  ]
}
---
## 核心定義與觀念架構
$y$ 對 $x$ 的最適直線（迴歸直線）是使殘差平方和最小的直線，必然通過數據中心 $(\mu_x, \mu_y)$，其斜率同時取決於相關係數 $r$ 與兩變數標準差的比值。

## 必考公式、規則與重點整理
- 迴歸直線方程式：$y - \mu_y = m(x - \mu_x)$，其中斜率 $m = r \dfrac{\sigma_y}{\sigma_x} = \dfrac{S_{xy}}{S_{xx}}$。
- 互換坐標軸後，$x$ 對 $y$ 的迴歸直線斜率為 $m' = r \dfrac{\sigma_x}{\sigma_y} = \dfrac{r^2}{m}$。
- 排序不等式：將 $x_i, y_i$ 各自遞增重新配對會使 $S_{xy}$ 最大化，從而使斜率 $m$ 變大。

## 學測常見題型與解題策略
題目給定 $(\mu_x, \mu_y)$ 與直線上另一點時，先求兩點斜率 $m$，再由 $m = r \dfrac{\sigma_y}{\sigma_x}$ 反推 $\dfrac{\sigma_y}{\sigma_x}$ 比較標準差大小與互換軸斜率。

## 易錯觀念與陷阱辨析
切勿把相關係數 $r$ 直接當成迴歸直線斜率 $m$，也切勿以為互換 $x, y$ 軸後新斜率是原斜率的倒數 $\dfrac{1}{m}$（僅當 $|r| = 1$ 時才成立）。

## 相關歷屆試題（114–115）
- 114 分科測驗・第 5 題（`tw-ast-math-b-114-q05`）
- 115 分科測驗・第 9 題（`tw-ast-math-b-115-q09`）

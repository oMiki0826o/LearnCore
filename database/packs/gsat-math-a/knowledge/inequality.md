---
{
  "id": "inequality",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "不等式與可行區域",
  "category": "數與代數",
  "topicIds": [
    "inequality"
  ],
  "summary": "包含二元一次聯立不等式圖解、可行解區域與目標函數極值（線性規劃）、以及柯西不等式與算幾不等式應用。",
  "questionCount": 12,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q07",
      "year": 111,
      "number": "7",
      "label": "111 學測・第 7 題"
    },
    {
      "id": "tw-gsat-math-a-111-q17",
      "year": 111,
      "number": "17",
      "label": "111 學測・第 17 題"
    },
    {
      "id": "tw-gsat-math-a-112-q10",
      "year": 112,
      "number": "10",
      "label": "112 學測・第 10 題"
    },
    {
      "id": "tw-gsat-math-a-113-q17",
      "year": 113,
      "number": "17",
      "label": "113 學測・第 17 題"
    },
    {
      "id": "tw-gsat-math-a-113-q19",
      "year": 113,
      "number": "19",
      "label": "113 學測・第 19 題"
    },
    {
      "id": "tw-gsat-math-a-113-q20",
      "year": 113,
      "number": "20",
      "label": "113 學測・第 20 題"
    },
    {
      "id": "tw-gsat-math-a-114-q04",
      "year": 114,
      "number": "4",
      "label": "114 學測・第 4 題"
    },
    {
      "id": "tw-gsat-math-a-114-q05",
      "year": 114,
      "number": "5",
      "label": "114 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-a-114-q08",
      "year": 114,
      "number": "8",
      "label": "114 學測・第 8 題"
    },
    {
      "id": "tw-gsat-math-a-114-q09",
      "year": 114,
      "number": "9",
      "label": "114 學測・第 9 題"
    },
    {
      "id": "tw-gsat-math-a-115-q07",
      "year": 115,
      "number": "7",
      "label": "115 學測・第 7 題"
    },
    {
      "id": "tw-gsat-math-a-115-q20",
      "year": 115,
      "number": "20",
      "label": "115 學測・第 20 題"
    }
  ]
}
---
# 不等式與可行區域

包含二元一次聯立不等式圖解、可行解區域與目標函數極值（線性規劃）、以及柯西不等式與算幾不等式應用。

## 核心定義與觀念架構

二元一次不等式 $ax + by + c \ge 0$ 將坐標平面劃分為半平面；多個不等式的交集形成凸多邊形「可行區域」。線性目標函數 $f(x, y) = px + qy$ 在封閉有界凸多邊形上的最大值與最小值必出現在頂點處。

## 必考公式、規則與重點整理

- 同側與異側判別：兩點 $P(x_1, y_1), Q(x_2, y_2)$ 在直線 $L: ax+by+c=0$ 同側 $\iff (ax_1+by_1+c)(ax_2+by_2+c) > 0$。
- 線性規劃頂點法：將可行區域各頂點代入目標函數 $px + qy$ 比較大小；若要求整數解，則在極值頂點附近尋找格子點。
- 柯西不等式：$(a_1^2 + a_2^2)(b_1^2 + b_2^2) \ge (a_1b_1 + a_2b_2)^2$，等號成立於 $\frac{a_1}{b_1} = \frac{a_2}{b_2}$。

## 學測常見題型與解題策略

1. 畫可行區域時先確認每條界線斜率與截距，再用原點 $(0, 0)$ 代入快速判別保留哪一側。
2. 比較目標直線斜率與邊界直線斜率，能迅速判斷極值落在哪個頂點，並檢查目標線是否與某條邊平行（導致整條邊皆為極值）。

## 易錯觀念與陷阱辨析

1. 忽略應用題中隱含的非負條件（$x \ge 0, y \ge 0$）或整數限制（人數、件數）。
2. 目標函數係數含負號時弄錯平移增大方向。

## 相關歷屆試題（111–115）

- 115 學測：第 7 題（`tw-gsat-math-a-115-q07`）、第 20 題（`tw-gsat-math-a-115-q20`）
- 114 學測：第 4 題（`tw-gsat-math-a-114-q04`）、第 5 題（`tw-gsat-math-a-114-q05`）、第 8 題（`tw-gsat-math-a-114-q08`）、第 9 題（`tw-gsat-math-a-114-q09`）
- 113 學測：第 17 題（`tw-gsat-math-a-113-q17`）、第 19 題（`tw-gsat-math-a-113-q19`）、第 20 題（`tw-gsat-math-a-113-q20`）
- 112 學測：第 10 題（`tw-gsat-math-a-112-q10`）
- 111 學測：第 7 題（`tw-gsat-math-a-111-q07`）、第 17 題（`tw-gsat-math-a-111-q17`）

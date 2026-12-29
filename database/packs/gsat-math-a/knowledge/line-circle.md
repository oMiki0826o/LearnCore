---
{
  "id": "line-circle",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "直線與圓",
  "category": "幾何與三角函數",
  "topicIds": [
    "line-circle"
  ],
  "summary": "涵蓋直線斜率與各式方程、點到直線距離、圓的標準式與一般式、直線與圓相交／相切判定及切線方程式。",
  "questionCount": 21,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q06",
      "year": 111,
      "number": "6",
      "label": "111 學測・第 6 題"
    },
    {
      "id": "tw-gsat-math-a-111-q10",
      "year": 111,
      "number": "10",
      "label": "111 學測・第 10 題"
    },
    {
      "id": "tw-gsat-math-a-111-q15",
      "year": 111,
      "number": "15",
      "label": "111 學測・第 15 題"
    },
    {
      "id": "tw-gsat-math-a-111-q18",
      "year": 111,
      "number": "18",
      "label": "111 學測・第 18 題"
    },
    {
      "id": "tw-gsat-math-a-111-q19",
      "year": 111,
      "number": "19",
      "label": "111 學測・第 19 題"
    },
    {
      "id": "tw-gsat-math-a-111-q20",
      "year": 111,
      "number": "20",
      "label": "111 學測・第 20 題"
    },
    {
      "id": "tw-gsat-math-a-112-q02",
      "year": 112,
      "number": "2",
      "label": "112 學測・第 2 題"
    },
    {
      "id": "tw-gsat-math-a-112-q10",
      "year": 112,
      "number": "10",
      "label": "112 學測・第 10 題"
    },
    {
      "id": "tw-gsat-math-a-112-q20",
      "year": 112,
      "number": "20",
      "label": "112 學測・第 20 題"
    },
    {
      "id": "tw-gsat-math-a-113-q09",
      "year": 113,
      "number": "9",
      "label": "113 學測・第 9 題"
    },
    {
      "id": "tw-gsat-math-a-113-q17",
      "year": 113,
      "number": "17",
      "label": "113 學測・第 17 題"
    },
    {
      "id": "tw-gsat-math-a-114-q02",
      "year": 114,
      "number": "2",
      "label": "114 學測・第 2 題"
    },
    {
      "id": "tw-gsat-math-a-114-q08",
      "year": 114,
      "number": "8",
      "label": "114 學測・第 8 題"
    },
    {
      "id": "tw-gsat-math-a-114-q16",
      "year": 114,
      "number": "16",
      "label": "114 學測・第 16 題"
    },
    {
      "id": "tw-gsat-math-a-114-q17",
      "year": 114,
      "number": "17",
      "label": "114 學測・第 17 題"
    },
    {
      "id": "tw-gsat-math-a-114-q20",
      "year": 114,
      "number": "20",
      "label": "114 學測・第 20 題"
    },
    {
      "id": "tw-gsat-math-a-115-q06",
      "year": 115,
      "number": "6",
      "label": "115 學測・第 6 題"
    },
    {
      "id": "tw-gsat-math-a-115-q07",
      "year": 115,
      "number": "7",
      "label": "115 學測・第 7 題"
    },
    {
      "id": "tw-gsat-math-a-115-q09",
      "year": 115,
      "number": "9",
      "label": "115 學測・第 9 題"
    },
    {
      "id": "tw-gsat-math-a-115-q11",
      "year": 115,
      "number": "11",
      "label": "115 學測・第 11 題"
    },
    {
      "id": "tw-gsat-math-a-115-q16",
      "year": 115,
      "number": "16",
      "label": "115 學測・第 16 題"
    }
  ]
}
---
# 直線與圓

涵蓋直線斜率與各式方程、點到直線距離、圓的標準式與一般式、直線與圓相交／相切判定及切線方程式。

## 核心定義與觀念架構

坐標幾何以代數方程刻畫直線與圓的位置關係。圓心 $(h, k)$、半徑 $r$ 的圓為 $(x-h)^2 + (y-k)^2 = r^2$；直線與圓的相離、相切、相割完全由圓心到直線距離 $d$ 與半徑 $r$ 的大小決定。

## 必考公式、規則與重點整理

- 斜率與垂直平行：$m_1 = m_2$（平行）；$m_1 m_2 = -1$（垂直）。
- 點到直線距離：$d(P(x_0, y_0), ax+by+c=0) = \frac{|ax_0 + by_0 + c|}{\sqrt{a^2 + b^2}}$。
- 兩平行線距離：$d = \frac{|c_1 - c_2|}{\sqrt{a^2 + b^2}}$。
- 圓的切線與弦長：圓心到直線距離 $d = r$ 時相切；$d < r$ 時弦長 $L = 2\sqrt{r^2 - d^2}$；過圓上一點 $(x_0, y_0)$ 的切線為 $(x_0-h)(x-h)+(y_0-k)(y-k)=r^2$。

## 學測常見題型與解題策略

1. 遇到圓與直線相交求弦長或切線，永遠優先使用「幾何法（圓心到直線距離 $d$ 與畢氏定理）」，通常比聯立算判別式快得多。
2. 求過圓外一點的切線若只算出一條斜率，立刻檢查另一條是否為「鉛直線 $x = x_0$」。
3. 涉及距離極值（圓上動點到定直線／定點的最遠與最近距離）直接用圓心距離 $\pm r$。

## 易錯觀念與陷阱辨析

1. 圓的一般式 $x^2 + y^2 + dx + ey + f = 0$ 忘記檢查 $d^2 + e^2 - 4f > 0$ 才構成實圓。
2. 設點斜式求圓外切線時漏掉斜率不存在的鉛直切線。

## 相關歷屆試題（111–115）

- 115 學測：第 6 題（`tw-gsat-math-a-115-q06`）、第 7 題（`tw-gsat-math-a-115-q07`）、第 9 題（`tw-gsat-math-a-115-q09`）、第 11 題（`tw-gsat-math-a-115-q11`）、第 16 題（`tw-gsat-math-a-115-q16`）
- 114 學測：第 2 題（`tw-gsat-math-a-114-q02`）、第 8 題（`tw-gsat-math-a-114-q08`）、第 16 題（`tw-gsat-math-a-114-q16`）、第 17 題（`tw-gsat-math-a-114-q17`）、第 20 題（`tw-gsat-math-a-114-q20`）
- 113 學測：第 9 題（`tw-gsat-math-a-113-q09`）、第 17 題（`tw-gsat-math-a-113-q17`）
- 112 學測：第 2 題（`tw-gsat-math-a-112-q02`）、第 10 題（`tw-gsat-math-a-112-q10`）、第 20 題（`tw-gsat-math-a-112-q20`）
- 111 學測：第 6 題（`tw-gsat-math-a-111-q06`）、第 10 題（`tw-gsat-math-a-111-q10`）、第 15 題（`tw-gsat-math-a-111-q15`）、第 18 題（`tw-gsat-math-a-111-q18`）、第 19 題（`tw-gsat-math-a-111-q19`）、第 20 題（`tw-gsat-math-a-111-q20`）

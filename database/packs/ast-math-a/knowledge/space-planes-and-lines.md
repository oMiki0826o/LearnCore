---
{
  "id": "space-planes-and-lines",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "空間平面、交線方向、外積與兩面角",
  "category": "解析幾何",
  "topicIds": [
    "geometry-4"
  ],
  "summary": "運用法向量外積求交線與平面方程式，並以點到平面距離與法向量內積解析空間截圖形。",
  "questionCount": 14,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-111-q03",
      "year": 111,
      "number": "3"
    },
    {
      "id": "tw-ast-math-a-111-q12",
      "year": 111,
      "number": "12"
    },
    {
      "id": "tw-ast-math-a-111-q13",
      "year": 111,
      "number": "13"
    },
    {
      "id": "tw-ast-math-a-112-q06",
      "year": 112,
      "number": "6"
    },
    {
      "id": "tw-ast-math-a-112-q10",
      "year": 112,
      "number": "10"
    },
    {
      "id": "tw-ast-math-a-113-q06",
      "year": 113,
      "number": "6"
    },
    {
      "id": "tw-ast-math-a-113-q12",
      "year": 113,
      "number": "12"
    },
    {
      "id": "tw-ast-math-a-113-q13",
      "year": 113,
      "number": "13"
    },
    {
      "id": "tw-ast-math-a-113-q14",
      "year": 113,
      "number": "14"
    },
    {
      "id": "tw-ast-math-a-114-q02",
      "year": 114,
      "number": "2"
    },
    {
      "id": "tw-ast-math-a-114-q10",
      "year": 114,
      "number": "10"
    },
    {
      "id": "tw-ast-math-a-115-q15",
      "year": 115,
      "number": "15"
    },
    {
      "id": "tw-ast-math-a-115-q16",
      "year": 115,
      "number": "16"
    },
    {
      "id": "tw-ast-math-a-115-q17",
      "year": 115,
      "number": "17"
    }
  ]
}
---
## 核心定義與觀念架構
空間平面的方向由其法向量 $\vec{n} = (a, b, c)$ 決定。兩不平行平面的交線同時垂直於兩法向量，而與多個平面皆垂直的公垂截面能將空間兩面角轉化為平面三角形的內角。

## 必考公式、規則與重點整理
- 點到平面距離：$d = \dfrac{|ax_0 + by_0 + cz_0 + d|}{\sqrt{a^2 + b^2 + c^2}}$。
- 兩平面交線方向向量：$\vec{v}_L \parallel \vec{n}_1 \times \vec{n}_2$。
- 兩面角餘弦：$\cos\theta = \pm\dfrac{\vec{n}_1 \cdot \vec{n}_2}{|\vec{n}_1||\vec{n}_2|}$。

## 學測常見題型與解題策略
求同時平行兩線的平面時，連做兩次外積求法向量再代定點；處理三平面被公垂面截出的三角形時，可用法向量夾角推內角再算交線到對面距離作高，或直接取一平行截面解三頂點坐標。

## 易錯觀念與陷阱辨析
外積第二分量容易漏掉負號；法向量夾角與兩面角可能互補（$60^\circ$ 與 $120^\circ$），證明正三角形時必須以三角形內角和 $180^\circ$ 說明為何內角必為 $60^\circ$。

## 相關歷屆試題（111–115）
- 111 分科測驗・第 3 題（`tw-ast-math-a-111-q03`）
- 111 分科測驗・第 12 題（`tw-ast-math-a-111-q12`）
- 111 分科測驗・第 13 題（`tw-ast-math-a-111-q13`）
- 112 分科測驗・第 6 題（`tw-ast-math-a-112-q06`）
- 112 分科測驗・第 10 題（`tw-ast-math-a-112-q10`）
- 113 分科測驗・第 6 題（`tw-ast-math-a-113-q06`）
- 113 分科測驗・第 12 題（`tw-ast-math-a-113-q12`）
- 113 分科測驗・第 13 題（`tw-ast-math-a-113-q13`）
- 113 分科測驗・第 14 題（`tw-ast-math-a-113-q14`）
- 114 分科測驗・第 2 題（`tw-ast-math-a-114-q02`）
- 114 分科測驗・第 10 題（`tw-ast-math-a-114-q10`）
- 115 分科測驗・第 15 題（`tw-ast-math-a-115-q15`）
- 115 分科測驗・第 16 題（`tw-ast-math-a-115-q16`）
- 115 分科測驗・第 17 題（`tw-ast-math-a-115-q17`）

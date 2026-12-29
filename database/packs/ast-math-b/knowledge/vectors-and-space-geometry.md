---
{
  "id": "vectors-and-space-geometry",
  "packId": "tw-ast-math-b",
  "subject": "math-yi",
  "title": "平面向量內積與空間坐標距離",
  "category": "解析幾何",
  "topicIds": [
    "geometry-2"
  ],
  "summary": "運用向量加減分解、內積垂直與夾角公式，以及空間坐標點軸距與正立方體幾何結構。",
  "questionCount": 6,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-b-114-q04",
      "year": 114,
      "number": "4"
    },
    {
      "id": "tw-ast-math-b-114-q12",
      "year": 114,
      "number": "12"
    },
    {
      "id": "tw-ast-math-b-115-q05",
      "year": 115,
      "number": "5"
    },
    {
      "id": "tw-ast-math-b-115-q16",
      "year": 115,
      "number": "16"
    },
    {
      "id": "tw-ast-math-b-115-q17",
      "year": 115,
      "number": "17"
    },
    {
      "id": "tw-ast-math-b-115-q18",
      "year": 115,
      "number": "18"
    }
  ]
}
---
## 核心定義與觀念架構
平面向量的內積 $\vec{u} \cdot \vec{v} = x_1 x_2 + y_1 y_2 = |\vec{u}||\vec{v}|\cos\theta$ 同時連結了代數坐標、垂直條件（內積為 $0$）與幾何長度夾角；空間坐標中兩點距離由三維畢氏定理給出。

## 必考公式、規則與重點整理
- 內積分配律與長度：$|\vec{a}|^2 = \vec{a} \cdot \vec{a}$、$\overrightarrow{AB} - \overrightarrow{CB} = \overrightarrow{AC}$。
- 垂直向量：與 $(a, b)$ 垂直的向量方向為 $(-b, a)$ 或 $(b, -a)$。
- 空間點 $(x_0, y_0, z_0)$ 到 $x, y, z$ 軸的距離分別為 $\sqrt{y_0^2+z_0^2}$、$\sqrt{x_0^2+z_0^2}$、$\sqrt{x_0^2+y_0^2}$。

## 學測常見題型與解題策略
遇到兩向量與同一未知向量有內積條件時，善用向量分解 $\overrightarrow{CB} = \overrightarrow{CA} + \overrightarrow{AB}$ 消去垂直項；正立方體路徑問題可善用頂點 $(0/1)$ 坐標和的奇偶性快速鎖定對角點。

## 易錯觀念與陷阱辨析
用垂直向量參數化點坐標時，務必依題目指定的象限條件決定參數正負號，避免夾角餘弦值正負號顛倒。

## 相關歷屆試題（114–115）
- 114 分科測驗・第 4 題（`tw-ast-math-b-114-q04`）
- 114 分科測驗・第 12 題（`tw-ast-math-b-114-q12`）
- 115 分科測驗・第 5 題（`tw-ast-math-b-115-q05`）
- 115 分科測驗・第 16 題（`tw-ast-math-b-115-q16`）
- 115 分科測驗・第 17 題（`tw-ast-math-b-115-q17`）
- 115 分科測驗・第 18 題（`tw-ast-math-b-115-q18`）

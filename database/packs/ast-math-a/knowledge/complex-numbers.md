---
{
  "id": "complex-numbers",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "複數運算、模長與複數平面幾何",
  "category": "數與代數",
  "topicIds": [
    "algebra-3"
  ],
  "summary": "熟練分母實數化、共軛性質、模長除法公式與主輻角象限判斷。",
  "questionCount": 8,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-111-q04",
      "year": 111,
      "number": "4"
    },
    {
      "id": "tw-ast-math-a-111-q11",
      "year": 111,
      "number": "11"
    },
    {
      "id": "tw-ast-math-a-112-q05",
      "year": 112,
      "number": "5"
    },
    {
      "id": "tw-ast-math-a-112-q08",
      "year": 112,
      "number": "8"
    },
    {
      "id": "tw-ast-math-a-113-q05",
      "year": 113,
      "number": "5"
    },
    {
      "id": "tw-ast-math-a-113-q08",
      "year": 113,
      "number": "8"
    },
    {
      "id": "tw-ast-math-a-114-q08",
      "year": 114,
      "number": "8"
    },
    {
      "id": "tw-ast-math-a-115-q05",
      "year": 115,
      "number": "5"
    }
  ]
}
---
## 核心定義與觀念架構
複數 $z = x + yi$（$x, y \in \mathbb{R}$）對應複數平面上的點 $(x, y)$，其共軛複數為 $\overline{z} = x - yi$，模長為 $|z| = \sqrt{x^2 + y^2}$。

## 必考公式、規則與重點整理
- 分母實數化：$\dfrac{z_1}{z_2} = \dfrac{z_1 \overline{z_2}}{|z_2|^2}$。
- 模長性質：$\left|\dfrac{z_1}{z_2}\right| = \dfrac{|z_1|}{|z_2|}$，免展開即可求長度。
- 實數判定：$\overline{z} = z \iff \text{Im}(z) = 0$。
- 主輻角 $\arg(z) \in [0, 2\pi)$：第一象限 $(0, \frac{\pi}{2})$、第二象限 $(\frac{\pi}{2}, \pi)$、第三象限 $(\pi, \frac{3\pi}{2})$、第四象限 $(\frac{3\pi}{2}, 2\pi)$。

## 學測常見題型與解題策略
先化簡出實部與虛部對應參數 $a$ 的線性式，再判斷各象限聯立不等式是否有解；求模長範圍時優先套用 $\left|\dfrac{z_1}{z_2}\right| = \dfrac{|z_1|}{|z_2|}$ 省去繁雜平方展開。

## 易錯觀念與陷阱辨析
展開複數乘法時極易遺忘 $i^2 = -1$ 導致實部正負號出錯；判斷第一象限時需注意實部與虛部必須嚴格大於 $0$ 且同時成立。

## 相關歷屆試題（111–115）
- 111 分科測驗・第 4 題（`tw-ast-math-a-111-q04`）
- 111 分科測驗・第 11 題（`tw-ast-math-a-111-q11`）
- 112 分科測驗・第 5 題（`tw-ast-math-a-112-q05`）
- 112 分科測驗・第 8 題（`tw-ast-math-a-112-q08`）
- 113 分科測驗・第 5 題（`tw-ast-math-a-113-q05`）
- 113 分科測驗・第 8 題（`tw-ast-math-a-113-q08`）
- 114 分科測驗・第 8 題（`tw-ast-math-a-114-q08`）
- 115 分科測驗・第 5 題（`tw-ast-math-a-115-q05`）

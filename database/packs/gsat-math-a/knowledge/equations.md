---
{
  "id": "equations",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "方程式與聯立方程組",
  "category": "數與代數",
  "topicIds": [
    "equations"
  ],
  "summary": "涵蓋根與係數關係、判別式、高斯消去法、二元與三元一次聯立方程組之幾何意義與解的討論。",
  "questionCount": 8,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q14",
      "year": 111,
      "number": "14",
      "label": "111 學測・第 14 題"
    },
    {
      "id": "tw-gsat-math-a-112-q13",
      "year": 112,
      "number": "13",
      "label": "112 學測・第 13 題"
    },
    {
      "id": "tw-gsat-math-a-113-q11",
      "year": 113,
      "number": "11",
      "label": "113 學測・第 11 題"
    },
    {
      "id": "tw-gsat-math-a-113-q13",
      "year": 113,
      "number": "13",
      "label": "113 學測・第 13 題"
    },
    {
      "id": "tw-gsat-math-a-113-q17",
      "year": 113,
      "number": "17",
      "label": "113 學測・第 17 題"
    },
    {
      "id": "tw-gsat-math-a-114-q09",
      "year": 114,
      "number": "9",
      "label": "114 學測・第 9 題"
    },
    {
      "id": "tw-gsat-math-a-114-q14",
      "year": 114,
      "number": "14",
      "label": "114 學測・第 14 題"
    },
    {
      "id": "tw-gsat-math-a-115-q07",
      "year": 115,
      "number": "7",
      "label": "115 學測・第 7 題"
    }
  ]
}
---
# 方程式與聯立方程組

涵蓋根與係數關係、判別式、高斯消去法、二元與三元一次聯立方程組之幾何意義與解的討論。

## 核心定義與觀念架構

聯立一次方程組在幾何上對應直線或平面的交集；三元一次方程組可透過增廣矩陣與列運算（高斯消去法）系統化判斷唯一解、無限多組解或無解。

## 必考公式、規則與重點整理

- 二次方程式根與係數：$ax^2 + bx + c = 0$ 之兩根 $\alpha, \beta$ 滿足 $\alpha + \beta = -\frac{b}{a}$，$\alpha\beta = \frac{c}{a}$，判別式 $D = b^2 - 4ac$。
- 二元一次克拉瑪公式：$\Delta = \begin{vmatrix} a_1 & b_1 \\ a_2 & b_2 \end{vmatrix}$，若 $\Delta \ne 0$ 則有唯一解 $x = \frac{\Delta_x}{\Delta}, y = \frac{\Delta_y}{\Delta}$。
- 三元一次方程組解的情況：係數行列式 $\Delta \ne 0 \implies$ 三平面交於一點（唯一解）；$\Delta = 0$ 時須配合列運算判別交於一線、重合或無解。

## 學測常見題型與解題策略

1. 面對三元一次方程組含參數討論解的個數，先算行列式 $\Delta = 0$ 找出臨界參數值，再代回原方程組用高斯消去法確認是無解還是無限多解。
2. 高次或分式方程式善用變數代換（如令 $t = x + \frac{1}{x}$）降低次數，解完務必回代驗根。

## 易錯觀念與陷阱辨析

1. 誤以為 $\Delta = \Delta_x = \Delta_y = \Delta_z = 0$ 就一定是無限多組解——三平面兩兩平行或兩重合一平行時也會全為 0 但其實「無解」。
2. 解根式或分式方程式兩邊平方／去分母後未檢查增根。

## 相關歷屆試題（111–115）

- 115 學測：第 7 題（`tw-gsat-math-a-115-q07`）
- 114 學測：第 9 題（`tw-gsat-math-a-114-q09`）、第 14 題（`tw-gsat-math-a-114-q14`）
- 113 學測：第 11 題（`tw-gsat-math-a-113-q11`）、第 13 題（`tw-gsat-math-a-113-q13`）、第 17 題（`tw-gsat-math-a-113-q17`）
- 112 學測：第 13 題（`tw-gsat-math-a-112-q13`）
- 111 學測：第 14 題（`tw-gsat-math-a-111-q14`）

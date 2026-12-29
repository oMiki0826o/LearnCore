---
{
  "id": "matrix",
  "packId": "tw-gsat-math-a",
  "subject": "math-a",
  "title": "矩陣與線性變換",
  "category": "矩陣與線性變換",
  "topicIds": [
    "matrix"
  ],
  "summary": "涵蓋矩陣加減乘法、反方陣與行列式、轉移矩陣與穩定狀態、以及平面線性變換（伸縮、旋轉、鏡射、推移）與面積伸縮比。",
  "questionCount": 13,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-a-111-q14",
      "year": 111,
      "number": "14",
      "label": "111 學測・第 14 題"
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
      "id": "tw-gsat-math-a-112-q05",
      "year": 112,
      "number": "5",
      "label": "112 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-a-112-q11",
      "year": 112,
      "number": "11",
      "label": "112 學測・第 11 題"
    },
    {
      "id": "tw-gsat-math-a-112-q13",
      "year": 112,
      "number": "13",
      "label": "112 學測・第 13 題"
    },
    {
      "id": "tw-gsat-math-a-113-q12",
      "year": 113,
      "number": "12",
      "label": "113 學測・第 12 題"
    },
    {
      "id": "tw-gsat-math-a-114-q12",
      "year": 114,
      "number": "12",
      "label": "114 學測・第 12 題"
    },
    {
      "id": "tw-gsat-math-a-114-q18",
      "year": 114,
      "number": "18",
      "label": "114 學測・第 18 題"
    },
    {
      "id": "tw-gsat-math-a-114-q19",
      "year": 114,
      "number": "19",
      "label": "114 學測・第 19 題"
    },
    {
      "id": "tw-gsat-math-a-114-q20",
      "year": 114,
      "number": "20",
      "label": "114 學測・第 20 題"
    },
    {
      "id": "tw-gsat-math-a-115-q05",
      "year": 115,
      "number": "5",
      "label": "115 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-a-115-q08",
      "year": 115,
      "number": "8",
      "label": "115 學測・第 8 題"
    }
  ]
}
---
# 矩陣與線性變換

涵蓋矩陣加減乘法、反方陣與行列式、轉移矩陣與穩定狀態、以及平面線性變換（伸縮、旋轉、鏡射、推移）與面積伸縮比。

## 核心定義與觀念架構

二階方陣 $A = \begin{bmatrix} a & b \\ c & d \end{bmatrix}$ 對應坐標平面的線性變換 $T(x, y) = (ax+by, cx+dy)$，它將原點映至原點、直線映至直線（或點），且第一、二行向量即為單位向量 $(1,0), (0,1)$ 變換後的像。

## 必考公式、規則與重點整理

- 反方陣：當 $\det(A) = ad - bc \ne 0$ 時，$A^{-1} = \frac{1}{ad-bc}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix}$。
- 旋轉矩陣（逆時針 $\theta$）：$R(\theta) = \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix}$；對過原點斜角 $\theta$ 直線之鏡射矩陣：$M(\theta) = \begin{bmatrix} \cos 2\theta & \sin 2\theta \\ \sin 2\theta & -\cos 2\theta \end{bmatrix}$。
- 推移矩陣：沿 $x$ 軸推移 $\begin{bmatrix} 1 & k \\ 0 & 1 \end{bmatrix}$，沿 $y$ 軸推移 $\begin{bmatrix} 1 & 0 \\ k & 1 \end{bmatrix}$。
- 面積變換倍率：圖形經方陣 $A$ 變換後之新面積 $= |\det(A)| \times \text{原面積}$。
- 轉移矩陣：每行元素皆非負且各行總和為 $1$；穩定狀態滿足 $AX = X$。

## 學測常見題型與解題策略

1. 合成變換「先做 $A$ 再做 $B$」對應矩陣左乘 $BA$，順序千萬別寫反。
2. 要反推未知線性變換矩陣 $A$，只需看 $(1, 0)$ 與 $(0, 1)$ 映到哪裡，直接直排寫成兩行即可。
3. 鏡射矩陣具有 $M^2 = I$、$\det(M) = -1$；旋轉矩陣具有 $R(\alpha)R(\beta) = R(\alpha+\beta)$、$\det(R) = 1$。

## 易錯觀念與陷阱辨析

1. 矩陣乘法不具交換律（$AB \ne BA$）且無消去律（$AB = 0$ 不代表 $A = 0$ 或 $B = 0$），展開 $(A+B)^2 = A^2 + AB + BA + B^2$。
2. 轉移矩陣行和為 1（直行相加等於 1），偶爾會誤把列和當成 1。

## 相關歷屆試題（111–115）

- 115 學測：第 5 題（`tw-gsat-math-a-115-q05`）、第 8 題（`tw-gsat-math-a-115-q08`）
- 114 學測：第 12 題（`tw-gsat-math-a-114-q12`）、第 18 題（`tw-gsat-math-a-114-q18`）、第 19 題（`tw-gsat-math-a-114-q19`）、第 20 題（`tw-gsat-math-a-114-q20`）
- 113 學測：第 12 題（`tw-gsat-math-a-113-q12`）
- 112 學測：第 5 題（`tw-gsat-math-a-112-q05`）、第 11 題（`tw-gsat-math-a-112-q11`）、第 13 題（`tw-gsat-math-a-112-q13`）
- 111 學測：第 14 題（`tw-gsat-math-a-111-q14`）、第 19 題（`tw-gsat-math-a-111-q19`）、第 20 題（`tw-gsat-math-a-111-q20`）

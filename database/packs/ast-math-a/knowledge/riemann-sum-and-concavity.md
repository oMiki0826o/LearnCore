---
{
  "id": "riemann-sum-and-concavity",
  "packId": "tw-ast-math-a",
  "subject": "math-jia",
  "title": "導數圖形性質、黎曼和與梯形法估計",
  "category": "微積分",
  "topicIds": [
    "calculus-1",
    "calculus-2"
  ],
  "summary": "連結一階與二階導數正負、反曲點判定，以及左右黎曼和與梯形和對定積分的大小估計。",
  "questionCount": 6,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-a-111-q14",
      "year": 111,
      "number": "14"
    },
    {
      "id": "tw-ast-math-a-112-q03",
      "year": 112,
      "number": "3"
    },
    {
      "id": "tw-ast-math-a-112-q05",
      "year": 112,
      "number": "5"
    },
    {
      "id": "tw-ast-math-a-113-q07",
      "year": 113,
      "number": "7"
    },
    {
      "id": "tw-ast-math-a-114-q07",
      "year": 114,
      "number": "7"
    },
    {
      "id": "tw-ast-math-a-115-q06",
      "year": 115,
      "number": "6"
    }
  ]
}
---
## 核心定義與觀念架構
一階導數決定函數的遞增與遞減，二階導數決定圖形的凹口方向與反曲點；將區間分割後以左端點、右端點或割線（梯形）近似曲線，其估計值與定積分的大小關係完全由單調性與凹凸性決定。

## 必考公式、規則與重點整理
- 嚴格遞增（$f' > 0$）：左黎曼和 $< \displaystyle\int_a^b f(x)\,dx <$ 右黎曼和。
- 嚴格遞減（$f' < 0$）：右黎曼和 $< \displaystyle\int_a^b f(x)\,dx <$ 左黎曼和。
- 梯形和為左右黎曼和之平均 $\dfrac{1}{2}(M_a^b + N_a^b)$：
  - 凹口向上（$f'' > 0$）：割線在曲線上方 $\implies \displaystyle\int_a^b f(x)\,dx < \dfrac{1}{2}(M_a^b + N_a^b)$。
  - 凹口向下（$f'' < 0$）：割線在曲線下方 $\implies \displaystyle\int_a^b f(x)\,dx > \dfrac{1}{2}(M_a^b + N_a^b)$。

## 學測常見題型與解題策略
比較積分與黎曼和大小時，直接在單一子區間內比較被積函數 $f(x)$ 與常數函數或割線函數 $g(x)$ 的高低；只要 $f(x) < g(x)$，積分後必維持 $\int f < \int g$。

## 易錯觀念與陷阱辨析
當 $f(x) < 0$ 時，上述單調性與凹凸性的不等號方向完全不變，切忌誤用「面積絕對值」直覺反轉不等號。

## 相關歷屆試題（111–115）
- 111 分科測驗・第 14 題（`tw-ast-math-a-111-q14`）
- 112 分科測驗・第 3 題（`tw-ast-math-a-112-q03`）
- 112 分科測驗・第 5 題（`tw-ast-math-a-112-q05`）
- 113 分科測驗・第 7 題（`tw-ast-math-a-113-q07`）
- 114 分科測驗・第 7 題（`tw-ast-math-a-114-q07`）
- 115 分科測驗・第 6 題（`tw-ast-math-a-115-q06`）

---
{
  "id": "definite-integrals-and-ftc",
  "packId": "tw-ast-math-b",
  "subject": "math-yi",
  "title": "定積分計算與微積分基本定理",
  "category": "微積分",
  "topicIds": [
    "calculus-3"
  ],
  "summary": "運用微積分基本定理將變上限積分函數轉為導函數分析圖形，並熟練多項式定積分運算。",
  "questionCount": 2,
  "relatedQuestions": [
    {
      "id": "tw-ast-math-b-114-q15",
      "year": 114,
      "number": "15"
    },
    {
      "id": "tw-ast-math-b-115-q06",
      "year": 115,
      "number": "6"
    }
  ]
}
---
## 核心定義與觀念架構
微積分基本定理建立微分與積分的互逆橋梁：變上限積分 $f(x) = \int_a^x g(t)\,dt$ 滿足 $f(a) = 0$ 且 $f'(x) = g(x)$；定積分則可透過反導函數在上下限的差值求得。

## 必考公式、規則與重點整理
- $\dfrac{d}{dx} \displaystyle\int_a^x g(t)\,dt = g(x)$，且 $\displaystyle\int_a^a g(t)\,dt = 0$。
- $\displaystyle\int_a^b x^n\,dx = \left[\dfrac{x^{n+1}}{n+1}\right]_a^b$（$n \ne -1$）。
- 二次函數兩根間積分公式：$\displaystyle\int_\alpha^\beta a(x-\alpha)(x-\beta)\,dx = -\dfrac{a}{6}(\beta - \alpha)^3$。

## 學測常見題型與解題策略
遇到由定積分定義的函數圖形題，可同時檢查 $f(0) = 0$、$f'(x) = 0$ 的極值點與首項係數正負，快速鎖定唯一圖形；計算含負下限的定積分時，務必先加上括號再展開減法。

## 易錯觀念與陷阱辨析
代入負數下限 $x = -3$ 計算奇次方項時極易漏掉雙重負號；判讀積分函數圖形時不可將被積函數 $g(x)$ 的根誤認為原函數 $f(x)$ 的根。

## 相關歷屆試題（114–115）
- 114 分科測驗・第 15 題（`tw-ast-math-b-114-q15`）
- 115 分科測驗・第 6 題（`tw-ast-math-b-115-q06`）

---
{
  "id": "applications-1",
  "packId": "tw-gsat-math-b",
  "subject": "math-b",
  "title": "矩陣與轉移",
  "category": "數學應用",
  "topicIds": [
    "applications-1"
  ],
  "summary": "聚焦矩陣乘法意義、生活資料表運算、馬可夫鏈轉移矩陣與長期穩定分布。",
  "questionCount": 6,
  "relatedQuestions": [
    {
      "id": "tw-gsat-math-b-111-q05",
      "year": 111,
      "number": "5",
      "label": "111 學測・第 5 題"
    },
    {
      "id": "tw-gsat-math-b-112-q02",
      "year": 112,
      "number": "2",
      "label": "112 學測・第 2 題"
    },
    {
      "id": "tw-gsat-math-b-113-q13",
      "year": 113,
      "number": "13",
      "label": "113 學測・第 13 題"
    },
    {
      "id": "tw-gsat-math-b-114-q02",
      "year": 114,
      "number": "2",
      "label": "114 學測・第 2 題"
    },
    {
      "id": "tw-gsat-math-b-115-q03",
      "year": 115,
      "number": "3",
      "label": "115 學測・第 3 題"
    },
    {
      "id": "tw-gsat-math-b-115-q20",
      "year": 115,
      "number": "20",
      "label": "115 學測・第 20 題"
    }
  ]
}
---
# 矩陣與轉移

聚焦矩陣乘法意義、生活資料表運算、馬可夫鏈轉移矩陣與長期穩定分布。

## 核心定義與觀念架構

矩陣能將多商品價格／數量或族群市占率變化整齊編碼；轉移矩陣描述系統每期依固定比例轉換狀態的動態過程。

## 必考公式、規則與重點整理

- 矩陣乘法：$(AB)_{ij} = \sum_k A_{ik} B_{kj}$。
- 轉移矩陣 $M$：各元素 $m_{ij} \ge 0$ 且每行總和為 $1$。
- $n$ 期後狀態：$X_n = M^n X_0$；穩定狀態滿足 $MX = X$ 且各分量和為 $1$。

## 學測常見題型與解題策略

1. 列寫轉移矩陣時務必確認「第 $j$ 行代表原本在狀態 $j$ 的族群，下一期流向各狀態的比例」。
2. 求長期穩定狀態直接解聯立方程 $MX = X$ 搭配 $x + y = 1$（或 $x+y+z=1$）。

## 易錯觀念與陷阱辨析

1. 把轉移矩陣的列與行寫反（把流向寫成橫列而非直行）。
2. 忘記檢查轉移矩陣是否具吸收態或週期性。

## 相關歷屆試題（111–115）

- 115 學測：第 3 題（`tw-gsat-math-b-115-q03`）、第 20 題（`tw-gsat-math-b-115-q20`）
- 114 學測：第 2 題（`tw-gsat-math-b-114-q02`）
- 113 學測：第 13 題（`tw-gsat-math-b-113-q13`）
- 112 學測：第 2 題（`tw-gsat-math-b-112-q02`）
- 111 學測：第 5 題（`tw-gsat-math-b-111-q05`）

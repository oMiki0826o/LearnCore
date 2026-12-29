---
{
  "id": "torque-equilibrium-fluid",
  "title": "靜力平衡、力矩與流體",
  "topics": [
    "mechanics-3"
  ],
  "questionCount": 7,
  "relatedQuestions": [
    {
      "id": "tw-ast-physics-111-q12",
      "year": 111,
      "number": "12"
    },
    {
      "id": "tw-ast-physics-112-q22",
      "year": 112,
      "number": "22"
    },
    {
      "id": "tw-ast-physics-112-q23",
      "year": 112,
      "number": "23"
    },
    {
      "id": "tw-ast-physics-113-q19",
      "year": 113,
      "number": "19"
    },
    {
      "id": "tw-ast-physics-113-q25",
      "year": 113,
      "number": "25"
    },
    {
      "id": "tw-ast-physics-113-q26",
      "year": 113,
      "number": "26"
    },
    {
      "id": "tw-ast-physics-115-q13",
      "year": 115,
      "number": "13"
    }
  ],
  "packId": "tw-ast-physics",
  "subject": "physics"
}
---
# 靜力平衡、力矩與流體

## 核心定義與觀念架構

剛體靜力平衡必須同時滿足合力為零（$\Sigma\vec{F} = 0$）與合力矩為零（$\Sigma\vec{\tau} = 0$）；流體力學則涵蓋靜水壓力、浮力原理、連續方程式與理想流體白努利定律。

## 必考公式、規則與重點整理

- 力矩定義：$\vec{\tau} = \vec{r} \times \vec{F}$，$\tau = rF\sin\theta$
- 靜力平衡：$\Sigma F_x = 0$、$\Sigma F_y = 0$、$\Sigma \tau = 0$
- 靜水壓力與浮力：$P = P_0 + \rho gh$，$B = \rho_{\text{液}} V_{\text{排}} g$
- 連續方程式與白努利定律：$A_1 v_1 = A_2 v_2$，$P + \dfrac{1}{2}\rho v^2 + \rho gh = \text{常數}$

## 學測常見題型與解題策略

- 選取力矩參考點（支點）時，優先選在未知反作用力最多處，可直接消去該未知力。
- 流體問題先確認是否為不可壓縮、無黏滯的穩定流，再聯立連續方程式與白努利定律。
- 無人機與旋轉剛體問題中，檢視成對反作用力矩是否互相抵銷。

## 易錯觀念與陷阱辨析

- 只檢查合力為零而忘記檢查合力矩為零。
- 計算力矩時未將力臂投影到垂直於力作用線的方向（誤將 $r$ 直接乘 $F$）。
- 把浮力公式中的液體密度誤代入物體密度。

## 相關歷屆試題（111–115）

- `tw-ast-physics-111-q12`：111 年第 12 題 — 定滑輪雙箱等速滑動之受力與力矩
- `tw-ast-physics-112-q22`：112 年第 22 題 — 自製水銀氣壓計拉高與降低試管
- `tw-ast-physics-112-q23`：112 年第 23 題 — 水銀氣壓計上拉試管的水銀位能變化
- `tw-ast-physics-113-q19`：113 年第 19 題 — 風力發電機空氣質量與功率對風速三次方關係推導
- `tw-ast-physics-113-q25`：113 年第 25 題 — 腳踏車踏板力對前齒盤轉軸與後輪產生的力矩
- `tw-ast-physics-113-q26`：113 年第 26 題 — 腳踏車變速系統最大前進驅動力
- `tw-ast-physics-115-q13`：115 年第 13 題 — 四旋翼無人機飛行與力矩角動量分析

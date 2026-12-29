---
{
  "id": "measurement-uncertainty",
  "title": "測量不確定度與數據處理",
  "topics": [
    "measurement-1",
    "measurement-2"
  ],
  "questionCount": 10,
  "relatedQuestions": [
    {
      "id": "tw-ast-physics-111-q01",
      "year": 111,
      "number": "1"
    },
    {
      "id": "tw-ast-physics-111-q11",
      "year": 111,
      "number": "11"
    },
    {
      "id": "tw-ast-physics-111-q24",
      "year": 111,
      "number": "24"
    },
    {
      "id": "tw-ast-physics-112-q01",
      "year": 112,
      "number": "1"
    },
    {
      "id": "tw-ast-physics-112-q03",
      "year": 112,
      "number": "3"
    },
    {
      "id": "tw-ast-physics-112-q10",
      "year": 112,
      "number": "10"
    },
    {
      "id": "tw-ast-physics-114-q25",
      "year": 114,
      "number": "25"
    },
    {
      "id": "tw-ast-physics-114-q26",
      "year": 114,
      "number": "26"
    },
    {
      "id": "tw-ast-physics-115-q18",
      "year": 115,
      "number": "18"
    },
    {
      "id": "tw-ast-physics-115-q23",
      "year": 115,
      "number": "23"
    }
  ],
  "packId": "tw-ast-physics",
  "subject": "physics"
}
---
# 測量不確定度與數據處理

## 核心定義與觀念架構

物理實驗中對同一物理量重複測量時，除了以算術平均值估計最佳值外，尚須區分隨機誤差（A 類不確定度）與儀器解析度／校正限制（B 類不確定度），並以合理有效數字與圖表斜率呈現結果。

## 必考公式、規則與重點整理

- 平均值：$\bar{x} = \dfrac{1}{N}\sum_{i=1}^{N} x_i$
- 樣本標準差與 A 類不確定度：$s = \sqrt{\dfrac{\sum (x_i - \bar{x})^2}{N-1}}$，$u_A = \dfrac{s}{\sqrt{N}}$
- B 類不確定度（均勻分布，最小刻度 $d$）：$u_B = \dfrac{d}{2\sqrt{3}}$
- 合成標準不確定度：$u_c = \sqrt{u_A^2 + u_B^2}$
- 因次檢驗：等式兩側及加減項須具相同基本因次 $[M]^a [L]^b [T]^c [I]^d$

## 學測常見題型與解題策略

- 遇到實驗表格題時，先確認物理量單位（如 $\mathrm{mA}$ 與 $\mathrm{A}$、$\mathrm{cm}$ 與 $\mathrm{m}$）與座標軸是否為對數尺度。
- 計算 A 類不確定度時，務必區分題目要求「樣本標準差 $s$」或「標準誤 $u_A = s/\sqrt{N}$」。
- 非線性公式透過兩邊取對數或代換變數轉為直線 $y = mx + b$，由斜率與截距萃取物理常數。

## 易錯觀念與陷阱辨析

- 算出樣本標準差 $s$ 後忘記再除以 $\sqrt{N}$，直接將 $s$ 當成 $u_A$ 作答。
- 忽略 $\mathrm{V}/\mathrm{mA} = \mathrm{k\Omega}$，單位換算差 $1000$ 倍。
- 在打點計時器問題中，把第 $a$ 點到第 $b$ 點的時間間隔誤算為 $(b-a+1)\Delta t$ 而非 $(b-a)\Delta t$。

## 相關歷屆試題（111–115）

- `tw-ast-physics-111-q01`：111 年第 1 題 — 牛頓（N）的 SI 單位定義
- `tw-ast-physics-111-q11`：111 年第 11 題 — 圓柱體直徑與高度的組合不確定度
- `tw-ast-physics-111-q24`：111 年第 24 題 — 密立根光電效應實驗數據分析與 h/e 估測
- `tw-ast-physics-112-q01`：112 年第 1 題 — 能量因次判別
- `tw-ast-physics-112-q03`：112 年第 3 題 — 電子秤質量測量的 A 類、B 類與組合不確定度
- `tw-ast-physics-112-q10`：112 年第 10 題 — 黃金奈米粒徑與熔點關係圖判讀
- `tw-ast-physics-114-q25`：114 年第 25 題 — 水對 EUV 與 DUV 光源吸收光譜的適用性判斷
- `tw-ast-physics-114-q26`：114 年第 26 題 — 水中光強衰減門檻對應之波長範圍計算
- `tw-ast-physics-115-q18`：115 年第 18 題 — 自由落體打點計時器求甲實驗加速度（非選）
- `tw-ast-physics-115-q23`：115 年第 23 題 — 三筆 I-V 數據計算平均電阻與 A 類不確定度（非選）

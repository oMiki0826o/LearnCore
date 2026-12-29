---
{
  "id": "circuits-power",
  "title": "直流電路、歐姆定律與電功率",
  "topics": [
    "electromagnetism-2"
  ],
  "questionCount": 12,
  "relatedQuestions": [
    {
      "id": "tw-ast-physics-111-q14",
      "year": 111,
      "number": "14"
    },
    {
      "id": "tw-ast-physics-111-q23",
      "year": 111,
      "number": "23"
    },
    {
      "id": "tw-ast-physics-112-q26",
      "year": 112,
      "number": "26"
    },
    {
      "id": "tw-ast-physics-113-q17",
      "year": 113,
      "number": "17"
    },
    {
      "id": "tw-ast-physics-113-q20",
      "year": 113,
      "number": "20"
    },
    {
      "id": "tw-ast-physics-114-q07",
      "year": 114,
      "number": "7"
    },
    {
      "id": "tw-ast-physics-114-q13",
      "year": 114,
      "number": "13"
    },
    {
      "id": "tw-ast-physics-115-q06",
      "year": 115,
      "number": "6"
    },
    {
      "id": "tw-ast-physics-115-q15",
      "year": 115,
      "number": "15"
    },
    {
      "id": "tw-ast-physics-115-q21",
      "year": 115,
      "number": "21"
    },
    {
      "id": "tw-ast-physics-115-q22",
      "year": 115,
      "number": "22"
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
# 直流電路、歐姆定律與電功率

## 核心定義與觀念架構

處理電阻串並聯等效化簡、實際電池內電阻與端電壓、克希荷夫迴路定律、電表（伏特計與安培計）正確接法，以及電功率比較。

## 必考公式、規則與重點整理

- 歐姆定律：$V = IR$；實際電池端電壓：$V = \varepsilon - Ir$
- 電功率：$P = IV = I^2 R = \dfrac{V^2}{R}$
- 串聯等效：$R_{\text{eq}} = \Sigma R_i$；並聯等效：$\dfrac{1}{R_{\text{eq}}} = \Sigma \dfrac{1}{R_i}$
- 克希荷夫定律：節點流入總電流等於流出總電流；封閉迴路電位昇降代數和為零

## 學測常見題型與解題策略

- 看到電池 $V$-$I$ 圖，立刻讀縱軸截距為電動勢 $\varepsilon$、斜率量值為內電阻 $r$。
- 比較並聯支路電功率一律優先用 $P = V^2/R$（電阻越小功率越大）；比較串聯元件優先用 $P = I^2 R$（電阻越大功率越大）。
- 實驗電表接法牢記「安培計串聯、伏特計並聯、保護電阻串聯限流」。

## 易錯觀念與陷阱辨析

- 未判別串並聯就一律以 $P = I^2 R$ 判定電阻大者功率大。
- 在電池 $V$-$I$ 圖中把橫軸截距（短路電流 $\varepsilon/r$）誤判為內電阻。
- 雙伏特計法計算電流時漏看可變電阻總阻值條件。

## 相關歷屆試題（111–115）

- `tw-ast-physics-111-q14`：111 年第 14 題 — 時變磁通量迴路與兩伏特計的非保守電場讀值
- `tw-ast-physics-111-q23`：111 年第 23 題 — 光電效應實驗電路連接與測量步驟
- `tw-ast-physics-112-q26`：112 年第 26 題 — 交流軸向磁場發電機的最大磁通量、電動勢與功率
- `tw-ast-physics-113-q17`：113 年第 17 題 — 高壓電力傳輸與理想變壓器線損比較
- `tw-ast-physics-113-q20`：113 年第 20 題 — 風機全年發電量與減碳量計算
- `tw-ast-physics-114-q07`：114 年第 7 題 — 無人駕駛電動車爬坡的電池輸出電流
- `tw-ast-physics-114-q13`：114 年第 13 題 — 雙電茶壺加熱電能與時間比較
- `tw-ast-physics-115-q06`：115 年第 6 題 — 電池端電壓與電流關係圖比較電動勢與內電阻
- `tw-ast-physics-115-q15`：115 年第 15 題 — 串並聯電路中三電阻器消耗電功率比較
- `tw-ast-physics-115-q21`：115 年第 21 題 — 測量材料 M 電位差與電流的正確電表接法
- `tw-ast-physics-115-q22`：115 年第 22 題 — 雙伏特計法轉換電流與待測材料電位差座標
- `tw-ast-physics-115-q23`：115 年第 23 題 — 三筆 I-V 數據計算平均電阻與 A 類不確定度（非選）

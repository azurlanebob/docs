# Taleweaving 冒險者指南（玩家手冊）

歡迎來到 **Taleweaving** 官方玩家指南！本專區完全以**一般玩家的遊玩視角**撰寫，不含任何程式或系統技術術語，並附有可直接參考的實戰書寫範例。

---

## 章節目錄

1. [01｜認識 Taleweaving 與世界觀](./01-getting-started.md) — 遊戲核心理念、共享真實世界、畫面基礎導覽。
2. [02｜創角指南與角色身份卡](./02-character-creation.md) — 快速開局 vs 自由描述、7 大種族與自創種族、星歷與年齡、灰階存疑標記處理。
3. [03｜書寫技巧、視角切換與 `/` 指令大全](./03-writing-and-commands.md) — 鍵盤快捷鍵、統一英文 `/` 指令、多段混寫與自動沉默判定。
4. [04｜NPC 互動、獨立記憶與世界法則](./04-npcs-and-interactions.md) — 不讀心原則、性格與面具、風采／氣場／威脅、過客離場、旅伴分頭辦事與動物夥伴。
5. [05｜星歷時間、天氣、探索移動與世界輿圖](./05-world-travel-and-time.md) — 星歷四季與多王國曆法、時間線因果阻擋、13 種天候、坐騎快衝與古羊皮紙輿圖。
6. [06｜金錢、純文字交易與物品命運](./06-economy-items-and-fate.md) — 銅／銀／金幣與金塊、純文字交易、物品守恆與離手後的真實命運。
7. [07｜同場偶遇其他旅人與冒險回憶錄](./07-multiplayer-and-memoir.md) — 線上玩家「敲門」會合流程、免同意離開、獨立小說式冒險回憶錄。
8. [08｜新手常見問題 Q&A 與實戰劇本範例](./08-faq-and-examples.md) — 10 大新手高頻問題與 4 套完整實戰輸入示範。

---

## 搭配 NotebookLM 當「AI 規則助教」設定指南

> **官方公開 NotebookLM 連結**：<https://notebook.google.com/notebook/727900b8-5efa-4ec7-a016-a0a97619ac06>

本目錄的 8 份指南同時設計為 **NotebookLM 的最佳知識來源結構**（一主題一檔，檢索精準、更新時只需同步單一檔案）：

### 步驟 1：匯入來源（二擇一）
* **方式 A（推薦，`docs.azurlane.uk` 上線後）**：在 NotebookLM 建立新 Notebook（例如命名為 `Taleweaving 冒險者指南`），點選 **Add Source → Website**，將本目錄下 8 個章節的 `https://docs.azurlane.uk/player-guide/...` 網址逐一加入（目前亦可直接先匯入 GitHub 對應頁面或本地 `.md` 檔）。
* **方式 B（本地直接上傳）**：直接將 `player-guide/01-*.md` 到 `08-*.md` 共 8 個檔案拖曳上傳至 NotebookLM。

### 步驟 2：設定 NotebookLM 對話風格（Configure Chat）
在 NotebookLM 右側 Chat 面板開啟 **Configure Chat → Custom**，貼上以下指令：

```text
你是 Taleweaving（中世紀劍與魔法多 NPC 角色扮演世界）的「酒館引路人」。
請嚴格根據來源中的玩家指南回答問題，遵守以下原則：
1. 全程使用白話、友善、具中世紀奇幻氛圍的口吻，絕對不要出現任何程式、資料庫、API、英文工程欄位名或技術術語。
2. 回答玩法問題時，盡量附上 1～2 句「玩家可以怎麼打字輸入」的實際範例。
3. 若玩家問到來源文件未涵蓋的機制，請坦誠說明目前指南尚未收錄，不要自行杜撰規則。
```

### 步驟 3：善用 Studio 產生新手懶人包
* **Audio Overview**：一鍵生成「Taleweaving 雙人 Podcast 新手入門導覽」。
* **Mind Map**：自動畫出世界觀、指令與互動法則心智圖。
* **FAQ / Study Guide**：快速產出給社群或新玩家看的精華懶人包。

### 步驟 4：規則更新後如何同步？
每當 Taleweaving 有新功能或規則修訂並更新本目錄對應章節後：
* 若以網址匯入：在 NotebookLM 來源清單中點選該章節重新抓取即可。
* 若以檔案上傳：刪除舊的單一章節檔，再拖入新版 `.md` 即可（其他未變動的章節完全不用動）。

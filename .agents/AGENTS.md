# Project Rules & Guidelines

This file contains the workspace-scoped rules and system architecture for the project.

---

# 系統架構：AI-Native GitOps Workflow

## 1. 系統定位與核心技術棧
本專案為一套結合「**AI-Native GitOps 自動化研發協調平台**」與「**多 NPC 動態世界角色扮演聊天室**（支援多 NPC 輪流接話、地點/天氣/氛圍動態變化與場景旁白描述）」的雲原生微服務系統：
* **核心協調服務 (Orchestrator)：** Go (Golang) + net/http + Goroutines + Air (本地熱重載，非同步處理 Webhook 與 AI 協調)
* **業務後端服務 (Core Business API)：** Laravel + Swoole (Octane)（負責會員、權限、NPC 人設工坊、房間/場景/天氣管理、R2 簽名與核心商業邏輯）
* **即時通訊與多 NPC 導演引擎 (Realtime Chat & Scene Director)：** Go WebSocket Gateway + Scene Director（多 NPC 輪流串流發言、環境旁白 `narrator` 生成、Gemini Streaming）+ Redis Sentinel (跨節點 Pub/Sub、即時環境狀態與短期對話熱快取) + TiDB (Snowflake/ULID 游標分頁主庫 + 原生 Vector Search 長期記憶 RAG)
* **熱點效能對照模組 (Hot-Path Dual-Engine Benchmark)：** 聊天室高流量熱點讀寫 API（訊息流載入/游標分頁）同步以 Laravel (Swoole) 與 Go (Vibe Coding) 雙語言實作，共用同一套 OpenAPI 規格與 Contract Tests，並透過 k6 + New Relic APM 進行壓測對照與無縫切流
* **前端應用 (Frontend)：** Vue 3 SPA（部署於 Cloudflare Pages）
* **文件與 API 契約中心 (Docs & Specs)：** `azurlanebob/docs`（架構圖、ADR 決策紀錄、OpenAPI 3.1 契約、Contract Tests、k6 壓測報告，透過 Cloudflare Pages 部署於 `https://docs.azurlane.uk`）
* **全文搜尋引擎 (Full-Text Search，選配)：** Meilisearch (輕量 Rust 搜尋引擎，未來有歷史對話關鍵字搜尋需求時，透過 Redis Streams 非同步同步索引)
* **需求、看版與介面設計：** Linear (需求流轉) + Figma (UI/UX 介面設計規範) + Slack (雙向即時通知)
* **結構化資料庫 (Database)：** TiDB (MySQL 相容分散式資料庫，支援 TiDB Cloud Starter 5G 免費 / 本地 TiUP)
* **快取與任務佇列 (Cache & Queue)：** Redis (Sentinel 哨兵高可用 3 節點架構)
* **AI 決策與生成：** Gemini API
* **CI (持續整合)：** GitHub Actions
* **CD (持續部署)：** ArgoCD (Pull-based GitOps)
* **機密與金鑰管理 (Secrets Management)：** Infisical (統一管理 API Keys、Token 與 License)
* **本地開發與容器引擎 (Local Runtime)：** OrbStack (輕量原生 Docker & Kubernetes 引擎)
* **網域與入口路由 (Domain & Edge Routing)：** Cloudflare (主網域: azurlane.uk) + Cloudflare Tunnel (安全加密穿透)
* **檔案與物件儲存 (Object Storage)：** Cloudflare R2 (S3 相容協定、0 元流量出口費、10GB 免費儲存)
* **監控與可觀測性 (Observability)：** New Relic (Infrastructure Agent + APM)

## 2. 標準自動化工作流程 (4 階段)

### 階段一：需求解析與雙向溝通 (PM Phase)
1. **觸發（忽略 `Backlog` 草案）：** `Backlog` 狀態保留給使用者撰寫需求草案，Go Orchestrator 與 Antigravity **一律不監聽、不排入佇列、不回覆**（包含在 `Backlog` 建立 Ticket、編輯內容或留言），避免浪費 Token。當使用者於 `Todo` 直接開單、將草案**從 `Backlog` 拉至 `Todo`**，或於 `Todo`／`In Progress`／`In Review` 回覆留言時，Linear 發送 Webhook (`Issue` / `Comment`) 至 Go Orchestrator 觸發流程。
2. **非同步路由（零免費 LLM 消耗）：** Go 接收後於 `<1s` 回覆 HTTP 200，驗證簽章與防自回迴圈後，推入 Redis Sentinel 佇列（`PM_REVIEW_MODE=queue`，將免費模型額度 100% 保留給 `go-chat` 聊天室）。
3. **Antigravity 規格審查與討論：** Antigravity 自動排程領單，**強制先讀取 `.agents/skills/storing-game-rules/SKILL.md` 遊戲規則聖經與真實專案程式碼**，與使用者在 Linear 多輪討論；若新需求與既定規則衝突須主動提出確認，定案規則須同步更新回 `storing-game-rules/SKILL.md`（若影響玩家玩法亦須同步更新 `player-guide/` 玩家指南）。
4. **回饋：** 規格定案後提示推進至 `In Progress` 進入自動開發。

### 階段二：AI 自動開發 (Development Phase)
1. **觸發：** Linear 狀態變更為 `In Progress`。
2. **開發實作：** Go Orchestrator 呼叫本地端 Agent (Antigravity) 生成 Go/PHP 業務程式碼。
3. **版本控制：** 自動建立 `feature/*` 分支，提交 Commit，並透過 GitHub API 發起 Pull Request (PR)。

### 階段三：持續整合與打包 (CI Phase)
1. **單元測試：** GitHub Actions 攔截 PR，執行程式碼掃描與 Unit Test。
2. **打包映像檔：** PR 合併至 `main` 後，GitHub Actions 執行 `docker build` 並推送至 Registry (Tag 為 Git Commit Hash)。
3. **更新配置：** GitHub Actions 自動修改 K8s Manifest Repo 中 UAT 站點的 Image Tag。

### 階段四：GitOps 部署與可觀測性監控 (CD & Observability Phase)
1. **Pull-based 部署：** 位於 EKS / 本地 K8s 內的 ArgoCD 偵測到 Manifest Repo 更新，主動拉取並部署至 UAT。
2. **驗收通知：** 部署完成後，Go Orchestrator 自動將 Linear 狀態改為 `In Review`。
3. **上線：** 人工驗收後，將 Manifest Repo 的 Production Image Tag 更新，ArgoCD 自動同步至正式環境。
4. **系統監控：** 部署後，由 **New Relic** 全面接管監控。
   - **Infrastructure Agent：** 負責底層 EKS / 本地 K8s 節點的 CPU/RAM/Network 監控。
   - **APM (Application Performance Monitoring)：** 嵌入至 Go/PHP 容器內，追蹤 API 響應時間與慢查詢 SQL。
   - **異常告警：** 若 New Relic 偵測到部屬後錯誤率飆高，觸發 Slack 告警，並可聯動回退機制。

---

# Agent 開發技能守則

在執行任何程式碼編寫、重構或建立 PR 時，請嚴格遵守以下開發規範：

## 1. Go Orchestrator 開發守則
* **Webhook 高併發原則：** 所有對外的 Webhook API Handler (如接收 Linear 請求) 必須在 1 秒內回覆 HTTP 200。禁止在主執行緒中阻塞等待 LLM 回應。必須使用 Goroutines 或 Channel 進行非同步處理。
* **介面隔離 (Interface Segregation)：** 第三方 API 呼叫 (Linear API, GitHub API, Gemini API, R2/S3 API) 必須封裝為 Interface，確保底層實作可隨時抽換。
* **依賴注入：** 主程式初始化時需將 Config 與 API Client 注入至對應的 Service 中。

## 2. CI/CD 與基礎設施守則
* **容器化與本機零污染標準 (Container-First)：**
  - 維持宿主機 (macOS) 乾淨，**禁止在宿主機直接安裝語言執行環境**（Go、PHP/Swoole、Node.js、k6、cloudflared 等皆統一在 OrbStack Container / K8s Pod 內執行）。
  - 所有新服務必須附帶輕量化的 `Dockerfile` (優先採用 Alpine Linux base image，並實作 Multi-stage build) 與開發用熱重載設定（Go `air` / Laravel Octane Swoole）。
* **GitHub 組織與多倉庫規劃 (Organization: `https://github.com/azurlanebob`，全倉庫預設為 `Public` 作品集公開模式)：**
  - **公開倉庫安全鐵則：** 因所有倉庫皆為 `Public`，嚴禁提交任何明文密鑰、`.env`、Tunnel Credentials JSON 或私有憑證；所有機密一律由 Infisical 注入，並於各 Repo 確實維護 `.gitignore`。
  - `azurlanebob/.github`：組織首頁門面 (`profile/README.md`) 與共用 CI/PR 範本。
  - `azurlanebob/docs`：系統架構、ADR、OpenAPI 3.1 規格契約、Contract Tests、k6 壓測與 AI 規範（部署至 `https://docs.azurlane.uk`）。
  - `azurlanebob/laravel-api`：Laravel + Swoole 核心業務 API，並於內部以獨立模組（如 `app/Modules/ChatHotPath/`）實作熱點 PHP 版（不另拆 Repo）。
  - `azurlanebob/go-orchestrator`：Go AI Orchestrator（Linear Webhook / Gemini / GitHub 自動化）。
  - `azurlanebob/go-chat`：Go WebSocket Gateway，並共用同專案內的 TiDB/Redis 倉儲層實作熱點 Go 版。
  - `azurlanebob/vue-web`：Vue 3 SPA 前端（串接 Cloudflare Pages）。
  - `azurlanebob/manifests`：純 K8s YAML 部署配置倉庫（ArgoCD 唯一監控來源，與應用程式碼完全分離）。
* **配置外置與機密安全 (Infisical)：** AI 的 System Prompts、API Keys（Gemini, Linear, GitHub, Slack）、Cloudflare R2 憑證、New Relic License Key 等變動配置與機密，嚴禁 Hardcode 於原始碼中。必須透過 **Infisical** 集中管理，並以環境變數 (ENV) 注入。
* **檔案儲存標準 (Cloudflare R2)：** 所有檔案上傳與物件儲存模組必須依循 S3 API 標準介面進行封裝，直接透過 S3 Client 與 Cloudflare R2 串接，不依賴本地容器檔案系統。
* **網域與前後端路由規範 (azurlane.uk — 嚴守單層子網域以享有 Cloudflare 免費 SSL)：**
  - **禁止多層子網域**（如 `api.uat.azurlane.uk` 需付費 ACM）；UAT 環境一律使用連字號 `-uat` 單層子網域。
  - **Production (`azurlane-prod`)**：
    - 前端應用 (Vue SPA / Cloudflare Pages)：`https://app.azurlane.uk` 或 `https://azurlane.uk`
    - 後端 API (Go / Laravel Swoole)：`https://api.azurlane.uk`
    - 即時通訊 WebSocket (Go Chat Gateway)：`wss://ws.azurlane.uk`
    - Webhook 接收點 (Linear / GitHub)：`https://webhook.azurlane.uk`
  - **UAT 預發環境 (`azurlane-uat`，CI 自動部署)**：
    - 前端預覽：`https://app-uat.azurlane.uk`
    - 後端 API：`https://api-uat.azurlane.uk`
    - 即時通訊 WebSocket：`wss://ws-uat.azurlane.uk`
    - Webhook 測試接收點：`https://webhook-uat.azurlane.uk`
  - **共用文件與管理介面**：
    - 架構與 API 文件站 (Cloudflare Pages)：`https://docs.azurlane.uk`
    - ArgoCD GitOps 儀表板 (建議啟用 Cloudflare Access)：`https://argocd.azurlane.uk`
* **環境晉升規範 (UAT ➔ Production)：**
  - Merge 至 `main` 僅由 CI 自動更新 `azurlanebob/manifests` 的 `apps/overlays/uat/`；**禁止 CI 直接異動 Production**。
  - 正式上線必須在 UAT 驗收完成後，透過人工審查 PR 將同一個已驗證的 Commit Hash Image Tag 晉升至 `apps/overlays/prod/`。
* **即時通訊與聊天資料存取規範：**
  - **跨節點廣播與熱快取：** WebSocket 服務必須為無狀態水平擴充設計，跨 Pod 廣播透過 Redis Sentinel Pub/Sub；各房間最新訊息優先讀取 Redis 熱快取。
  - **歷史訊息查詢：** 嚴禁使用 `OFFSET` 深分頁，必須以 `(room_id, message_id)` 搭配 Snowflake ID / ULID 進行游標分頁 (Cursor Pagination) 查詢 TiDB。
  - **全文搜尋 (選配)：** 若啟用 Meilisearch 進行對話關鍵字搜尋，必須透過背景非同步佇列同步，嚴禁阻塞即時發訊主路徑，且不得以搜尋引擎作為唯一主資料庫。
* **GitHub Actions 與語意化版號規範（SemVer 2.0.0 + Conventional Commits）：**
  - 所有的 CI 流程必須寫在 `.github/workflows/` 下，且必須包含 `test` 與 `build` 兩個相互依賴的 Job（`laravel-api` 跑 `php artisan test`、`go-chat`/`go-orchestrator` 跑 `go test -v -race -cover ./...`、`vue-web` 跑 `vue-tsc --noEmit` + `vitest run`）。
  - 所有 Commit 必須遵守 **Conventional Commits**（`feat:`、`fix:`、`test:`、`ci:`、`refactor:`、`docs:`，重大不相容變更附 `BREAKING CHANGE:` 或 `!:`）。
  - 合併至 `main` 且 CI 測試通過後，GitHub Actions 自動依 **Semantic Versioning 2.0.0（SemVer，`vMAJOR.MINOR.PATCH`）** 計算下一版號（首版 `v0.1.0`；`BREAKING CHANGE`/`!:` 升 MAJOR、`feat:` 升 MINOR、`fix:`/`test:`/`ci:` 等升 PATCH），自動在 `main` 打上 Annotated Git Tag、建立 GitHub Release（含自動產生 Release Notes），並為後端 GHCR Docker Image 同時標記 Commit SHA 與 `vX.Y.Z`。

## 3. 監控與日誌守則 (New Relic)
* **Log 格式化：** 所有服務輸出的 Log 必須是結構化的 JSON 格式，以利 New Relic 攝取與分析。
* **APM 追蹤：** 核心 HTTP Handler 與 Database 查詢，必須整合 New Relic APM Agent 進行 Tracing 埋點。

## 4. Taleweaving 遊戲世界觀與核心規則守則 (Mandatory)
* **唯一權威規則來源：** 所有與 **Taleweaving** 遊戲功能相關的新需求討論、Linear 規格審查與程式碼實作，**開始前必須先讀取 `.agents/skills/storing-game-rules/SKILL.md`**。
* **不可違背的核心不變量（除非經明確討論修訂）：**
  1. **無狀態多題材引擎（`WorldPack` & `world_id`）**：核心敘事引擎（`go-chat`）無狀態且題材無關，所有世界觀守門詞、曆法、貨幣、種族、職業基準表、創角政策與生圖基底外置於 `worlds`（`WorldPack` + Redis 快取），方便未來零改碼擴充星際戰艦／科幻／現代世界。
  2. **身份卡定案鎖死、雙軌創角、純故事驅動、只增不刪**：創角提供「白名單快速模式（無名旅人、動態讀取 `WorldPack.races`）」與「可展開進階自然語言描述（含「自創種族」強迫填寫進階內容；未指定或無法辨識種族一律預設人類；合規且非過度個人化之新奇幻種族於確認建立後冪等寫入 `worlds.races`；AI 由 `go-chat` 轉譯＋`laravel-api` Layer 1 守門與 `preview_token` 防繞過；LLM 全斷不做簡化降級；起始戰鬥兵器依凡品上限降級，高價值傳家寶／紀念物保留實體估值不降級；起始金錢不設上限；自取本名記於個人卡但對所有 NPC 100% 隱藏）」，必選起始星歷時間與年齡；定案後公開外觀裝備與過往紀錄嚴格唯讀鎖死，所有異動純由故事驅動並壓星歷時間（禁止將他人 NPC／身體裸露詞抽入 `titles`/`items`，自報姓名不再鏡像寫入 `titles`），矛盾項加 `suspected` 灰階標記；身份卡與 `npc_character_knowledge` 及實體行囊屬解耦設計，針對 `status === 'suspected'` 條目開放玩家自主裁決「保留（轉 `confirmed`，不改動 NPC 記憶）」或「刪除誤判（真實刪卡並精準連帶清理對應誤判 `suspicion`/`is_suspected` 紀錄）」，「身份與經歷」（`names`/`origins`/`titles`/`skills`/`passives`/`items`）現行 `confirmed` 條目亦開放二次確認刪除誤判，而 `visible_equipment` 之 `confirmed` 與全欄位 `historical` 仍嚴格鎖死（`403`）。
  3. **NPC 獨立認知網＋單一世界時空軌跡＋7 維度性格＋外顯影響力三軸＋體型結構化落庫＋故事關係自由初始化＋外顯／內在雙軌分離＋生物隔離＋時辰輪替＋`actor_avatars` 寫實人像時間軸**：**廢除共用預設 NPC 特例**，全服 NPC 皆為單一真實時間線個體，每位 NPC 於各星歷時間點 `T` 所在場景與同行狀態皆須 Append-Only 寫入時間軸（`<= T` 因果判定在場，跟 A 旅行期間同時間不會在原據點被 B 遇見）；NPC 第一眼僅見公開外觀（不含未得知名字與真實年齡；側欄嚴禁曝光隱藏職業、7 維度與三軸影響力／好感度數值、`surface_persona`、`internal_thought`、`inner_motivation`、`persona_prompt`、錢包背包及未得知姓名）；採 7 維度性格＋外顯面具（`directness < 40`）＋85%/15% 異常經歷＋檔案層 `outward_demeanor`/`inner_motivation` 與回合層雙軌分離（1-on-1 與群戲皆走結構化 JSON 先分離 `action`/`dialogue` 與私密 `internal_thought`，後端留 1–3 輪並與外在表現一併回餵 AI、前端與故事書 100% 隱藏）；故事新登場之親人／摯友／世仇等專屬劇情 NPC 開放依脈絡初始化關係定位與初始好感（不再強迫從 0 刷起，仍嚴守無關 NPC 資訊隔離）；支援**外顯影響力三軸（`allure` 感官風采 ＋ `presence` 氣場威望 ＋ `threat` 威脅度，獨立於 7 維度並依天氣／地點情境修正，嚴守 `presence`/`threat` 認知隔離與 Layer 1 物品守恆；`WorldRace` 與 `npcs` 補齊 `size_tier`/`body_type`/`gender`/三軸基底落庫並由 Go 後端確定性計算回合威脅差；不設好感度逐步解鎖鎖死門檻，開放成年 `sentient` 角色成人描寫並依 `directness`/`extroversion`/`suspicion` 等 NPC 性格決定外顯尺度與主動肢體接觸，異性（男⇄女）套用 `allure` 吸引加成、同性不加成走一般規則；`threat` 採雙向差值結合目標 `courage` 提高索物與逼供吐實機率，公然高威脅強索於高警備區或對強者將觸發反抗、衛兵介入與惡名紀錄；動物 `creature` 與未成年角色跳過成人曖昧，但動物／野獸／龍／古龍依體型物種參與物理 `threat`，玩家唯讀卡僅呈現零出戲敘事氣質標籤、不外露公式與數字）**；支援確認式動態建檔（`BOB-59` 廢除對話中靜默自動建檔，改為偵測後暫停回合彈出生成視窗＋發言工具列 `＋ 生成 NPC` 按鈕；種族與性別建檔鎖死、不覆蓋 LLM 空白生角、指代消歧＋綁定既有 NPC 追加 `aliases` 防重跳窗、解耦 `sentient`/`can_speak` 與非人形奇幻外觀避免動物關鍵字誤殺與強塞人形服飾、禁 `無名旅人`／`旅人` 保留詞改以「疑似…」場景推論稱呼＋自動口語別名 `aliases`、獨立「是否已認識／知道名字」選項配合 `npc_identity` 隔離、點擊側欄開啟詳情並對本人建立之 NPC 開放最小影響編修與重產立繪且禁止刪除、口頭提及不在場 NPC 禁瞬移＋全服真名不可重複防分身、初登場明示 `NPC ↔ NPC` 雙向 `npc_relation` `<= T` 建檔相識並嚴守私人記憶／即時行蹤／幻覺反向寫入隔離）、群體漸進展開與非智慧動物 `creature`（進場給野獸／狗／馬種族、`playable: false`、後端可保留極簡動物本能動機、前台強制第三人稱純外部感官觀察且禁止第一人稱／心理戲、可互動與視角代寫但強制收斂為 `action_only`）；區分 `anchored_resident`／`companion`／`transient`（`BOB-47` 定案：廢除同場景固定超時蒸發，改為情境驅動離場並必附當輪旁白交代與 `[Not Present]` 防幽靈硬約束；未深交過客連續 5 輪無人理會才自離且純旁白不列入計數；若 NPC 自己換去其他場景則不在原場景任何列表看到；側欄採「在場互動中 Focus 上限 6 人 ➔ 同場其他人物折疊區＋搜尋/`@` 拉回 ➔ 本場景剛離場變淡最多 5 位」三層呈現）；全站 NPC 與玩家角色統一採 **ComfyUI 寫實攝影風全身立繪**（動物採寫實動物攝影）並存於 Cloudflare R2 走單一 `actor_avatars` Append-Only 星歷時間軸與 `<= T` 因果隔離（遊玩頁立繪 Lightbox 統一僅顯示 `<= T` 最新單張當前外觀、無下方選圖列；玩家創角與劇情換裝驅動、享高排隊優先權）；支援 `BOB-48` NPC 劇情動態取名／改名（`npc_identity` `<= T` ＋ `witness_character_ids` 雙重隔離，保留原稱 `aliases`、套用世界觀守門且舊訊息維持當時稱呼）、外觀摘要時間軸（`npc_appearance` `<= T` 即時覆蓋側欄文字、與生圖解耦並軌）及 `SanitizeImmutableSeedPrompt` 淨化不可變先天身體基底（禁止寫入髮色髮長／後天傷疤紋身／衣物／裸露／一次性姿勢，改歸 `<= T` 可變外觀時間軸與 `appearance_delta`）。
  4. **三層式編舞導演、雙欄複合發言視窗、室內／外子地點隔離、獨立 NPC 動作條與星歷物件時間軸**：Layer 2 GM/編舞（`DecisionClassifier`＋Gemini Decision 2 嚴格 Enum 鎖死、0-NPC `narrator_only`/`no_reply` 雙模式、複合多段輸入語境自動沉默判定、群戰插話與沉默觀察、輕中度肢體挑釁快篩護欄與受擊即時物理反應、Decision 2 動態回合耗時估算 `0/1/3/5/15/30` 分＋全訊息每 3 則 +1 分兜底）➔ Layer 1 硬邏輯與因果守門（含 `BOB-41`/`BOB-60` Phase 2「保留原輸入＋系統事實為準」確定性戰鬥結算與 `active_combat` 交戰綁定／脫離檢定）➔ Layer 3 混合雙軌演出（公開 `scene_beats`＋涉密分組防串味；NPC `action`＋`dialogue` 拆為靠左低調具名之獨立動作條（剝除 `*...*`）＋純台詞氣泡）➔ Layer 4 非同步；移除獨立右側欄改為雙欄舞台，將天氣（全 13 種）／時間／曆法／時辰／移動快選與統一英文 `/` 指令（`/narrator`、`/action`、`/me`、`/gm`、`/silent`、`/weather`、`/time`、`/calendar`、`/period`、`/move`，暫存後統一送出）及 `＋ 生成 NPC`／`＋ 生成場景`（附 `?` 說明與全鍵盤操作）整合進發言視窗，支援純鍵盤混寫主角／旁白／替 NPC 代言（預設 `Enter` 換行、視角膠囊與 `Alt+數字` 支援智慧前綴鎖定／替換／插入）／`@` 即時篩選與 `/gm` 幕後指令並依段落拆存（前端與故事書無痕呈現）；偵測到需新建 NPC 與場景時改為暫停回合依序彈窗（「先 NPC ➔ 再場景」，附待確認進度，任一步取消不自動生成）；嚴格區分室內據點與門口／馬廄等子空間（取消 `LocationsMatch` 鬆散子字串包含）。支援同地點線上多玩家（含同帳號多角）於 `<= 60` 分鐘星歷差內可視相遇：未經同意前互不影響各自星歷時間線且對話不可見；點擊頭像發出敲門邀請，須獲得目標或既有對話小圈全體成員一致同意後，才觸發向前對齊 `T_sync = max(T_members)`、同步推進時間、顯示加入旁白與代入敲門話並展開真人對話（NPC 預設 `silent_observe`），離開或大跳轉無需同意僅切離發起者。`locations`＋世界物件（`world_entity_states`）＋場景天氣（`location_weather` 含持續星歷區間與結束時間綁定）＋場景實景圖（`location_visuals`）採星歷 Append-Only、**先到先得**、較晚時間可重建與 `<= T` 隔離（含 NPC 生死／壽限因果保護與惰性目標重算、嚴禁覆寫主表），較早時間企圖破壞未來既定歷史前提時，觸發**世界規則自然阻擋**（沉浸反制、不跳技術報錯）。
  5. **多幣別經濟、世界一致性 3 原則、共創物品「曾經存在過」守恆、物品自主命運與獨立觀察者故事書**：流通貨幣採多幣別 `wallets (BIGINT)`（一餐 = 10 銅幣、百進位，支援多王國幣制與無貨幣世界），金塊（`gold_bar`）與裝備走 `item_templates` / `inventories`（預留未來裝備數值）；移除交易彈窗，全純文字 ACID 結算（守「世界一致性 3 原則」：禁跨時代違禁品、防對既成共享 NPC 的 Prompt Injection 盜轉、創角戰鬥兵器維持凡品上限；對新登場專屬劇情 NPC 如臨終親人之合理贈與／遺產／傳家寶依劇情放行不設防作弊攔截，失敗轉旁白）；替共享 NPC 寫出合規物品交付時以「曾經存在過」為基準——曾有而後送出則不可再重複索取，從未有過則配合劇情鑄造並記錄交出時間與對象，後續他角追問依 NPC 7 維度性格決定是否透露。可追蹤物品採方案 A 分批獨立留存與全歷程 Append 寫入，離手後記錄具體地點（`location_id`）、放置狀態（`on_ground`/`hidden` 等）與星歷時間，採離場惰性命運推演（結合重疊天氣劣化至下限 `15`、治安良好收管、治安差被真實小偷 NPC 搶走並保養或熔毀終結，提供唯讀履歷與地點編年史 API）。「角色故事書（冒險回憶錄）」為獨立於遊玩頁的觀察者維度小說圖書館（角色遊戲內不可看，玩家可閱覽全角色／NPC 故事書，隱藏 `internal_thought`；`BOB-56` 定案固定尺寸動態翻頁、方案 A 閱讀字體、純年月日呈現、免總頁數角落頁碼與點擊捲頁摺角、卷首目錄與章節直接跳頁、雙軌雲端 LWW 同步書籤與四層書庫排序）。
  6. **3D 世界座標、載具雙軌、`+50%` 快衝、建築外殼／商號時代解耦與 `<= T` 輿圖**：世界為無限 3D 平面（`1 單位 = 1 公尺`，TiDB 採 3D AABB ＋ `(chunk_x, chunk_y)` 複合索引、移除 `uq_locations_world_name`、`1F`/`2F` 採獨立 `location_id` 與 `Z` 軸隔離、5 級場景尺度與「主名＋副標」）；場景生成採確認視窗 4 選項（確認建場前往／綁定既有場景寫入別名／略過填寫直接以預設建立／留原地不生成）並提供酒館／皇宮／森林／山區／大海等直覺尺度選項，大域自然地貌（森林／山區／大海等）於古羊皮紙輿圖繪製範圍浮水印底圖並先建立外圍小區域、其餘留白，日後他人於浮水印範圍內建場自動繼承地貌脈絡（若明確發現小湖或遺跡則融合生成複合場景），左側章節卡片亦支援點擊檢視詳情與本人最小影響編修並重產實景圖；模糊大區域不生單一巨景而落入外圍分區，長距離移動落點若為空白亦先彈窗確認；非活體載具走 `inventories (category='vehicle')`、活體坐騎維持 `creature` NPC（建檔時依品種基準賦予 `±10%` 個體速度浮動）並支援 `+50%` 快衝（預設跑滿上限、馬車上限 75%、冷卻 `1` 星歷日且寫入時間軸隔離）與含途中歇腳／夜間紮營過夜之耗時計算；同區相見同意後依距離／速度算會合時間同步 `T_sync`（旁白零數字），遠距 `/move` 彈出行程確認卡；建築具真實誕生年且落成後無自然老化、建造以 `1 季 = 90 天` 為單位，並採「物理外殼 ＋ Append-Only 商號時代（Era，換業態整備期 `3–7 天`）」雙層解耦，世界輿圖與 `map_icon` 採全服 `<= T` 動態投影並以零出戲羊皮紙羅盤／輿圖呈現。
  7. **11+ 語系原生直出、非同步英語基準補譯、專有名詞鎖定與混合算力備援**：支援 11 語系（預設 `en`，擴充新語系免改 DB），全 11 語系採**玩家原生語系直接進入 AI 理解與同語系直出生成**（廢除雙次同期轉譯），存原文＋由 Layer 4 非同步補譯英文基準版＋持久翻譯快取（雲端冷卻／Ollama 忙碌時不搶本地 VRAM、待切換或異語系按需補譯；同語系讀者零等待且僅對譯文顯示「檢視原文」；隱藏 `internal_thought`／`npc_memory` 可維持英文或跟隨主語系）；NPC 採 `canonical_name` ＋ `translations` 單一真源，非同步／跨語系翻譯注入「無劇透專有名詞鎖定表」（NPC、地點、可見物件與已揭露稱呼，嚴禁意譯／二次音譯或洩漏未公開玩家本名；未知自創人名採穩定音譯並於公開／建檔後固定）。文字推論（含 GM 與 NPC）採 `Groq → OpenRouter → 選配雲端 → Win11 Ollama qwen3:14b` 自動備援（含雲端安全拒絕語 Refusal 自動轉降級 Ollama；單次 `120–150s`、搶鎖＋推論總上限 `180s` 與 `turn.status` 護欄）；產圖採 `ComfyUI → Cloudflare Workers AI` 降級；Redis 分散式單工鎖＋雙向顯存卸載（`keep_alive: 0` ⇄ `/free`）管理 16GB VRAM；`llm_logs` 保留 7 天。
  8. **深度沉浸式 UI 原則（零出戲）與專屬人機同源 Admin 時空切片除錯後台（`BOB-53`）**：玩家介面嚴禁出現程式／工程術語（如 `offset`、`Append-Only`、`scene.update`、`WSS`、負數年份）；曆法與紀年一律以世界觀敘事表達（例如 `奧瑞恩建國前 100 年`、`奧瑞恩曆 100 年`、`星歷前 400 年`）；玩家本人左側欄之戰鬥與精力狀態（生命／傷勢、體力、精神，`BOB-41`/`BOB-60` Phase 2）採「敘事狀態詞＋數值條」雙軌顯示以利撤退判斷（僅本人可見、對話與回憶錄仍嚴守零數字）；世界狀態與 `location_visuals` 僅於 `.scene-banner` / `.chapter-card` 採「預設靜默、有變動或可見物件才呈現」；回合等待顯示沉浸式 SVG/CSS 動圖與 11 語系零出戲文案並鎖定衝突操作（`200s` 保底解鎖）。獨立 `/admin` 時空切片觀測後台（置頂跟隨角色視角／事件刻度軸／全知總覽三模式、左 `<= T` 生效快照 vs 右全時間軸過去綠標／未來琥珀虛線隔離同屏對照、星歷／現實寫入雙排序切換；首發智慧 NPC 與獸類／坐騎／怪物全透視，含完整自然壽命／生死進度尺、精確能力與 7 維性格數字、人際評價網、認知、跨角對話、錢包與歷史曾持有道具流向，模組化預留道具／怪物生態擴充）與玩家頁徹底隔離，透過統一長效認證（`BOB-57`：登入時以 Google JWKS 真實驗簽換發自家 14 天滑動／30 天上限 HS256 JWT＋`.azurlane.uk` HttpOnly Cookie＋Redis DB 1 即時撤銷黑名單，動態比對 `ADMIN_ALLOWED_EMAILS`）＋ Agent 專用 `ADMIN_DEBUG_API_KEY`（皆由 Infisical 注入）共用同一套後端切片 API 確保人機 Debug 資料 100% 同源一致。
  9. **種族體格、能力值、封頂 25 年成長期與先／後天外觀分層（`BOB-39`）**：`WorldRace` 外置身高／體重／4 基礎能力（`strength`/`constitution`/`agility`/`magic`，總自然量表 `0–120`、創角種族初始上限 `95`）與強制種族生圖特徵（`mandatory_visual_traits_en`，含龍裔尾巴）及膚色色碼區間（含動物壽命與死亡時間）；每個種族取 `min(25, 20% 自然壽命)` 為成長期，最遲 25 歲身高固定；基礎能力連動 `BOB-41` 體力／精神與衍生技能檢定，後天訓練依各自基礎值 `±20%` 獨立儲存並壓星歷時間軸 `<= T`（自然上限 `120`），突破 `120` 上限需靠外部 Buff／銘文等；介面不顯示精確身高體重與能力數字（靜態規則轉敘事文字）；NPC 與玩家角色採「不可變先天五官骨相＋膚色色碼＋胎記」與「`<= T` 可變時間軸（髮色／髮長／髮型／鬍鬚／後天傷疤／紋身）」，並支援 AI 自訂延伸特徵描述（經 Layer 1 守門不污染全域枚舉）。
  10. **NPC 第 7 維度廉潔守信（`integrity`）、人際主觀評價網、三層短期目標＋4 大自我意識、自主離場與旅伴分頭速度軌跡結算（`BOB-54`）**：性格擴充為 7 維度（新增 `integrity` 廉潔守信度 `0–100`），主表天生底色不變，互動與金流結算依對象 `affinity`/`trust` 套用偏心修正（實現對外人鐵公雞、對摯友自掏腰包墊錢）；關係網支援 `NPC ➔ 角色` 與 `NPC ➔ NPC` 之 `affinity`、`trust` 分離與主觀評價 `evaluation_summary`；建立 100% 後端隱藏之三層目標（`life_goal` ＋ 登場必填 `current_activity` ＋ 強制物理標的定錨之 `short_term_agenda`／`pending_hook`）與 4 大當下自我意識（手邊動作連續進度 `activity_state`、時辰×天氣×場域作息生活意識、性格耐心節奏與主動反提議權、自身持有道具與手頭寬裕度認知）；Layer 3 支援 NPC 自主道別退場，隨行區分「任務完成即道別解散之 `quest_companion`」與「常駐貼身之 `bonded_companion`」；分頭辦事依 `BOB-37` 3D 距離與移動速度寫入三段式時間軸軌跡（辦事期間其他玩家進店真實可見、逾 3 小時未赴約回歸日常，左側底部以方案 B 獨立顯示變淡旅伴小卡），並由 Layer 1 確定性執行 6 種人性化墊錢／討債／暗記人情／找零／偷 A 報假帳或明扣跑腿費結算。
  11. **七元素＋死靈相剋連鎖、武技熟練度壓制、材質尺寸與部位限制、硬殼鎧甲／耐久正比／震傷失血永久斷肢、隊友殘局救援、銘文盧恩飾品藥草與 `/admin` 數值魔物後台（`BOB-61`）**：建立七大基礎元素（水／風／火／土／金／光／暗，嚴守 `光 ≠ 火`、`暗 ≠ 死靈`）＋衍生屬性（冰／雷／熔岩／毒瘴／砂晶／**死靈**）之直接相剋與環境物理連鎖（如淋雨鐵甲遇雷導電穿甲、冰凍接重錘脆裂破甲、無血肉構造體免疫死靈與毒）；普通裝備不加最大血量（`Max HP`/`Stamina`/`Spirit`［即法力上限］由有效四維決定；本人左側顯示三狀態數字條與傷勢標籤，8 大武技熟練度 `0–100` `<= T` 則顯示境界詞不外露數字），高武技熟練度壓制對手閃躲與招架，並實作**失血過多（`<30%`/`<15%` HP）與精神不濟（可用精神低於原始上限 `30%`/`15%`）雙軌相乘降命中（保底 `0.40x`）**及連動 NPC `suspicion` 警戒心之**伏擊系統**（成功必中並觸發致命大失血）；玩家角色血量歸零／大失血休克時，若獨行、團滅或遭膽小同行者拋棄則**單一時間線永久死亡（Permadeath）**並掉落全身裝備於現場地面，若有在場隊友 NPC 則由 Layer 1 執行**殘局快速演算**，獲勝或背負突圍並及時止血後自動移送**最近城鎮昏迷 `2–7 星歷日` 甦醒**（保留斷肢傷疤與受損耐久並連動旅伴墊付醫藥費）；材質依稀有度定價（錫作鍊金器皿與合煉青銅、銅、青銅、鐵易生鏽阻魔、鋼、銀對死靈特攻且銘文 `1.35x`、純金永不生鏽高氣場且銘文 `1.60x`、秘銀重量減半耐久 `2.5x` 永不生鏽且銘文 `2.00x`＋**精神扣減減半 `0.5x`**，含木材與皮革織物）；穿戴部位拆為 `main_hand`/`off_hand`/頭/胸腹/手臂/腿/披風與**不限數量之 `accessory` 飾品（具① 金銀秘銀銘文盧恩載體、② 提升 `presence`/`allure` 與身份信物及露白風險、③ 消耗耐久保命護符、④ 輕便濃縮盤纏 4 大功能）**；防具以 `armor_fit_profile` 嚴禁跨版型混穿（人類穿不了龍人含尾孔裝備），武器與盾牌皆設 `req_strength` 力量門檻（獸人／龍人級超大重武攻速慢耗體高，但壓過低防鎧甲時大幅削減鎧甲耐久）；`inventories` 採 `durability_current / durability_max`（離場自然風化保底 `15%`，戰鬥反震與破甲可扣至 `0` 斷裂／破甲），武器與魔法威力嚴格與當前耐久 `%` 成正比；重鎧甲採**硬殼保護**（耐久 `> 0` 未破甲前刀劍不扣血不流血，戰錘巨量破甲並穿透造成瘀血震傷；皮布甲直接傷肉；龍人等天生基礎防禦不與鎧甲相加但於破甲後接力保底）；支援雙軌三級出血與**四肢永久斷肢**（無硬殼保護下重斬斷手即致命大失血且對應手武器／盾牌強制掉落地面 `on_ground`；**光魔法僅能癒合傷口止血，斷肢永遠長不回亦接不回**，永久同步 `<= T` 外觀與立繪，僅能裝義肢），嚴守「保留原輸入＋系統事實為準」；**銘文**固定扣 `Max Spirit`（超載自動 `inactive_overload` 不生效）換取提高物理／魔法係數、最大耐久、敏捷、體質力量或降低力量要求，**盧恩**零精神代價直接疊加但極稀有天價；涵蓋五大類藥草鍊金與世界魔物五大構造，並於 `/admin` 採 `combat_balance_policy` + `item_templates` + `monster_templates` 供真人管理員動態調整（僅套用後續新回合，不回溯篡改歷史）。
* **規則同步義務（含玩家指南與 NotebookLM）：** 若討論新需求時發現與既有規則衝突，**必須先提出討論**；凡討論定案的新增或變更規則，**必須同步更新 `.agents/skills/storing-game-rules/SKILL.md`**，且凡涉及玩家可見玩法、指令或體驗變動時，**必須一併同步更新 `player-guide/` 對應白話玩家指南與範例**，推送至 `azurlanebob/docs` 並提醒使用者於 NotebookLM 刷新該章節來源。

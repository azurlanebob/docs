# ADR-0002: 80/20 雙語言微服務分工與熱點雙引擎壓測對照

- **狀態**：Accepted
- **日期**：2026-12-16

## 背景 (Context)

專案需同時展現：
1. **Laravel + Swoole (Octane)** 企業級核心業務開發能力。
2. **Go** 處理高併發長連線與 **Spec-Driven Vibe Coding** 的落地效率。

若將所有業務 CRUD 都以雙語言重複實作，將導致維護成本倍增並拖慢整體完成度。

## 決策 (Decisions)

### 1. 80% 真實微服務專業分工
- **`azurlanebob/laravel-api` (Laravel + Swoole)**：核心業務中台（會員認證、權限、群組管理、R2 預簽名上傳、排程與業務邏輯）。
- **`azurlanebob/go-orchestrator` (Go)**：AI-Native GitOps 協調器（接收 Linear Webhook、呼叫 Gemini 審查、自動發起 PR）。
- **`azurlanebob/go-chat` (Go)**：WebSocket 即時聊天 Gateway（Goroutines 處理高併發長連線 + Redis Sentinel Pub/Sub）。

### 2. 20% 熱點模組雙引擎壓測對照 (Strangler Pattern Demo)
- 針對高流量熱點 API（聊天室訊息流載入：`GET /v1/rooms/{roomId}/messages` 游標分頁 + Redis 熱快取）：
  - **PHP 版**：置於 `laravel-api` 內部獨立模組（如 `app/Modules/ChatHotPath/`），不額外拆分 Repo。
  - **Go 版**：置於 `go-chat` 內，直接複用同一套 TiDB / Redis 倉儲層。
- 兩者嚴格實作 `specs/openapi.yaml` 相同契約，通過同一套 Contract Tests。
- 在 K8s 內賦予相同 CPU / Memory Limit，透過 `k6` 壓測與 **New Relic APM** 產出客觀效能對照報告，並演練灰度切流。

## 後果 (Consequences)

- **正向**：兼顧開發效率、架構真實性與面試數據說服力，完整重現企業「識別熱點 ➔ 規格驅動重寫 ➔ 壓測驗證 ➔ 無縫切流」的演進路徑。
- **權衡**：熱點 API 的介面異動必須先更新 `specs/openapi.yaml` 並同步驗證雙引擎測試。

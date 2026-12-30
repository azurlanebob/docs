# azurlanebob — AI-Native GitOps & Dual-Engine Microservices Docs

本倉庫為 **azurlanebob** 專案的架構與契約中心（Docs & Specs Hub），集中管理系統架構設計、架構決策紀錄 (ADR)、OpenAPI 3.1 契約、壓測腳本、Taleweaving 玩家指南與 AI Agent 開發規範，透過 VitePress 與 Cloudflare Workers & Pages 部署至 `https://docs.azurlane.uk`。

---

## 系統定位

結合 **AI-Native GitOps 自動化研發流水線** 與 **無狀態多題材多 NPC 動態世界角色扮演聊天室**（`WorldPack` + `world_id` 多租戶架構，預設中世紀奇幻世界 `world_medieval` / Taleweaving）的雲原生微服務架構作品集：

1. **80% 真實微服務分工**：
   - **Laravel + Swoole (Octane)** 負責核心業務中台（會員認證、權限、群組管理、Cloudflare R2 簽名上傳與複雜商業邏輯）。
   - **Go** 負責高併發即時通訊（WebSocket Gateway）與 AI-Native GitOps 協調器（Linear Webhook ➔ Gemini 審查 ➔ GitHub PR 自動化）。
   - **Vue 3 SPA** 部署於 Cloudflare Pages（全球邊緣 CDN）。
2. **20% 熱點雙引擎壓測對照**：
   - 聊天室最高流量的訊息流查詢 API（Redis Sentinel 熱快取 + TiDB 游標分頁）同步以 **Laravel (Swoole)** 與 **Go (Vibe Coding)** 實作，共用本倉庫的 OpenAPI 3.1 契約與 Contract Tests，並透過 `k6` + **New Relic APM** 進行同規格資源壓測對照與無縫切流。

---

## 全景架構圖

```mermaid
flowchart TB
    subgraph Edge["邊緣與前端層 (Cloudflare / azurlane.uk)"]
        User["使用者 / 瀏覽器"]
        Pages["Cloudflare Pages\nVue 3 SPA (app.azurlane.uk)\nDocs Portal (docs.azurlane.uk)"]
        R2[("Cloudflare R2\nS3 物件儲存")]
        User --> Pages
    end

    subgraph GitOps["雙層 GitOps CI/CD"]
        ServiceRepos["Service Repos\nlaravel-api / go-orchestrator / go-chat"]
        GHCR["ghcr.io\nContainer Registry"]
        ManifestRepo["azurlanebob/manifests\nK8s YAML"]
        ServiceRepos -->|"GitHub Actions CI"| GHCR
        ServiceRepos -->|"Update Image Tag"| ManifestRepo
    end

    subgraph K8s["Kubernetes (OrbStack / AWS EKS)"]
        Tunnel["cloudflared Pod\nCloudflare Tunnel"]
        ArgoCD["ArgoCD\nPull-based Sync"]
        InfisicalOp["Infisical Operator\nSecrets Sync"]
        Orch["Go AI Orchestrator\nwebhook.azurlane.uk"]
        Laravel["Laravel + Swoole\napi.azurlane.uk"]
        GoChat["Go WebSocket & Hot-Path\nws.azurlane.uk"]
        Redis[("Redis Sentinel\n3-Node HA")]
        Meili[("Meilisearch (Optional)\nFull-Text Search")]

        Tunnel --> Orch & Laravel & GoChat
        ArgoCD -->|"Reconcile"| ManifestRepo
        InfisicalOp -.->|"K8s Secret"| Orch & Laravel & GoChat
        Orch & Laravel & GoChat --> Redis
        GoChat -.->|"Async Index"| Meili
    end

    TiDB[("TiDB\nDistributed SQL")]
    SaaS["Linear / Figma / Slack / Gemini / New Relic / Infisical"]

    Orch & Laravel & GoChat --> TiDB
    Laravel & GoChat --> R2
    Orch <--> SaaS
```

---

## 倉庫總覽 (`azurlanebob`)

| 倉庫 | 職責 | 對應網址 / 平台 |
| :--- | :--- | :--- |
| [azurlanebob/.github](https://github.com/azurlanebob/.github) | 組織首頁門面與共用範本 | GitHub Org Profile |
| [azurlanebob/docs](https://github.com/azurlanebob/docs) | 架構文件、ADR、OpenAPI 3.1 契約、k6 壓測、AI 規範 | `https://docs.azurlane.uk` |
| [azurlanebob/laravel-api](https://github.com/azurlanebob/laravel-api) | Laravel + Swoole 核心業務 API & 熱點 PHP 版 | `https://api.azurlane.uk` |
| [azurlanebob/go-orchestrator](https://github.com/azurlanebob/go-orchestrator) | Go AI-Native GitOps Orchestrator | `https://webhook.azurlane.uk` |
| [azurlanebob/go-chat](https://github.com/azurlanebob/go-chat) | Go WebSocket Gateway & 熱點 Go 版 | `wss://ws.azurlane.uk` |
| [azurlanebob/vue-web](https://github.com/azurlanebob/vue-web) | Vue 3 SPA 前端應用 | `https://app.azurlane.uk` |
| [azurlanebob/manifests](https://github.com/azurlanebob/manifests) | 純 K8s YAML 部署配置（ArgoCD 唯一監控來源） | `https://argocd.azurlane.uk` |

---

## 目錄結構

```text
.
├── .agents/          # AI Agent 全局規則與 Skills (AGENTS.md + skills/)
├── player-guide/     # Taleweaving 玩家指南（零技術術語白話規則、實戰範例與 NotebookLM 來源）
├── adr/              # Architecture Decision Records (架構決策紀錄，含 ADR-0004 WorldPack 多題材解耦)
├── specs/            # OpenAPI 3.1 契約規格 (前後端與雙語言唯一真相來源)
└── benchmarks/       # k6 容器化壓測腳本與 Laravel Swoole vs Go 效能報告
```

---

## 核心工程守則

- **Container-First（宿主機零污染）**：所有語言執行環境（Go、PHP/Swoole、Node.js、k6、cloudflared）皆於 OrbStack Container / K8s Pod 內執行。
- **Zero Secrets in Git**：本組織倉庫皆為 Public，嚴禁提交任何明文密鑰或 `.env`；統一由 **Infisical** 管理並透過 K8s Operator / CI Action 動態注入。
- **Pull-Based GitOps**：CI 禁止直接執行 `kubectl apply`，所有叢集變更必須經由 `azurlanebob/manifests` 由 ArgoCD 自動拉取同步。

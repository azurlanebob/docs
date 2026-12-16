# ADR-0001: 系統架構、多倉庫 (Polyrepo) 與資料儲存選型

- **狀態**：Accepted
- **日期**：2026-12-16

## 背景 (Context)

本專案同時承擔「雲原生 AI-Native GitOps 研究」與「後端/全端工程師面試作品集」雙重目標，需在零成本本地開發環境（macOS + OrbStack）上完整模擬企業級 AWS EKS 生產架構，並支援高併發即時聊天室與自動化 CI/CD。

## 決策 (Decisions)

### 1. Polyrepo + 獨立 GitOps Manifest Repo
- 將各服務（`laravel-api`、`go-orchestrator`、`go-chat`、`vue-web`）與文件契約（`docs`）、部署配置（`manifests`）拆分為獨立倉庫，統一歸屬於 GitHub Organization `azurlanebob`。
- **理由**：避免 Monorepo 跨服務 CI 觸發複雜度與 GitOps 更新 YAML 造成的 CI 無限迴圈；每個服務保有清晰邊界與獨立 CI 管線。

### 2. Container-First（本機零污染）
- macOS 宿主機僅保留 `OrbStack (docker/kubectl)`、`git`、`gh`；所有語言與工具（Go/Air、PHP/Swoole、Node.js、k6、cloudflared）皆運行於容器或 K8s Pod。

### 3. 聊天室資料存取：TiDB + Redis Sentinel + 選配 Meilisearch
- **主資料庫採用 TiDB**（而非 Elasticsearch）：聊天室核心讀取為 `(room_id, message_id)` 游標分頁區間掃描與高併發寫入，TiDB 具備分散式水平擴充與 MySQL 相容優勢，且 TiDB Cloud Starter 提供 5GB 免費額度。
- **熱快取與跨節點廣播採用 Redis Sentinel（3 節點高可用）**：扛住進房間頻繁載入最新訊息的流量，並透過 Pub/Sub 解決多顆 Go WebSocket Pod 跨節點廣播。
- **全文搜尋引擎（選配）採用 Meilisearch**：未來若需歷史對話中文關鍵字搜尋，透過非同步佇列同步至輕量級 Rust 引擎 Meilisearch，嚴禁作為唯一主庫或阻塞即時發訊路徑。

### 4. 機密與外部憑證管理：Infisical + GitHub App
- 所有 API Key 與憑證集中託管於 Infisical Cloud，透過 Infisical Kubernetes Operator 同步至 K8s Secret。
- 跨倉自動化（CI 更新 `manifests`、Orchestrator 開 PR）採用 Organization GitHub App 換取短期 Token，不綁定個人帳號且嚴格遵守最小權限原則。

## 後果 (Consequences)

- **正向**：架構高度貼近企業實戰，零密鑰外洩風險，所有組件可無縫從本地 OrbStack K8s 遷移至 AWS EKS。
- **權衡**：多倉庫需透過 `azurlanebob/docs/specs/openapi.yaml` 嚴格維持跨服務契約一致性。

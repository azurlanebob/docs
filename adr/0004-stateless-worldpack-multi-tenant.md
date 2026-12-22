# ADR-0004: 無狀態多題材世界引擎解耦（WorldPack & `world_id` 多租戶架構）

- **狀態**：Accepted
- **日期**：2026-12-22
- **關聯單號**：BOB-14

## 背景 (Context)

既有的敘事與業務架構雖已實作雙語系對照、星歷時間軸、因果隔離與 ComfyUI 寫實頭像，但世界觀常數（中世紀劍與魔法 Prompt、禁忌現代詞、`orion` 曆法換算、`無名旅人` 稱謂、種族外觀、寫實畫風與 6 維度人格基準）原本分散寫死於 `go-chat` 與 `laravel-api` 程式碼內。為讓同一套微服務平台未來可透過新增資料而非修改核心程式碼擴展至星際戰艦、科幻或現代都市等多題材世界，必須將「無狀態核心引擎」與「世界包 (`WorldPack`) 配置」徹底解耦。

## 決策 (Decisions)

### 1. 資料層 `world_id` 多租戶隔離 (`laravel-api`)
- 新增主表 `worlds` 儲存完整 `WorldPack` JSON 配置（`id` 主鍵、預設 `world_medieval`、`name`、`display_name`、`slug`、`genre`、`description`、`is_active`、`default_locale`、`localization_tone_prompt`、`default_actor_label*`、`default_origin_label*`、`default_room_id`、`genre_rules`、`calendar_config`、`races`、`occupation_baselines`、`starting_character_policy`、`visual_pipeline`）。
- 核心業務表（`rooms`、`npcs`、`room_npcs`、`player_characters`、`chat_messages`、`npc_character_knowledge`、`npc_avatars`、`calendars`、`regions`）全面補齊 `world_id` 欄位（預設/回填 `world_medieval`）與複合索引。
- 預設世界 `world_medieval` 頭像管線統一採用 **Realistic Medieval Photography**，並補齊 NPC 6 維度性格設定（`courage`, `suspicion`, `proactivity`, `altruism`, `extroversion`, `directness`），同時相容既有 4 維度欄位（`suspicion_level`, `warmth`, `curiosity`, `directness`）。
- 所有非canonical曆法換算嚴守非負數紀年表達（例如 `建國元年`、`建國前 N 年`），不輸出負數年份與程式術語。

### 2. 對外公開 vs 內部受保護之 WorldPack API (`laravel-api`)
- **公開唯讀端點**：
  - `GET /v1/worlds`（支援 `?include_inactive=1`）
  - `GET /v1/worlds/{worldId}`
  - 僅回傳前端列表與創角 UI 所需欄位（`WorldPublic`），**刻意省略** `genre_rules`、`forbidden_concepts`、`causality_intervention_style`、`occupation_baselines`、`base_positive`、`base_negative`、`workflow_template` 等內部 AI 護欄與生圖基底提示詞。
- **內部引擎端點（需 Bearer / `X-Internal-Token` 驗證）**：
  - `GET /v1/internal/worlds/{worldId}`：供 `go-chat` 讀取完整 `WorldPack`。
  - `PUT /v1/internal/worlds/{worldId}`：寫入/更新 `WorldPack` 並同步清退 Redis 快取 key `worldpack:{world_id}`。
- 角色與曆法查詢（`GET /v1/characters`、`POST /v1/characters`、`GET /v1/calendars`）全面依 `world_id`（預設 `world_medieval`）隔離與白名單驗證。

### 3. 無狀態場景導演與雙層快取 (`go-chat`)
- 新增 `domain.WorldPack` 與內建測試/零 DB fallback `DefaultMedievalWorldPack()`。
- 新增 `WorldPackRepository`（TiDB `worlds` 表）與 `WorldPackCache`（Redis Sentinel key `worldpack:{world_id}`），於 `SceneDirector.resolveWorldPack` 採用 **30s Process TTL + Singleflight 併發折疊 + Redis + TiDB**，並提供 `InvalidateWorldPackCache`。
- `internal/director/`（`director.go`、`llm.go`、`translator.go`、`avatar.go`、`extractor.go`、`scene_transition.go`）透過 `*WithWorld` 方法與 `Context` 注入讀取 `WorldPack` 的設定，移除寫死的中世紀名稱、種族、畫風 (`painterly oil`) 與 NPC ID 特例。
- WebSocket 連線支援 `?world_id=`（預設依房間與角色解析）。

## 後果 (Consequences)
- **正向**：僅需向 `worlds` 新增一筆 JSON `WorldPack`（如 `world_starship`）即可於同套微服務獨立運作全新題材，對話提示詞、旁白、翻譯語氣、生圖風格、曆法與禁忌詞完全隔離、零交叉污染。
- **權衡**：對外與內部 API 須維持兩層 Projection（`WorldPublic` vs `WorldPackInternal`），避免內部 Prompt 與負向提示詞洩漏給前端使用者。

# ADR-0003: 多 NPC 動態場景角色扮演與旁白導演引擎

- **狀態**：Accepted
- **日期**：2026-12-16

## 背景 (Context)

本產品的核心應用場景為「沉浸式多 NPC 動態世界聊天室」：
- 單一聊天房間可同時容納 **多名 NPC**，彼此能夠根據上下文自然接話與互動。
- 系統需支援 **動態場景與環境狀態**（地點、天氣、時間、氛圍），並自動生成 **場景旁白描述**（例如「微風吹過，天氣逐漸轉涼……」），讓 NPC 的反應隨環境即時變化。
- 玩家透過 Vue 3 網頁以即時串流（打字機效果）與所有在場 NPC 互動。

## 決策 (Decisions)

### 1. 資料模型設計（TiDB：結構化 + 原生 Vector Search + `world_id` 多租戶）
採用 `worlds` 世界包配置表結合既有核心業務表，並於各核心表加入 `world_id`（預設 `world_medieval`）複合索引（完整 `WorldPack` 解耦決策見 [ADR-0004](./0004-stateless-worldpack-multi-tenant.md)）：
- `worlds`：無狀態多題材設定（`id`, `genre_rules`, `calendar_config`, `races`, `occupation_baselines`, `starting_character_policy`, `visual_pipeline`）。
- `npcs`：角色設定（`id`, `world_id`, `name`, `persona_prompt`, `speaking_style`, `personality_profile` [6 維度], `avatar_url` [R2]）。
- `rooms`：房間與即時環境狀態（`id`, `world_id`, `title`, `location`, `weather`, `time_of_day`, `atmosphere`, `scene_context`）。
- `room_npcs`：多對多關聯表（`room_id`, `world_id`, `npc_id`, `is_active`, `mood`），支援隨時邀請/移出多個 NPC。
- `chat_messages`：對話與旁白紀錄（`id` [ULID/Snowflake], `world_id`, `room_id`, `sender_type` [`user` | `npc` | `narrator`], `sender_id`, `sender_name`, `content`, `attachment_url`, `scene_snapshot` [JSON], `created_at`），複合索引 `(room_id, id)` 游標分頁。
- `npc_memories`：長期劇情記憶 + TiDB `VECTOR` 欄位（無需另架獨立向量資料庫）。

### 2. Scene Director（場景導演調度器，運行於 `go-chat`）
為避免多個 NPC 同時搶話或無限連鎖燒毀 LLM 額度：
1. **回合編排**：玩家發言或環境變更（如天氣轉涼）時，由輕量級 Director 決策本回合是否需要「旁白 (`narrator`)」描寫環境，以及依序發言的 NPC 順序（如 `["narrator", "npc_innkeeper", "npc_knight"]`）。
2. **依序串流接話**：每位講者透過 Gemini Streaming API 逐字推送至 WebSocket，下一位 NPC 會讀取前一位剛說完的內容再自然接話。
3. **成本護欄**：嚴格限制單回合連鎖發言上限（預設 `max_turns_per_round = 3`），且系統事件/旁白寫入 Redis 熱快取與 TiDB。

### 3. WebSocket 即時串流事件協議 (`wss://ws.azurlane.uk`)
- Client ➔ Server：`user.message`、`scene.update`（主動切換地點/天氣/氛圍）
- Server ➔ Client：`scene.updated`、`message.stream.start`、`message.stream.delta`、`message.stream.end`

### 4. 微服務權責邊界
- **`azurlanebob/laravel-api` (Laravel + Swoole)**：負責 NPC 工坊 CRUD、房間/場景/天氣設定 API、會員權限、R2 圖片簽名上傳，以及熱點訊息查詢 PHP 版。
- **`azurlanebob/go-chat` (Go)**：負責 WebSocket 長連線、Scene Director 導演調度、Gemini Streaming 推播、Redis Sentinel Pub/Sub 與熱點訊息查詢 Go 版。
- **`azurlanebob/vue-web` (Vue 3)**：呈現即時天氣/地點狀態列、在場 NPC 卡片、區分「玩家 / NPC / 場景旁白」樣式的串流聊天介面。

## 後果 (Consequences)
- **正向**：產品具備極高辨識度與互動趣味性；充分發揮 Laravel Swoole（複雜業務 CRUD）、Go（高併發 WebSocket + AI 串流調度）、Redis Sentinel（即時狀態與短期上下文）與 TiDB（分散式儲存 + 原生 Vector RAG）各自最強優勢。
- **權衡**：需在 `go-chat` 妥善設計 Director Prompt 的 JSON Structured Output 與超時取消（`context.Context`）機制。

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
- `npcs`：角色設定（`id`, `world_id`, `name`, `persona_prompt`, `speaking_style`, `life_goal`, `short_term_goal`, `personality_profile` [6 維度：`courage`/`suspicion`/`proactivity`/`altruism`/`extroversion`/`directness`]、`surface_persona`、`anomalies` [JSON], `avatar_url` [R2]）。
- `npc_character_knowledge`：NPC 獨立認知表，支援 `visibility`（`'character'` | `'world'`）與複合索引 `(world_id, npc_id, visibility, learned_star_timestamp)`，推論查詢嚴格鎖定 `WHERE world_id = ? AND npc_id = ? AND (target_character_id = ? OR visibility = 'world') AND (learned_star_timestamp = 0 OR learned_star_timestamp <= ?)`；玩家端 `listNpcKnowledge` 僅回傳 `visibility = 'character'`。
- `npc_player_relationships`：複合鍵 `(world_id, npc_id, target_character_id)`，儲存 `acquaintance_status`、`affinity`（`-100 ~ 100`，單回合增量夾擊 `-20 ~ +20`）、`impression_tags` 與後端專屬 `recent_thoughts`（1–3 輪 `internal_thought` 視窗，跨 Pod 持久化不外洩）。
- `npc_memory_summaries`：複合鍵 `(world_id, npc_id, target_character_id)`，維護最近 `5–10` 筆（預設 `8` 筆）`recent_events`，更舊對話非同步壓縮至英文基準 `summary` 並記錄 `summarized_up_to_message_id` 與 `summarized_up_to_star_timestamp`。
- `rooms`：房間與即時環境狀態（`id`, `world_id`, `title`, `location`, `weather`, `time_of_day`, `atmosphere`, `scene_context`）。
- `locations`：世界地點基準與安全/人流/氣候屬性表（`id`, `world_id`, `region_id`, `canonical_name`, `name`, `translations`, `aliases`, `security_level` [`safe`|`normal`|`dangerous`], `traffic_level` [`high`|`medium`|`low`], `environment_type` [`indoor`|`outdoor_mild`|`harsh`], `visual_seed`, `visual_seed_prompt`, `is_dynamic`）。
- `world_entity_states`：萬物共享 **Append-Only 星歷時間軸**（`id` ULID, `world_id`, `entity_type` [`location`|`object`|`item`|`npc`|`faction`], `entity_id`, `status`, `prerequisite_status`, `state_payload`, `summary_en`/`summary_original`/`summary_translations`, `is_major_event`, `effective_star_timestamp`），採 `(world_id, entity_type, entity_id, effective_star_timestamp, id)` 複合索引與 TiDB Transaction `SELECT ... FOR UPDATE` 確保**先到先得**、較晚時間重建（`ruins -> rebuilding -> rebuilt`）及較早時間未來依賴衝突之**世界規則自然阻擋**（`causality_intervention`）。
- `location_visuals`：場景實景攝影圖 Append-Only 星歷時間軸（`id`, `world_id`, `location_id`, `entity_state_id`, `status`, `visual_seed`, `image_url` [R2], `effective_star_timestamp`），以固定 `visual_seed` 維持同地點建築一致並嚴守 `<= T` 因果隔離。
- `room_npcs`：多對多關聯表（`room_id`, `world_id`, `npc_id`, `is_active`, `mood`），支援隨時邀請/移出多個 NPC。
- `chat_messages`：對話與旁白紀錄（`id` [ULID/Snowflake], `world_id`, `room_id`, `sender_type` [`user` | `npc` | `narrator`], `sender_id`, `sender_name`, `content`, `attachment_url`, `scene_snapshot` [JSON], `created_at`），複合索引 `(room_id, id)` 游標分頁。
- `npc_memories`：長期劇情記憶 + TiDB `VECTOR` 欄位（無需另架獨立向量資料庫）。

### 2. Scene Director（場景導演調度器，運行於 `go-chat`）
為避免多個 NPC 同時搶話或無限連鎖燒毀 LLM 額度：
1. **回合編排**：玩家發言或環境變更（如天氣轉涼）時，由輕量級 Director 決策本回合是否需要「旁白 (`narrator`)」描寫環境，以及依序發言的 NPC 順序（如 `["narrator", "npc_innkeeper", "npc_knight"]`）。
2. **動態擬真性格與內心獨白隔離（BOB-16）**：動態建檔新 NPC 依 `WorldPack.occupation_baselines` 擲骰（85% 常態 / 15% ±20 異常、單角上限 1–2 項），`directness < 40` 強制賦予 `surface_persona` 外顯面具，並於 Layer 4 非同步生成 `≤ 50` 字過往經歷。1-on-1 維持 `StreamTurn` 串流體驗並在 Layer 4 非同步結算 `internal_thought`（1–3 輪視窗）、好感度增量與記憶濃縮；群戲 `scene_beats` 於 Layer 3 同次產出。側欄、WebSocket 與故事書嚴格隱藏 6 維度數值、好感度、`surface_persona`、`anomalies`、`short_term_goal` 與 `internal_thought`（預留 `InsightUnlockChecker` 介面待未來技能系統解鎖）。
3. **Layer 1 雙向因果守門與 Layer 4 惰性評估（BOB-18）**：
   - `DefaultLayer1Gatekeeper` 於 TiDB Transaction 內鎖定父列並同時執行**往過去查（`<= T_B` 先到先得）**與**往未來查（`> T_B` 是否破壞未來事件 `prerequisite_status`）**；若較早時間企圖破壞未來前提，拒絕寫入並觸發 `causality_intervention`，強制保留至少 1 筆 `narrator` 節拍由 Layer 3 依 `WorldPack.genre_rules.causality_intervention_style` 生成沉浸式自然阻擋。
   - 重大世界事件寫入後，Layer 4 非同步觸發駐點 NPC **惰性目標重算**，寫入 `world_entity_states`（`entity_type = 'npc'`）而非直接覆寫 `npcs.short_term_goal`（嚴格保護較早時間線玩家不被劇透），並排入單工 VRAM 鎖序列產圖管線生成 `1216×832` `location_visuals`。
4. **依序串流接話**：每位講者透過 Gemini Streaming API 逐字推送至 WebSocket，下一位 NPC 會讀取前一位剛說完的內容再自然接話。
5. **成本護欄**：嚴格限制單回合連鎖發言上限（預設 `max_turns_per_round = 3`），且系統事件/旁白寫入 Redis 熱快取與 TiDB。

### 3. WebSocket 即時串流事件協議 (`wss://ws.azurlane.uk`)
- Client ➔ Server：`user.message`、`scene.update`、`character.sync`、`time.advance.confirm`
- Server ➔ Client：`scene.snapshot`、`scene.updated`（依連線角色星歷 `<= T` 即時投影公開地點狀態、摘要與非 `hidden` 物件）、`location.visual.updated`（`<= T` 因果過濾）、`npc.avatar.updated`、`message.stream.start`、`message.stream.delta`、`message.stream.end`

### 4. 微服務權責邊界
- **`azurlanebob/laravel-api` (Laravel + Swoole)**：負責 NPC 工坊 CRUD、房間/場景/天氣設定 API、會員權限、R2 圖片簽名上傳，以及熱點訊息查詢 PHP 版。
- **`azurlanebob/go-chat` (Go)**：負責 WebSocket 長連線、Scene Director 導演調度、Gemini Streaming 推播、Redis Sentinel Pub/Sub 與熱點訊息查詢 Go 版。
- **`azurlanebob/vue-web` (Vue 3)**：呈現即時天氣/地點狀態列、在場 NPC 卡片、區分「玩家 / NPC / 場景旁白」樣式的串流聊天介面。

## 後果 (Consequences)
- **正向**：產品具備極高辨識度與互動趣味性；充分發揮 Laravel Swoole（複雜業務 CRUD）、Go（高併發 WebSocket + AI 串流調度）、Redis Sentinel（即時狀態與短期上下文）與 TiDB（分散式儲存 + 原生 Vector RAG）各自最強優勢。
- **權衡**：需在 `go-chat` 妥善設計 Director Prompt 的 JSON Structured Output 與超時取消（`context.Context`）機制。

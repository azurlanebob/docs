---
name: storing-game-rules
description: Canonical worldbuilding, gameplay rules, and design invariants for the Storing medieval fantasy RPG multi-NPC storytelling platform. MANDATORY to read before discussing any Linear feature/issue, writing specifications, or implementing code across laravel-api, go-chat, and vue-web.
---

# Storing 世界觀與遊戲核心規則聖經（Canonical Game Rules）

本文件為 **Storing（中世紀劍與魔法多 NPC 動態敘事聊天室）** 的唯一權威遊戲規則與世界觀規範。
**所有新需求討論、Linear 規格審查與程式碼實作，皆必須嚴格建立並遵守本文件所訂之規則**；除非與使用者明確討論達成修訂共識，否則**嚴禁靜默違反或覆寫以下規則**。

---

## 0. 規則治理與演進守則（Governance）

1. **討論必先讀規則**：每次針對 Linear Issue（開新單、回覆討論、準備開發）或任何遊戲功能展開規劃前，必須先核對本文件。
2. **衝突必須主動揭露**：若新需求與現有規則衝突（例如新單提議讓玩家手動修改數值或直改身份卡），Agent **不可直接迎合改壞規則**，必須主動指出衝突條款，與使用者討論確認要「維持原規則」還是「正式修訂規則」。
3. **定案即同步更新**：凡經討論拍板新增或修訂的世界觀／遊戲規則，必須同步更新本文件（`.agents/skills/storing-game-rules/SKILL.md`）與 `AGENTS.md` 摘要，並推送至 `azurlanebob/docs`，讓所有後續對話與自動化代理都能查閱最新規則。
4. **無狀態多題材引擎原則（`WorldPack` & `world_id`）**：後端核心敘事引擎（`go-chat`）保持無狀態且題材無關，所有世界觀守門詞、曆法、貨幣制度、種族、職業基準表、創角政策與視覺生圖基底一律外置於資料庫 `worlds`（`WorldPack` 設定層，搭配 Redis 熱快取），所有核心資料表皆帶 `world_id`。本文件為中世紀劍與魔法世界 **Storing（`world_medieval`）** 的權威規則包；未來擴充星際戰艦、科幻或現代題材時，僅需新增 `WorldPack` 設定與獨立前端 UI，不修改核心引擎程式碼。

---

## 1. 核心理念與世界觀基調

- **產品名稱**：**Storing**（講故事為核心的中世紀劍與魔法多 NPC 角色扮演世界）。
- **核心原則**：讓玩家在不脫離劍與魔法大架構下**透過「講故事」自然寫出自己的人生**；不強制單一固定職業，所有身分、技能、裝備、稱號與關係皆隨劇情自然演化。
- **入口與帳號**：Google 單一登入（GIS）；**一個帳號可以建立並切換多個角色**（「講故事的人可以演很多角色」）。

---

## 2. 玩家身份卡鐵則（全面鎖死、純故事驅動、只增不刪）

*(演進來源：`BOB-5` ➔ `BOB-6` ➔ `BOB-7` ➔ `BOB-19` 進階敘事創角與動態種族擴充 ➔ `BOB-32` 玩家身份卡簡化定案)*

1. **定案後全面鎖死唯讀（不可手動竄改或刪除）**
   - 角色建立完成後，玩家**不可手動輸入、修改或刪除**身份卡上的任何能力、職業、裝備、金錢、稱號或小傳；前端僅提供**唯讀身份卡／行囊檢視**與**「建立新角色」流程**；後端 `laravel-api` 須鎖住玩家端直接改卡（停用／拒絕手動 `PATCH` 改寫身份卡），僅允許後端系統規則、Layer 1 硬邏輯結算與劇情抽取流程異動。
   - **角色名稱與隱藏原則**：若採預設白名單快速創角未指定名稱，開局統一由系統賦予「無名旅人（`nameless_traveler`）」（不使用 Google 帳號名稱預填）；若透過「進階自然語言創角」自取本名（如「亞瑟」），允許寫入 `player_characters.name` 與個人身份卡 `identity_card.names` 供玩家本人檢視，但**開局不寫入任何 `npc_character_knowledge`，對所有 NPC 依然 100% 隱藏**（`go-chat` 訊息紀錄與 Prompt 對未獲認知之 NPC 一律以 `WorldPack.ActorFallbackLabel()` 旅人隔離），必須於故事中親口告知或由他人轉述後才寫入 NPC 認知表。
2. **雙軌創角流程：動態種族清單 ＋ 快速白名單範本 ＋ 可展開「進階自然語言創角」**
   - **模式 A（預設快速白名單＋動態世界種族）**：創角介面優先動態讀取後端 `WorldPack.races`（基底 7 族起跳，本地白名單僅作離線 fallback），挑選 **NPC 第一眼肉眼可見的外顯特徵**（開局身分範本、外貌風格預設 `一般長相`、體形、性別、種族）：
     - **人類**：五官與身形貼近常人，黑髮或栗棕髮與深色雙瞳為主，無異族特徵。
     - **精靈**：修長尖耳、清冽勻稱輪廓，髮色多偏向銀白、亞麻金或翠綠，舉止輕盈從容。
     - **半精靈**：耳尖略呈微弧尖形、輪廓柔和立體，兼具精靈靈氣與人類親和感。
     - **矮人**：身形結實敦厚、肩背寬闊，多蓄濃密絡腮鬍或編辮，雙手佈滿鍛打痕跡。
     - **獸人**：體格高大健壯，下顎微露犬齒、膚色偏灰綠或古銅，眉骨與肩線粗獷剛硬。
     - **龍裔**：臉頰、頸側或手背覆有細緻龍鱗紋理，瞳孔為金色或琥珀色豎瞳，神態沉穩威嚴。
     - **星詠混血**：人類或精靈與星界詠唱者血脈交織的後裔——瞳孔深處隱約流轉星塵般的銀藍或紫金微光，髮絲偶夾一縷銀白，眉心或鎖骨常帶有淡微星紋印記；對星象與魔力波動格外敏銳，整體輪廓仍接近常人，若刻意遮掩亦能低調融入人群。
     - **自創種族（創角 UI 模式切換鈕）**：種族選單提供「自創種族」選項；點選後**自動展開並強制要求填寫下方「進階自然語言描述」**（不可留空送出），由 AI 依世界觀檢核後解析並於角色正式建立時擴充至 `worlds.races`；若描述中**無法辨識有效種族，一律預設為「人類」**。
   - **模式 B（進階選項：自由文字敘事創角 ＋ AI 轉譯、Layer 1 守門員與防污染）**：
     - 創角頁提供可展開的進階文字輸入框，允許玩家用自然語言形容角色的外觀、種族、本名、隨身物品、財富背景與拿手專長。
     - **上方選單與進階文字優先權（`dirty` 判定）**：若玩家**有手動點選／修改上方欄位**，優先採上方選擇；若玩家**未手動改動上方預設值**，則採進階文字解析出的設定；若兩者皆未指定或無法辨識種族，一律預設為「**人類**」。
     - **服務邊界與降級策略**：`laravel-api` 透過受 `INTERNAL_API_TOKEN` 保護的內網端點委派 `go-chat` 進行 AI 語意解析與 11+ 語系轉譯，再由 `laravel-api` 執行 Layer 1 確定性政策守門並簽發短效 `preview_token` 防止繞過預覽直接建角；若 `go-chat` LLM 備援鏈全數不可用，**不做簡化規則創角**，改於前端顯示沉浸式提示引導稍後重試或改用快速白名單創角。
     - 送出後由 AI 解析轉譯為結構化資料，並強制經過世界觀守門與 Layer 1 起始政策校驗（設定外置於 `WorldPack.starting_character_policy`）：
       - **外觀**：須符合當前世界觀（過濾違規跨時代名詞），轉譯為標準化英文公開外顯特徵（`appearance_notes_en` ＋ 多語系翻譯快取）。
       - **自創／新奇幻種族收錄與防污染**：新種族須通過 `WorldPack.genre_rules.forbidden_concepts` 與中世紀奇幻適配檢核（**拒絕過度個人化／非種族稱號**如「北境失憶王子」或惡搞詞），並先與現有 `worlds.races` 語意去重對齊；確認無重複後生成完整 `WorldRace` 結構（含 11+ 語系翻譯與英文 `visual_prompt_en`），且**僅於玩家在預覽確認卡按下正式建立角色（`POST /v1/characters`）時**才冪等寫入 `worlds.races` 並清除 Redis `worldpack:{world_id}` 快取，成為全服公開可選種族；無法辨識有效種族時回退預設「人類」。
       - **起始武器／裝備（凡品階級降級）**：受 `max_starting_equipment_tier`（預設 Tier 1 凡品）約束；若描述超出階級的神兵利器，系統自動接地氣降級為符合階級的凡品並寫入 `inventories`（手持／穿戴 `equipped` 同步曝光於 `visibility_profile.visible_equipment`；收納於包內 `carried` 對 NPC 第一眼隱藏；待未來實作完整裝備數值系統後再於故事中獲取高階裝備）。
       - **起始金錢（不設上限）**：允許扮演貴族或富商沒落等高財富開局，不設金額硬上限；流通零錢寫入 `wallets`，大額財富依世界邏輯轉為 `gold_bar` 金塊實體道具或票據融入 `inventories`，並自然承擔露白與治安風險（未提及財富時預設 `50` 銅幣）。
       - **起始背景專長**：上限 `1–2` 項基礎生活／背景特質，對所有 NPC 維持隱藏並押上創角星歷時間。
   - **創角必選「起始星歷日期＋時段」與「角色年齡」＋選填「起始場景」**：
     - 所選時間為角色開始展開故事的**遊戲起始星歷時間**（創角介面僅選到**年／月／日**，時段改選 **早上／中午／下午／晚上**，不需手動輸入時分秒；系統自動對應至星歷基準時刻：`早上 08:00`、`中午 12:00`、`下午 15:00`、`晚上 20:00`，預設 `星歷 1100 年 1 月 1 日 早上`，歷史年代預設集待日後擴充），**不是出生時間**。
     - **不限定年齡範圍**（支援如人類死靈法師以黑暗魔法長壽等設定，年紀僅代表角色在故事裡存在的時間），定案後隨身份卡鎖死唯讀；系統自動以「**所選起始星歷時間 − 年紀**」反推記錄角色的**出生星歷時間**。
     - **選填起始場景（`starting_location`，未選則預設世界預設據點如「港邊酒館」）**：創角介面（快速與進階模式皆適用）提供世界既定地點下拉清單與自訂起始場景輸入，經 `WorldPack.forbidden_concepts` 守門驗證後鎖定寫入；未填寫時預設於 `WorldPack.default_scene.location`（港邊酒館）開局，選擇非酒館起點時不載入酒館駐點 NPC。
   - 採用結構化 Enum Key 與系統校驗值，以確保多語言（11+ 語系）精準翻譯並維持世界觀一致性。
3. **純故事更新與上下文判定**
   - 所有身份、技能、裝備、被動、名稱與稱號的更新，一律由 `go-chat` 透過聊天故事背景語意抽取觸發。
   - **模糊語句不改卡**：必須結合上下文確認明確事實才寫入，不可因玩家隨口一句模糊話就亂改身份卡。
4. **只增不刪＋強制記錄星歷時間點**
   - 身份卡紀錄採 **Append-Only（只增不刪）** 原則，且**每一筆異動皆必須壓上遊戲星歷時間點**（以保留角色成長軌跡，例如從劍士轉職成騎士）。
   - **左側「玩家身份卡」側欄與「查看詳情」呈現規範（`BOB-32` 定案）**：
     - 左側「玩家身份卡」側欄之「公開外觀（`visible_equipment`）」與「身份與經歷（`names`／`origins`／`titles`／`skills`／`passives`／`items`）」**僅顯示現行有效項目（`confirmed` ＋ `suspected`）**，隱藏已標記為過往（`historical`）的刪除線項目；其中「身份與經歷」依星歷／建立時間**由新到舊**排序後顯示**最新 10 個**（超出時保留 `+N 項` 提示），最下方故事背景形容（`backstory`）完整保留。
     - 「查看詳情」彈窗（`CharacterCardModal`）**預設僅顯示現行有效項目**，並提供**「查看過往紀錄」摺疊展開開關（預設收合）**以供查閱 `historical` 項目與 `card_history` Append-Only 時間軸履歷，兼顧版面簡潔與歷史追溯鐵則。
     - 故事抽取引擎（`go-chat` `extractor.go`）須拆分頓號／逗號串接之 `visible_equipment` 詞條，並過濾純身體／外觀描述（歸入 `appearance_notes`）避免重複寫入公開裝備欄。
5. **疑似／矛盾項目標記「懷疑屬性（Suspected）」**
   - 當玩家對不同 NPC 報出多個名字、或出現未證實／彼此矛盾的設定（例如外觀陰暗卻自稱聖騎士）時：
     - **全部保留列出**，但加上「懷疑／未確認（`suspected`）」狀態屬性；
     - 前端以明顯視覺區分（例如**灰階標示**）呈現其不明確狀態。

---

## 3. NPC 獨立認知網、個性與人生目標

*(演進來源：`BOB-5` ➔ `BOB-6` ➔ `BOB-8` ➔ `BOB-12` ➔ `BOB-16` ➔ `BOB-24` ➔ `BOB-27` 定案)*

1. **公開外觀 vs 隱藏能力、年齡與名字嚴格隔離（Information Asymmetry）**
   - NPC 第一眼**只看得到**角色公開外觀（種族、體形、性別、外貌風格、外顯裝備；若無特別強調則視為**一般長相**），並據此客製化對話；**不可主動將角色名稱（`name`）或真實歲數當作公開外觀直接洩漏給尚未認識該玩家的 NPC**。
   - 角色名字、真實年齡／出生星歷、隱藏能力、背景與秘密（如會打鐵、其實是聖騎士或活了數百年的死靈法師）**預設對所有 NPC 不可見**；NPC 僅能從外貌旁觀猜測年紀感，須經玩家親口告知或對話問出後寫入 `npc_character_knowledge` 才可見，嚴禁 Prompt 劇透。
2. **NPC 綁定獨立認知條件＋多來源多日期紀錄（`npc_character_knowledge`）**
   - 認知紀錄綁定 `(world_id, npc_id, target_character_id)` 並支援 `visibility`（`'character'` / `'world'`），只有透過「玩家親口告知」、「其他玩家轉述」、「其他 NPC 轉述」或「現場目擊」才會寫入該 NPC 的認知表。
   - `go-chat` 推論讀取採 `WHERE world_id = ? AND npc_id = ? AND (target_character_id = ? OR visibility = 'world') AND (learned_star_timestamp = 0 OR learned_star_timestamp <= ?)`，確保 `world_id` 與星歷因果隔離；玩家個人端認知列表（`listNpcKnowledge`）僅回傳 `target_character_id = ?` 的紀錄，不混入未綁定該角色的 `world` 傳聞。
   - **允許同一個情報保留多筆紀錄**，每筆皆須押上**遊戲星歷時間**（含可排序的星歷時間戳記）與**情報來源處**。
   - **角色變動不洗掉 NPC 舊認知**：若角色外觀／言行與 NPC 既有認知產生反差（例如自稱聖騎士但外觀極為陰暗），NPC 認知會加上「**懷疑**」並自然接梗反應，絕不直接覆寫歷史記憶。
3. **NPC 資料庫化、英文基準名單一真源、6 維度性格與動態登場**
   - **NPC 英文基準名與多語系單一真源（`canonical_name` ＋ `translations`）**：所有 NPC（含 `WorldPack.default_npcs` 預設角色與動態建檔 NPC）於 `npcs` 資料表與領域模型均須具備英文基準全名（`canonical_name`，既有預設 NPC 定案：`npc-innkeeper` 為 `Innkeeper · Irene`／短名 `Irene`、`npc-knight` 為 `Wandering Blade · Raine`／短名 `Raine`）及 11 語系名稱對照（`translations JSON`）作為 Single Source of Truth，消除前後端雙份硬編碼落差。動態建檔 NPC（`SpawnedNPCSpec`）建立時須一併產出 `canonical_name` 與當前房間語系譯名寫入 `translations`。LLM 扮演 Prompt、Layer 2 導演編舞與英文推論全面使用 `canonical_name`（附短名），點名快篩與轉場識別同步支援 `canonical_name`、英文短名與 `translations` 各語系別名。
   - 所有 NPC 存於 TiDB，具備獨立**6 維度性格參數（0–100）**：**勇氣（`courage`）、疑心（`suspicion`）、行動力（`proactivity`）、利他性（`altruism`）、外向度（`extroversion`）、直率度（`directness`）**，並搭配外置於 `WorldPack` 的職業基準區間表與獨立**人生目標**（`life_goal`）及短期動態目標（`short_term_goal`）。既有僅含 4 維度之資料遷移時保留舊鍵值並相容補齊 6 維度與預設面具。
   - **外顯面具（`surface_persona`）**：當 `directness < 40` 時強制賦予表裡不一之外顯面具標籤（如「笑面虎」、「唯唯諾諾」），對外台詞必須維持面具，真實算計只流露於 `internal_thought`。
   - **異常值觸發經歷（Outlier-Driven Backstory）**：動態生角時先依職業基準確定性擲骰讓 NPC 立即登場，各維度 **85%** 落於常態區間、**15%** 觸發異常偏移（超出區間 `±20` 以上，單角最多保留 `1–2` 項異常），再於 **Layer 4 非同步**（或併入該次結構化轉場結果）由輕量 AI 生成 `≤ 50` 字英文基準過往經歷寫入 `npcs.anomalies`（降級時採 `WorldPack` 規則式 fallback 短述）作為永久性格錨點。
   - **NPC 登場年紀、自然壽限與生死先到先得（`BOB-21` / `BOB-22` 定案）**：所有動態建檔 NPC（含小偷／拾取者）皆依 `WorldPack.races` 賦予 `age_at_spawn`、`birth_star_timestamp`、`natural_lifespan_years` 與 `expected_death_star_timestamp`（對玩家維持隱藏、僅透過公開外觀描述呈現歲月感）。無意外時自然活至 `expected_death_star_timestamp`；若發生意外死亡，寫入 `death_star_timestamp` 與 `world_entity_states`（`entity_type = 'npc'`、`status = 'dead'`、`is_major_event = true`），並全程受雙向星歷因果隔離與先到先得保護（較早時間點不可殺死未來已目擊存活／已發生既定死亡前提之 NPC，逾壽限或死後亦不再於較晚時間點憑空現身）。
   - **獨立玩家關係與記憶濃縮**：透過 `npc_player_relationships` 與 `npc_memory_summaries` 統一以複合鍵 `(world_id, npc_id, target_character_id)` 隔離不同玩家角色與星歷時間線。前者記錄認識程度、好感度（`-100 ~ 100`，單回合增減夾擊 `-20 ~ +20`）與印象標籤（數值嚴禁外洩至玩家側欄）；後者保留近 `5–10` 筆（預設 8 筆）`recent_events` 並搭配 `summarized_up_to_message_id` 與 `summarized_up_to_star_timestamp`，更舊事件由背景任務非同步壓縮入 `summary`。
   - **內心獨白（`internal_thought`）嚴格隔離**：以 `(world_id, npc_id, target_character_id)` 持久化保留近 `1–3` 輪獨白餵回給該 NPC 維持立場與心機連貫（超過 3 輪即捨棄，避免跨 Pod 遺失或跨角串線）；1-on-1 對話維持 `StreamTurn` 逐字串流，回合結束後於 **Layer 4 非同步** 結算本輪 `internal_thought`、好感度增量與印象標籤（群戲 `scene_beats` 則於 Layer 3 同次輸出）。**前端遊玩介面與公開故事書一律預設隱藏**（後端預留 `InsightUnlockChecker` 介面，預設回傳 `false`，待未來 RPG「洞察」等技能條件解鎖）。
   - 區分 **常駐居民（`anchored` / `anchored_resident`）**（如港邊酒館老闆娘・艾琳與流浪劍士・雷恩，皆固定駐留原據點並依時辰切換早晚敘事狀態；預設 NPC **不可**全域綁定為所有角色的跨時空隨行夥伴）、**隨行夥伴（`companion`）**（僅限特定角色於故事中實際結伴同行時才隨該角色移動轉場），以及 **流動過客（`transient`）**（動態建檔之路人、酒客、街頭生物）。
   - **NPC 時辰作息與多日流動輪替（`BOB-27` 定案）**：流動過客（`transient`）預設具備**活躍時辰（`active_time_slots`，例如酒客主要活躍於 `黃昏`～`深夜`）**與**停留時效（`active_until_star_timestamp`，預設跨夜或經過 `>= 12–24` 星歷小時且未成為同行夥伴或持續深度互動對象即自動退場）**，並嚴格依**當前角色星歷時間 `T` 與當下時辰**動態過濾在場狀態，確保不覆蓋停留在較早星歷的其他角色現場（`§5.5`）；常駐居民則維持駐留並依時辰呈現不同作息反應。
   - **智慧型角色（`sentient`）vs 非人生物／動物（`creature`，`BOB-27` 定案）**：故事中登場之動物、寵物、坐騎或野獸（如狗、馬、野獸）**同樣建立建檔並進入在場名單**，依 `WorldPack` 生物種族標記（如 `野獸`、`狗`、`馬`，於 `WorldPack.races` 標註 **`playable: false`** 以免污染玩家創角選單），**嚴禁回退填為「人類」**，亦不捏造人類職業與複雜內心獨白（`internal_thought` 留空），並套用對應動物壽限與寫實動物攝影風格頭像。`creature` 具備 **`can_speak = false`**：玩家可對其互動，但 Layer 2 編舞器與驗證器**嚴禁排入 `dialogue` 或 `interrupt` 台詞節拍**，受互動或主動反應時一律僅以 **`action_only`**（純動作行為描述，如「小白狗聞了聞你的腳踝後沒興趣地走掉了」）或 **`narrator`** 呈現。
   - **故事動態建檔、指代消歧與群體漸進展開（Dynamic NPC Spawning, Coreference & Progressive Group Expansion）**：
     - **提到就算（Any In-Scene Mention Spawns）**：不論是**玩家發言**、**場景旁白（`narrator`）**或**既有 NPC 對話**中，只要提到當前場景內出現尚未建檔的新在場人物／生物或群體（例如「角落有一桌矮人在喝酒」、「吧台旁坐著一名女精靈」、「門口的白狗」；僅排除純假設、傳聞或不在現場的遠方人物），即刻自動建檔寫入資料庫並綁定當前地點；尚未被玩家主動搭話前設為 `passive`（在場未搭話，不強行插嘴）。
     - **既有 NPC 跨場景指代消歧與禁止覆蓋 LLM 空白生角（`BOB-27` 定案）**：場景轉場 Prompt 須一併提供「同區近期互動或暫時離場的 NPC 名單」供指代消歧（例如玩家說「精靈依然在門口等」應再啟用並移動既有的「美麗的精靈」至當前地點，而非重覆生角）；當 LLM 已看過在場／近期名單並明確回傳 `spawned_npcs: []` 時，**嚴禁再用正則 `heuristicNPCFallback` 強制覆蓋生角**；離線 fallback 亦須排除「依然／正在／還在／等／睡著」等狀態動詞長句，不可把敘事子句誤當 NPC 名字。
     - **群體漸進式展開（先 1 位代表，互動時再補建其餘成員）**：遇複數群體描述（如「一桌矮人」、「幾位年輕的農夫」）時，**初登場先建立 1 位代表性 NPC**（註記其所屬群體與同桌／同行成員情境），**待玩家實際與該代表或該群體互動時，再動態補建該群體剩下的同伴 NPC**（各具獨立外觀、性格與 `(npc_id, target_character_id)` 認知表）；唯有敘事當下即明確分別描寫不同個體時才直接各別建檔。
     - **世界觀與認知隔離護欄**：所有動態建立之 NPC 皆須嚴格遵守當前 `WorldPack` 世界觀與認知隔離鐵則（初始僅見玩家公開外觀，不預載未知姓名、年齡或隱藏能力）。
4. **角色與 NPC 側欄資訊隔離與寫實風格多頭像 Append-Only 星歷時間軸（`actor_avatars` 單一真源）**
   - **側欄與介面資訊隔離**：在場 NPC 卡片與對外介面嚴禁在玩家未得知前提前曝光隱藏職業（`rpg_class`）、6 維度數值、好感度數值、`surface_persona`、`internal_thought`、人生目標（`life_goal`）、內在人設（`persona_prompt`）、NPC 錢包與背包以及未得知之真實姓名／年齡；僅顯示肉眼第一眼可見之外觀摘要（`appearance_summary`）、種族與外顯狀態標記（同行中／尚未搭話）。已公開或具稱謂之 NPC 優先依後端下發的 `translations[locale]`（查無再 fallback）顯示本地化名稱；未得知姓名的動態 NPC 於側欄僅顯示基於外貌之稱呼（如「角落的銀髮女精靈」）。同場相遇之其他玩家角色亦嚴守相同隔離原則：互相告知姓名前僅顯示公開外觀稱呼與 `<= T` 人像，嚴禁洩漏未公開本名、年齡、隱藏職業、能力或行囊。
   - **統一寫實攝影風格、直式全身立繪與 R2 星歷時間軸（`actor_avatars`，`BOB-35` 升級整合）**：Storing 中世紀世界全站角色（含**玩家角色 `character`** 與 **既有／動態登場 `npc`**）視覺統一採用 **寫實攝影風（Realistic Medieval Photography，以已調校驗證之 ComfyUI 寫實工作流與分層正負向基底為準）** 之 **直式全身立繪（`VisualPresetFullBody` `768×1344`，9:16 長比例，完整呈現全身服飾、武器、四肢與非人種族特徵）**；所有角色圖片**統一儲存於 Cloudflare R2，並於資料庫與前後端全面整合為單一 `actor_avatars`（`actor_type = 'npc' | 'character'`、`actor_id`）Append-Only（只增不刪）星歷時間軸與單一解析器**（不維護兩套重複人像表或解析邏輯，不落容器本地磁碟；雲端備援生圖亦對齊寫實攝影提示詞基底）。前端採「單圖雙用」：側欄與對話氣泡預設以 `object-fit: cover; object-position: center 14%` 裁切呈現頭像，展開全身立繪 Lightbox（`object-fit: contain`）可完整檢視全身並於多張 `<= T` 紀錄時切換歷代造型（嚴守資訊隔離）。
   - **純外顯生圖、不可變身體基底、可變穿著與即時場景背景分離約束**：生圖 Prompt 僅納入肉眼第一眼可見之公開特徵，嚴禁寫入未公開姓名、真實年齡（自動過濾年齡數字與詞彙）、隱藏職業或秘密背景，並過濾 `camera`/`lens`/`DSLR` 等器材字眼；並嚴格切分三層外顯資料：
     - **`npcs.appearance_seed_prompt` / `player_characters.appearance_seed_prompt`（不可變先天／永久身體特徵）**：僅記錄性別、種族、身高體格、膚色、五官輪廓、髮色髮型、瞳色與永久傷疤／胎記／紋身（搭配固定 `visual_seed` 鎖定角色本體）；**嚴禁寫入衣服、鎧甲、斗篷等可變穿著、隨身武器／裝備或場景背景**。
     - **`actor_avatars.appearance_delta`（當下可變穿著、裝備與即時外顯狀態）**：初登場／創角定案與後續換裝／增減裝備／受傷時，皆將當下的穿著（含未著衣／部落裝扮）、隨身武器與神情忠實寫入 `appearance_delta`（嚴禁 LLM 腦補未提及的鎧甲或服飾），確保角色換裝或卸甲時不與舊穿著衝突。
     - **即時場景背景（動態注入、不污染主表）**：每次產圖（初登場／創角定案）或外觀異動重產時，皆動態讀取當下 `SceneSnapshot`（地點、天氣、時辰、建築狀態與地點視覺基底）拼入 `background setting: ...`，不另開 DB 欄位也不回寫 `appearance_seed_prompt`，僅連同完整生圖詞留存於 `actor_avatars.visual_prompt` 供除錯追蹤。
   - **觸發時機、玩家人像優先權與防呆（每回合背景檢查＋單 Worker 序列接力）**：
     - **玩家角色（`character`）**：依 `§2.1` 唯讀鎖死鐵則，**不開放玩家手動上傳圖片或手動重繪**，亦不在「進階創角預覽」階段先繪圖以免未定案浪費 VRAM；於確認建立角色（`POST /v1/characters`）後立即允許進場（未完圖前左側顯示沉浸式羊皮紙剪影微光佔位圖），非同步生成第 1 張全身立繪並透過 WS 無縫切換；故事進行中由 Layer 4 `extractor.go` / 經濟結算偵測到明確 `visible_equipment` 異動或持續性 `appearance_notes` 外顯變化時，自動追加新一筆 `actor_avatars` 紀錄並廣播更新。
     - **排程與優先權**：僅於初登場／創角（尚無頭像）或劇情明確發生持續性外顯變化（換裝、增減武器裝備、留下傷疤等）時非同步背景生成並追加紀錄；採「每回合背景檢查＋單 Worker 並發數 1 序列接力」排程避免打爆 VRAM，其中**玩家角色人像（尤其創角首張）於共用 `lock:gpu:win11` 排隊中享有較高優先權與保護配額**，避免被大量動態路人 NPC 搶光當日生圖額度。同回合動態建檔多位新 NPC（單回合最多 3 位）依序補產；既有角色或 NPC 之劇情外顯變化重產每回合最多觸發 1 次並受冷卻與全域上限保護；若因額度或異常尚未生出首張圖，後續回合檢查自動惰性補齊。日常動作（舉杯、點頭等）不觸發重產。
   - **星歷時間因果隔離（`effective_star_timestamp <= T`）**：自己左側身份卡顯示自己當前最新（`<= T`）造型；在場 NPC、相遇之其他玩家角色頭像及歷史對話氣泡，一律依觀察者星歷時間 `T` 與發話當下 `min(msg.star_timestamp, viewerStarTimestamp)` 截斷解析（後端只下發 `effective_star_timestamp <= T` 之紀錄，絕不把未來換裝或受傷造型劇透給較早時間點的玩家）。

---

## 4. 三層式場景編舞導演、動態轉場與群戲演出

*(演進來源：`BOB-8` ➔ `BOB-13` ➔ `BOB-27` ➔ `BOB-31` 升級定案)*

- **三核心層 ＋ 一背景層架構（防呆與職責分離）**：
  1. **Layer 2（世界 GM / 場景編舞導演）**：採「零成本規則優先＋極速分類器（`DecisionClassifier`，主實作串接 **Gemini Decision 2** `/v1beta/decisions`、`0 Output Tokens`、嚴格 `enum`/`choice`/`noul` 鎖死，無金鑰或額度受限自動降級至 `FallbackStreamer.Complete()`）＋必要時開放式 JSON 細節抽取」兩段式判定，並加上後端強型別 Schema 驗證與最多 1 次重試（仍失敗則不寫入 DB、安全降級並記異常日誌），產出本回合「節拍編舞表（`beats_plan`，支援 `npc_beats` / `narrator_only` / `no_reply`）」。
  2. **Layer 1（硬邏輯與因果守門層）**：純後端程式＋TiDB ACID（`SELECT ... FOR UPDATE`），**絕不交由 AI 算數學或決定因果合法性**；完成餘額／物品／所有權驗證與世界物件時間軸檢查（帳本與物件時間軸上線前維持所有權防注入、世界觀守門與旁白順勢互動過渡邊界），輸出「既定事實」、「失敗旁白標記」或「世界因果阻擋標記」。
  3. **Layer 3（多 NPC 演出與旁白層）**：依 Layer 1 拍板結果與 Layer 2 編舞表進行混合雙軌演出（`narrator` / `dialogue` / `action_only` / `interrupt`），並同步回傳 `internal_thought`（僅後端留存 1–3 輪）與狀態增量（Delta）。
  4. **Layer 4（非同步背景層）**：不阻塞主對話，於背景執行多語系翻譯快取、身份卡／認知抽取、記憶濃縮、ComfyUI 頭像補產、NPC 惰性目標重算、故事書分章與 7 天期除錯日誌。
- **一本書式固定聊天載體**：整個聊天視窗如同一本連貫的故事書，`room_id` 固定不跳轉，隨劇情移動與時間推進動態更新當前地點／天氣／時辰／氛圍與在場角色名單。左側介面僅顯示「當前章節與足跡地點」（後端維持保留最近 20 筆完整軌跡供上下文使用，前端左側 `.chapter-card` 僅渲染最近 **5 個** 足跡地點；當總足跡超過 5 筆時，於最左側顯示 muted `… ➔` 暗示更早旅途，最右側為當前所在地點高亮），不提供點擊切換聊天頻道的多據點按鈕，確保敘事連貫不中斷。
- **前置過濾 ＋ 同輪輕量轉場判定**：玩家發言先經零成本規則過濾，僅對帶有移動／天氣／氛圍線索的語句進行輕量結構化判定（逾時靜默降級）；嚴格區分「提議／計畫」（不轉場）與「實際行動／定案轉場」（觸發場景狀態更新與 `narrator` 轉場旁白）。若同時觸發模糊時間推進，仍先以星歷時間推進確認卡為準。
- **駐點離場、室內／外子地點嚴格隔離與「旁白帶過・玩家決定是否互動」原則（`BOB-27` 修訂）**：
  - 嚴格區分「主據點室內（如 `港邊酒館`）」與「門口／馬廄／二樓等相鄰子空間（如 `港邊酒館門口`、`馬廄`）」；**取消 `LocationsMatch` 過寬的任意子字串包含比對**，改採精準正規化地點／結構化 `location_id` 與明確別名對齊，避免站在酒館門口時將館內所有駐點 NPC 錯誤拉出門外。
  - 離開原據點時，駐點 NPC 留駐原地（待玩家實際進入原室內／原地點且符合時辰與輪替條件時再重新在場），僅隨行 NPC（`companion`）隨隊移動。
  - 新場景原本駐留或剛由故事登場的 NPC，**在玩家未主動搭話／互動前，僅由 `narrator` 旁白自然帶過其存在與外顯反應**（例如「鐵匠停下手邊的錘子，目光不經意掃過你身上的裝備」），不強行搶話；是否搭理與展開對話由玩家自行決定。
- **打破僵化輪流：群戰、插話、純動作與 0-NPC 雙模式（混合防串味執行）**：
  - 嚴禁機械式輪流發言！明確點名 1 對 1 或獨處優先走零成本規則快篩；同場有 `>= 2` 位 `engaged` / `companion` 可發言 NPC 且未點名特定對象時，每回合皆交由導演裁決插話或動作，並清晰區分 `passive`／`engaged`／`companion`（`mobility == "companion"`）三層權重；`can_speak == false` 之 `creature` 僅可排入 `action_only` 或 `narrator` 描寫，嚴禁開口說人話。
  - **0-NPC 雙模式**：① `narrator_only`（旁白／場景互動：玩家查看物件、觀察環境或進行純動作 ➔ 0 位 NPC 開口，僅由 `narrator` 描寫環境與沉默觀察 NPC 的微表情）；② `no_reply`（純自言自語・零回覆：玩家明確只是內心默念或自言自語且無互動意圖 ➔ 僅記錄玩家訊息並推進時間，不生成 NPC 或 `narrator` 回覆）。
  - 支援**純動作無台詞（`action_only`、`dialogue: null`）**、**多人插話打斷（`interrupt`）／群毆混戰**、以及**在場旁觀者全程保持沉默觀察（`silent_observe`）**；`action_only` 節拍以英文動作敘事寫入 `content` 並標註 `beat_type`，維持與游標分頁 100% 相容。
  - **跨角記憶防串味鐵則**：公開群戲（在場 NPC 對玩家無秘密認知落差）可採單次 JSON `scene_beats` 演完以換取最高互動張力；若同場存在資訊不對稱（如僅部分 NPC 知曉玩家隱藏身份或本名），系統自動依知情分組物理隔離呼叫並僅銜接公開動作／台詞（不含獨白與秘密），同時加做關鍵字洩漏檢查，100% 杜絕跨 NPC 串戲與劇透。

---

## 5. 遊戲時間系統：星歷、多王國相對年歷、四季制

*(演進來源：`BOB-9` 討論與修正定案)*

1. **全系統統一使用遊戲時間「星歷」（24 小時制）**
   - 所有顯示時間與資料紀錄（包含 NPC 得知情報日期、身份卡異動時間、介面時鐘）**一律以遊戲內「星歷」為準**，不採用現實世界時間。
   - 若現實是早上但遊戲場景在夜晚，顯示與紀錄一律用遊戲夜間時刻；若玩家未指定確切時間點，系統自動產生合理的星歷時間。
2. **標準奇幻曆法構造（四季制）**
   - 每年固定 **12 個月**、每月固定 **30 天**（年 360 天），採用 **24 小時制**（`HH:MM`）。
   - 採用 **四季制（比照現實氣象四季劃分，選項 A）**：**`3–5 月：春`、`6–8 月：夏`、`9–11 月：秋`、`12–2 月：冬`**；現行先比照現實季節架構運作，等後續加入**地理系統**時再擴充不同區域的季節與氣候差異功能。
3. **預設星歷紀年與多王國相對年歷換算公式**
   - 資料庫與核心邏輯統一存 **星歷（Canonical Calendar，`year_offset = 0`）**，創角預設起始星歷為 **1100 年**（歷史年代預設集待後續擴充）。
   - 其他王國／勢力曆法以相對星歷的年份偏移值（`year_offset`）記錄與換算（內建範例：**奧瑞恩王國曆 `year_offset = -1000`**）：
     - 範例：奧瑞恩王國曆（國王 A）100 年 = 星歷 1100 年 ⇒ `year_offset = -1000`。
     - 換算公式：`當地年份 = 星歷年份 + year_offset`；介面顯示格式範例：`📅 星歷 1100 年 3 月 15 日 18:30（春）· 奧瑞恩曆 100 年`。
4. **時間推進、模糊確認與動態語意耗時估算（`BOB-13` 修訂定案）**
   - **第一優先（明確時間意圖與模糊確認）**：當玩家明確敘述時間跨度（例如「過了三個月」），星歷直接加上對應時間；過於模糊無法確認時觸發確認機制：**先暫停該回合旁白與 NPC 回應，顯示時間推進確認卡（預設推薦切換至隔天清晨 `06:00`），待玩家點選確認後再推進時間並依新時間接話**。上述明確／確認跳轉完成後，計數歸零重算且不重複疊加回合估算時間。
   - **第二優先（Gemini Decision 2 語意估算回合耗時）**：一般對話／行動回合，在同一次 `Gemini Decision 2` 批問中加入 `estimated_elapsed_bucket`（`choice`）：
     - `instant`（`+0 分鐘`：純自言自語、短暫眼神、單句搶話插嘴）
     - `brief`（`+1 分鐘`：簡短問候、問一句話、喝一口茶）
     - `chat`（`+3 分鐘`：一般來回交談、點酒點餐、翻看告示）
     - `activity`（`+5 分鐘`：深入交流、仔細搜查環境、在酒館小酌一輪）
     - `extended`（`+15 分鐘`：吃一頓飯、談妥一場買賣、短途步行轉場）
     - `long_activity`（`+30 分鐘`：長談議事、處理委託事務、城區內移動）
   - **第三層（兜底微推進）**：當 Decision 2 判定為 `instant`（`+0 分鐘`），或當 Decision 2 不可用（走零成本快篩或降級至 `FallbackStreamer`）時，將**玩家發言、NPC 回覆、`action_only` 與 `narrator` 全部計入**，每累積 **3 則**自動推進 **`+1 分鐘`** 並同步更新角色時間線與場景時鐘（只要當回合已有推進 `>= 1 分鐘`，計數即歸零重算）。
5. **多玩家角色時間線綁定、因果隔離、跨玩家痕跡傳承與同場即時相遇（Timeline Causality & Co-located Encounter，`BOB-35` 擴充）**
   - 當前星歷時間**綁定於各角色的個人時間線（`starting_star_time` 與 `current_star_time`）**，而非由單一房間的全域年份互相覆蓋；不同玩家（及同帳號下不同角色）於建立角色時必選各自的起始星歷時間與年齡（不限年齡上限，出生星歷由起始星歷減去年齡反推；星歷每推進滿 1 年，角色年齡自動 `+1`），可從各自（包含較早）的星歷時間點展開故事並經過同一地點。
   - 所有身分卡異動、NPC 認知紀錄與場景玩家痕跡，**一律必須記錄確切的星歷時間點**（並以可比較的 Canonical 星歷時間戳記排序）。
   - **因果隔離（禁止未來劇透）**：當角色處於星歷時間點 `T` 時，NPC、場景與其他玩家人像僅能檢索及提及發生於 `star_time <= T` 的過往玩家痕跡、`npc_character_knowledge` 與 `actor_avatars`，絕不向較早時間線的角色洩漏未來時間線事件或未來造型。
   - **事後痕跡與傳聞承接**：當玩家 B 於較晚的星歷時間點（`T_B >= T_A`）經過同一地點或遇見同一位 NPC 時，NPC 可依當時（`T_A`）的星歷記憶自然提起玩家 A 留下的事蹟與痕跡，確保多玩家共享世界的故事線流暢連貫。
   - **同地線上多玩家即時相遇與時間同步（`BOB-35` 定案）**：
     - **相遇成立條件（僅限線上、支援同帳號多角）**：當多位**線上活躍中（Active WS 連線）**的玩家角色（含同一帳號切換／多開之不同角色）處於同一 `world_id` 且精準比對為同一 `location_id`（嚴守室內／外子地點隔離），且彼此星歷時間差 **`|T_A - T_B| <= 60` 分鐘**時，自動判定成立同場相遇共處群組。
     - **向前對齊時間（只進不退）**：相遇成立當下統一將同組角色同步至較晚星歷 **`T_sync = max(T_A, T_B)`**（嚴禁倒流覆寫已發生的較晚時間線事件）；共處期間內，無論各玩家是否點擊彼此頭像展開對話，**所有同場共處角色的星歷時間皆保持全域同步推進**。
     - **點擊頭像開啟對話與未點隔離（Opt-in Dialogue）**：左側在場名單會以高亮可點擊樣式顯示同場相遇的其他玩家角色（互通姓名前僅顯示公開外觀稱呼與 `<= T` 頭像）。**未點擊對方頭像前，雙方在訊息流上互不可見（看不到對方的對話與對方單獨對 NPC 的對話），僅同步星歷時間**；點擊對方頭像開啟對話後，僅從點擊建立對話的當下起顯示彼此後續現場訊息（不回溯顯示相遇前或點擊前的私人舊對話），對方發言嚴格由真人玩家親自回覆（AI 絕不代演），且在場 NPC 預設維持沉默旁觀（`silent_observe`），僅於對話直接牽動 NPC 或環境時才反應。
     - **離開與大幅時間跳轉解除同步**：任一角色移動離開該地點，或發起大幅時間跳轉（跳轉確認／跨越多小時以上跳躍）時，僅將該離開或跳轉角色切離共處群組恢復獨立時間線（避免拖曳其他玩家前往未來）；留駐原地的其餘玩家角色繼續維持同步。
6. **世界物件時間軸、場景圖片時間軸、先到先得與世界規則因果阻擋（`BOB-18` 定案）**
   - **萬物皆有時間與狀態（`locations` ＋ `world_entity_states`）**：建立 `locations`（含 `world_id`、`region_id`、`canonical_name`、`translations JSON`、`aliases JSON`、`security_level`、`traffic_level`、`environment_type`、`default_status`、`is_dynamic`）與統一 Location Resolver 支援動態探索新地點；所有追蹤中之世界實體（`location` / `object` / `item` / `npc` / `faction`）以 **Append-Only 時間軸（`world_entity_states`）** 記錄 `status`、`prerequisite_status`、`state_payload`、雙語摘要（`summary_en` / `summary_original` / `source_locale`）、`is_major_event` 與 `effective_star_timestamp`（查無 `<= T` 紀錄時一律視為基準狀態如 `intact`）。
   - **先到先得（First-Write-Wins）、TiDB 併發行鎖與較晚時間重建**：Transaction 內先對對應父列／實體鎖列執行 `SELECT ... FOR UPDATE` 確保同時間線首次寫入嚴格「先到先得」。若玩家 A 先在時間點 `T_A`（例如今天）寫下「燒毀港邊酒館（`ruins`）」，則其他玩家於同時間或更晚時間點（`T_B >= T_A`）不可憑空捏造與既定狀態矛盾的故事（例如聲稱酒館此刻生意興隆），入場與純聊天亦載入 `<= T` 實體狀態注入 `FactNotes` 與 `SceneSnapshot`，讓 GM／NPC 依既定事實反應；但允許玩家在**更晚的時間點（`T_C > T_A`）**透過故事推進重建（`ruins` ➔ `rebuilding` ➔ `rebuilt`）。
   - **較早時間點悖論防禦（世界規則自然阻擋，不可反抗）**：玩家 A 在今天（`T_A`）燒毀酒館，即代表昨天（`T_B < T_A`）酒館必然完好存在（`prerequisite_status = intact`）。若玩家 B 於昨天企圖搶先破壞未來依賴前提，Layer 1 偵測未來依賴衝突後拒絕寫入並觸發 `causality_intervention`（確保 `AllowedBeats` 至少保留 `narrator` 不被吞掉），由 Layer 3 依當前 `WorldPack` 世界觀生成**完全沉浸、無法反抗的世界規則阻擋事件**（例如突降傾盆大雨澆熄火把、巡邏衛兵及時制止、木頭受潮點不著），絕不跳出系統錯誤視窗。
   - **重大事件 NPC 惰性目標重算（時間軸隔離，嚴禁覆寫主表）**：重大世界狀態變更落盤後，系統於 Layer 4 非同步觸發輕量 AI 更新受影響駐點 NPC 的 `short_term_goal` 與暫時駐留地點；**嚴禁直接覆寫 `npcs.short_term_goal`（避免劇透給停留在較早星歷的玩家）**，必須寫入 `world_entity_states`（`entity_type = 'npc'`、`effective_star_timestamp = T_event`），由 `go-chat` 依角色當前星歷 `<= T` 動態解析並維持側欄完全隱藏。
   - **場景實景圖片時間軸（`location_visuals`，比照 `npc_avatars` 模式）**：建立 `location_visuals` Append-Only 星歷時間軸表（`world_id`、`location_id`、`entity_state_id`、`status`、`visual_seed`、`image_url` 存 Cloudflare R2、`visual_prompt`、`effective_star_timestamp`、`source_message_id`），以固定 `visual_seed` 鎖定同地點建築格局與視角（確保「完好酒館」與「焦黑廢墟」維持同一棟建築），並嚴守 `effective_star_timestamp <= T` 因果隔離。沿用 Redis 單工 VRAM 鎖（`concurrency = 1`）與 `ComfyUI (1216×832 寫實攝影風) → Cloudflare Workers AI` 降級；**僅於首次進入無基準圖地點或發生重大視覺狀態變遷（如 `intact` ➔ `ruins` / `rebuilt`）時才背景生成**，一般純聊天與微小天氣變化不重產。
   - **場景天氣時間軸、標準天氣庫與持續時間綁定（`BOB-22` 定案）**：
     - `WorldPack` 外置標準化天氣庫（含 11 語系、戶外物品劣化權重與持續星歷時間區間 `[min_duration_minutes, max_duration_minutes]`）：
       - 晴陰：`晴朗微風`（`120–720` 分）、`陰雲密佈`（`120–720` 分）
       - 風向：`微風轉涼`（`60–360` 分）、`狂風呼嘯`（`60–480` 分）
       - 雨勢：`細雨綿綿`（小雨，`10–180` 分＝10 分鐘～3 小時）、`傾盆大雨`（大雨，`1440–4320` 分＝1～3 星歷日，涵蓋三天兩夜）、`雷鳴暴雨`（`60–360` 分）、`暴風驟雨`（`180–1440` 分）
       - 霧雪：`薄霧瀰漫`（`60–240` 分）、`濃霧瀰漫`（`120–480` 分）、`初雪飄落`（`60–360` 分）、`大雪紛飛`（`720–2880` 分）、`狂風暴雪`（`360–1440` 分）
     - 當某地點於星歷時間 `T_start` 觸發天氣變更（敘事轉場或 UI 快捷切換），系統從對應天氣區間決定 `duration_minutes`（若有合理敘事指定亦夾擊於區間內），於 `world_entity_states` 追加 `entity_type = 'location_weather'`（`entity_id = location_id`、`effective_star_timestamp = T_start`、`state_payload` 含 `weather`、`duration_minutes` 與 `ends_at_star_timestamp = T_start + duration_minutes`）。
     - **先到先得與自然結束**：在 `[T_start, ends_at_star_timestamp]` 區間內該地點天象鎖定（其他玩家於同區間聲稱衝突天氣或點擊快捷按鈕，一律觸發 `causality_intervention` 自然維持既定天氣並顯示零出戲提示）；超過 `ends_at_star_timestamp` 後天候自然結束，允許恢復基礎天候或開啟下一場天氣事件。
     - **地點編年史 API**：`laravel-api` 提供 `GET /v1/locations/{locationId}/timeline`（整合地點結構變遷與天氣編年史，嚴守 `<= T` 因果隔離與 11 語系投影）。

---

## 6. 多語言系統（11 語系、英語基準存儲與翻譯快取）

*(演進來源：`BOB-7` ➔ `BOB-24` 定案)*

1. **支援 11 種遊戲常用語系（繁／簡分開，預設英語 `en`）**
   - `en`（英語 — 預設與 DB Canonical 語系）、`zh-CN`（簡體中文）、`zh-TW`（繁體中文）、`ja`（日語）、`ko`（韓語）、`es`（西班牙語）、`pt-BR`（巴西葡萄牙語）、`fr`（法語）、`de`（德語）、`ru`（俄語）、`id`（印尼語）。
   - 自動偵測瀏覽器語系（無匹配則回退 `en`），並提供介面手動切換語系。
2. **雙語存儲、跨語系即時翻譯、無劇透專有名詞鎖定表與快取**
   - 資料庫同時儲存**原文**與**英語基準版**。
   - 玩家讀取歷史訊息時，若未切換語系則直接拉取自己的原文；若切換語系或不同語系玩家同場對話（例如對方輸入日文），由語言模組自動翻譯成對應語系並**將翻譯結果快取持久化**（避免重複翻譯耗額度）。
   - 介面須支援**切換檢視原文**（方案 A）。
   - **無劇透・語境專有名詞鎖定表（Proper Noun Glossary）**：去程翻譯（玩家原文 ➔ 英文基準）、回程翻譯（旁白／NPC 英文輸出 ➔ 目標語系）及歷史補翻譯時，語言模組須動態注入該房間當下的已知專有名詞雙向對照表，涵蓋**在場與駐留 NPC 全名與短名**（`canonical_name` ⇄ `translations`）、**當前地點名稱**（`locations.canonical_name` ⇄ `translations`）與**可見世界物件／物品名稱**。**嚴格遵守認知隔離（§2.1 & §3.1）**：僅當玩家自取本名／稱呼已親口揭露並寫入 `npc_character_knowledge` 時，方可加入該房間公開稱呼對照；**未揭露的玩家個人本名絕對禁止進入翻譯詞彙表或任何 Prompt**。命中詞彙表的專有名詞必須原樣對應指定譯名，嚴禁將人名意譯為普通名詞（例如「雷恩」誤譯為 `rain`）或重新音譯變形（例如 `Raine` 誤譯為「阮」）。
   - **未知／玩家新自創人名翻譯策略（方案 A 定案）**：針對未命中已知詞彙表的玩家自由輸入新自創人名或專有名詞，去程轉譯為英文基準版時採**穩定音譯拼寫（嚴禁意譯為普通名詞，且不在純英文內容夾雜原文括號）**；一旦該名字成為玩家已揭露稱呼（寫入 `npc_character_knowledge`）或觸發動態建檔為 NPC，即固定寫入該角色／NPC 的 `canonical_name` 與原文對照至鎖定表，確保後續全場雙向翻譯前後一致。

---

## 7. AI 模型算力路由、混合備援與除錯日誌原則

*(演進來源：`BOB-20` 討論定案)*

- **文字推論統一自動備援鏈（含世界 GM 與 NPC 對話）**：
  - 優先順序為：**Groq（#1）➔ OpenRouter（#2）➔ 選配雲端免費 Provider ➔ 本地 Windows 11 Ollama（`qwen3:14b`，末位備援）**。
  - 額度／Token 耗盡（HTTP `429` / `402`）或 `5xx`/逾時時自動進入冷卻並無縫切換下一節點（非串流 JSON 呼叫可當下重試切換不中斷流程）；100% 保留給遊戲核心引擎，Linear 需求討論與開發仍由 Antigravity 親自處理。
  - 本地 `OllamaProvider` 預設參數 `think: false`（僅複雜 Layer 2 編舞／時間軸因果重算按需開啟 `think: true` 並剝除殘留 `<think>` 標籤）、結構化結算 `temperature: 0`，單次 HTTP 逾時預設 **`120s–150s`**。
- **產圖引擎與 16GB VRAM 互斥排程**：
  - 本地 Windows 11 ComfyUI（寫實攝影風）作為主要生圖引擎，離線或逾時自動降級回 Cloudflare Workers AI 或預設佔位圖；產出結果一律直傳 Cloudflare R2（不依賴容器本地硬碟）。
  - 由於本地 16GB VRAM 無法同時常駐 `qwen3:14b` 與 ComfyUI SDXL，統一透過 **Redis Sentinel 分散式單工鎖（`concurrency = 1`，鎖 Key `lock:gpu:win11` 附 TTL 與續約）** 協調，並嚴格執行**雙向顯存卸載**（Ollama 切換前送 `keep_alive: 0`，ComfyUI 完成抓圖或失敗降級前呼叫 `POST /free` 釋放顯存）。
  - **寬容等待窗口與伺服器端防連點**：搶鎖＋本地推論總上限預設 **`180s`**（涵蓋 ComfyUI 卸載後重新載入 `qwen3:14b`）；後端對同 `(room_id, character_id)` 維護回合進行中護欄並發送 `turn.status`（`thinking` / `waiting_gpu` / `idle`），防止重複請求打亂對話時序。
- **LLM 除錯黑盒子紀錄（`llm_logs`）**：
  - 僅供工程除錯回放 Prompt／Raw JSON 與耗時觀測，不影響玩法亦不對玩家顯示；**嚴格保留 7 天自動清理**（每日批次刪除），並對超長欄位安全截斷，避免耗盡 TiDB 免費儲存空間。

---

## 8. 沉浸式 UI 與敘事體驗設計原則（Immersive UI Design Principles）

*(核心準則：以「深入體驗、零出戲」為最高標準)*

1. **嚴禁程式／工程術語外洩至玩家介面（Zero Out-of-World Jargon）**
   - 玩家主介面（包含下拉選單、標籤、按鈕、提示文案、狀態列與對話框）**禁止直接出現** `offset`、`Append-Only`、`scene.update`、`WSS`、`WebSocket`、`JSON`、`HTTP`、`Enum`、`API`、`null`、`undefined` 或任何原始欄位名／內部事件名，亦**不應出現規格討論過程的工程詞彙**（例如創角送出按鈕應為「建立角色並啟用」，而非「鎖定創角」）。
   - 所有系統機制必須轉譯為符合中世紀奇幻世界觀的敘事語彙（例如：「永不抹除的冒險履歷」、「酒館傳訊連線中」、「述說中…」）。
2. **曆法與歷史紀年必須符合世界觀語境（禁止顯示 `offset` 與負數年份）**
   - 王國曆法下拉選單不可顯示 `offset -1000` 等工程公式，應顯示世界內紀年說明與當前換算年分（例如：`奧瑞恩王國曆（奧瑞恩曆 100 年）` 或 `奧瑞恩王國曆（奧瑞恩建國前 100 年）`）。
   - 換算當地年份 `localYear = starYear + year_offset` 時：
     - `localYear > 0` ➔ 顯示 `<紀元名> ${localYear} 年`（例：`奧瑞恩曆 100 年`）
     - `localYear === 0` ➔ 顯示 `<紀元名>建國元年`
     - `localYear < 0` ➔ 顯示 `<紀元名>建國前 ${Math.abs(localYear)} 年`（例：`奧瑞恩建國前 100 年`，**嚴禁出現 `-100 年`**）
   - 若長壽角色的出生星歷推算至 `<= 0`，顯示為 `星歷前 ${Math.abs(year)} 年`（`0` 為 `星歷元年`），不得顯示負號。
3. **統一敘事語氣與視覺沉浸感**
   - 錯誤訊息、空狀態、確認視窗與載入提示皆以「冒險者公會／旅人日誌」的世界觀口吻撰寫，避免冰冷的技術報錯字樣讓玩家出戲。
4. **開發者／作品集輔助資訊與遊戲沉浸區隔離**
   - 如即時 AI 引擎狀態、雙引擎歷史壓測等屬技術展示需求的功能，應保持低調收合或置於輔助區塊，絕不把內部技術術語混入遊戲設定選單與故事敘事流程中。
5. **世界公開狀態摘要與場景圖呈現（預設靜默、有變動／有線索才顯示）**
   - 嚴禁於前端暴露 `intact`、`ruins`、`world_entity_states`、`hidden` 等工程欄位或系統警告彈窗，改採三處整合沉浸呈現：
     1. **頂部場景列（`.scene-banner`）精簡標記**：地點處於一般完好狀態時不額外加字；僅非預設狀態於 `📍 地點名` 旁以自然語彙括號標註（依語系翻譯，如 `📍 港邊酒館（焦黑廢墟）`、`（重建中）`）。
     2. **左側「當前章節」卡片（`.chapter-card`）「現場見聞」區塊**：頂部嵌入 `<= T` 對應狀態之 `16:10` 寫實場景橫幅縮圖（`location_visuals`）、顯示 1 句依當前語系投影的公開現況摘要，以及 `<= T` 公開可見（非 `hidden`）的地上物件膠囊（最多 3–5 筆，100% 隱藏 `hidden` 物件與未來時間線資料）。
     3. **中央故事流旁白（`.msg-narrator`）**：踏入異動地點或敘事衝突時由旁白自然帶出景象與細節。
6. **回合等待動圖與防過度操作鎖定（`BOB-20` 定案）**
   - 玩家送出發言或觸發場景／時間操作後、於首段文字串流抵達前，對話流底部應顯示**中世紀奇幻風格 SVG/CSS 動態等待狀態卡**（搭配 11 語系零出戲敘事文案，嚴禁出現 `Ollama`、`VRAM`、`Redis` 等工程詞彙；進入 `waiting_gpu` 或等候較久時切換為安撫性敘事提示）。背景生成場景實景圖或 NPC 頭像時僅於對應縮圖框顯示微光動效，不阻擋聊天主視窗。
   - **回合鎖定與安全保底**：回合忙碌期間（`isTurnBusy`）鎖定會引發時序衝突的操作（送出訊息、Enter 送出、切換角色、右側天氣／時間推進／時辰／自訂移動、模糊時間確認卡連點），同時保留自由捲動對話紀錄與檢視左側唯讀身份卡／行囊／NPC 列表；除依後端 `turn.status: "idle"` 與斷線事件即時解鎖外，前端設 **`200s` 保底超時解鎖**，確保極端網路異常下按鈕不致永久鎖死。

---

## 9. 多題材經濟、多幣別錢包與純文字交易鐵則

*(演進來源：`BOB-17` 定案；核心設計：多幣別自動找零 ＋ 金塊實體道具 ＋ 純文字 ACID 結算 ＋ 預留未來裝備數值)*

1. **多幣別帳本（`currencies` / `wallets`）與實體物品（`item_templates` / `inventories`）雙軌切分**
   - **世界貨幣定義（`currencies`）**：綁定 `world_id` 自由定義該世界之 0～N 種流通幣制（`denominations JSON` 定義階級與多語系標籤，支援多王國貨幣、星際信用點；無貨幣世界可完全留空不啟用）。
   - **Storing 中世紀貨幣與物價錨點**：以「**酒館一餐 = 10 銅幣**」為錨點，採百進位：`1 銅幣 = 1`、`1 銀幣 = 100 銅`、`1 金幣 = 10,000 銅（100 銀）`。
   - **通用錢包（`wallets`）與多王國幣制隔離**：採 `id (CHAR(26) ULID)` 為主鍵與複合唯一鍵 `UNIQUE(world_id, owner_type, owner_id, currency_id)` 存最小單位 `BIGINT`（玩家角色與 NPC 共用經濟系統），花費同幣制貨幣時自動進位與找零；跨王國不同 `currency_id` 採獨立餘額列，**預設不跨幣別自動匯兌扣款**（除非劇情於錢莊／商人進行兌換結算）。
   - **起始資金與單一真源（Single Source of Truth）**：世界預設起始零用錢外置於 `WorldPack.starting_character_policy`（中世紀旅人預設 `50` 銅幣，足以應付酒館點餐消費）；白名單創角選中之 `visible_equipment` 同步寫入 `inventories`（壓上 `starting_star_timestamp`），既有人物與預設 NPC 資產亦做冪等種子回填。**`inventories` 為手持與穿戴物品的 Single Source of Truth**，角色唯讀 API 聚合回傳行囊與持有狀態，不與 `visibility_profile` / `identity_card` JSON 產生雙寫不一致。
   - **金塊（`gold_bar`，官方估值 `1,000,000` 銅幣）必為實體道具**：高面額金塊、銀票、寶石與所有武器／道具一律存於 `inventories`，不參與錢包自動找零（避免偏遠小店找零出戲，並天然製造露白搶劫／兌現等劇情鉤子）。
   - **物品、11 語系與未來裝備數值預留**：`item_templates` 含英文基準 `canonical_name` 與 `translations JSON`，並預留 `rarity_tier` 與 `base_stats JSON`；`inventories` 支援 `owner_type`（`character` / `npc` / `location`）、動態敘事物品（`template_id = NULL` ＋英文基準 `custom_name` 與原文／語系翻譯快取）、`item_status`、`instance_stats JSON` 與 `acquired_star_timestamp`。
2. **純文字沉浸交易、防注入授權邊界與失敗轉旁白**
   - **移除 UI 交易／給予彈窗**：所有交易、贈與、消耗與裝備使用皆以純文字輸入完成，保留情感與文學張力（玩家僅可於唯讀個人卡／行囊檢視自身持有資產，不可手動增減，亦嚴禁對玩家顯示 NPC 錢包與背包）。結算成功後透過 WebSocket 僅向本人角色推播資產更新事件（如 `assets_updated`），即時刷新左側唯讀面板。
   - **Layer 2 兩段式經濟指令萃取**：沿用 `AssetOpType` Enum（`none` / `transfer_currency` / `give_item` / `use_item` / `drop_item` / `pick_up_item`，消耗／使用／穿戴統一走 `use_item`）；`intent_type == asset_action` 時由輕量 JSON Extractor 萃取金額、物品、對象與情感標籤。
   - **Layer 1 ACID 結算、防死鎖與所有權授權邊界**：交由 Layer 1 開啟 TiDB Transaction（雙方同時上鎖依 `(owner_type, owner_id, currency_id)` 字典序執行 `SELECT ... FOR UPDATE` 防死鎖）驗證餘額與物品；**嚴格驗證所有權（玩家發言僅能主動處分 `from_type == "character" && from_id == current_character_id`，絕不可藉由 Prompt Injection 從 NPC 帳戶扣款）**。**僅在「同回合玩家剛付款需找零」或「Layer 2 / NPC 意圖層明確決定主動贈與／交易交付」且經後端規則驗證時**，才允許從 NPC 帳戶原子轉出；因 NPC 錢包對玩家 100% 隱藏，現階段作為不揭露數字的後端狀態池。
   - **餘額／物品不足轉失敗旁白**：驗證失敗時直接 Rollback，**嚴禁跳出系統報錯視窗**，改由系統生成「失敗旁白」（如「你翻遍口袋卻湊不出 50 銅幣」）寫入故事流並交由在場 NPC 順勢反應。
3. **物品離手後的自主命運生命週期（地點＋放置狀態＋動態 NPC 拾取／搶奪＋終結，`BOB-22` 定案）**
   - **全生命週期不斷鏈 Append（`is_trackable = true`）**：凡可追蹤物品於初始取得／創角發放與回填（`acquired`）、交易／贈與易主（`transferred`）、裝備／使用／消耗（`used` / `consumed`）、拆堆（`split_out`）、離手放置（`dropped` / `placed`）、撿回（`picked_up`）、保養（`maintained`）與熔毀（`melted`）時，均須於同一 TiDB Transaction 內同步 Append 寫入 `world_entity_states`（`entity_type = 'item'`、`entity_id = inventory_id`、`effective_star_timestamp`、`state_payload` 含 `from_owner` / `to_owner` 等）。可堆疊追蹤物採**方案 A（實體分批獨立列留存＋UI 同類彙總顯示）**：部分拆分新建列時於 `state_payload` 記錄 `parent_inventory_id` 與 `split_quantity`（預留 `source_items` 結構相容未來合堆）。
   - **具體地點與放置姿態雙層定位**：當物品被丟棄、藏匿或放置於場景（`owner_type = 'location'`）時，必須同時記錄**具體地點（`owner_id = location_id`，如城堡大廳、古戰場、港邊暗巷、荒原）**、**放置狀態（`placement_state`：`on_ground` / `on_surface` / `embedded` / `hidden` / `stored` / `submerged`）**、英文基準細節（`placement_note`）以及**離手星歷時間（`dropped_at_star_timestamp`）**。
   - **可追蹤物品分級（防膨脹）**：具追蹤價值之實體物品（武器、防具、金塊、具名道具，`is_trackable = true`）走完整星歷時間軸與命運推演；普通消耗品／雜物（`is_trackable = false`）離手超過 `1440` 分鐘（1 星歷日）於惰性結算時直接標記腐壞清除（設定 `terminated_star_timestamp`），不寫入 `world_entity_states`、不觸發建角。
   - **跨時間線在場投影、當場撿回 vs 離場惰性命運推演（Lazy Fate Resolution，0 背景空轉）**：
     - 角色尚未離開或短時間回頭時，若物品尚未被奪走，可直接撿回並追加 `picked_up` 時間紀錄；當較早時間點角色處於 `T_drop <= T < T_stolen` 造訪該地時，依 `world_entity_states`（`<= T`）還原當時仍在場之視覺投影，但若企圖撿起／藏匿／破壞而與未來既定失竊／易主／熔毀前提衝突，Layer 1 觸發 `causality_intervention` 由世界規則自然阻擋（如小偷搶先奪走逃入暗巷）。
     - 角色離開後不在背景空轉；待任何玩家重訪該地點、觸發重大區域事件或查詢物件履歷時，依「**經過星歷時間 `ΔT` × 重疊期間 `location_weather`（雨水／暴雪／強風加速風化，室內完好環境避雨不計淋雨劣化）× 地點屬性（`security_level`、`traffic_level`、`environment_type`）× 放置狀態（如 `hidden` 大幅降低發現率）× 物品價值**」結算命運：
       - **荒原／人煙罕至**：無人發現，留在原地但隨時間與環境劣化（`condition_score` 下降、未保養進入 `weathered` ➔ `rusty`，最低保留下限 **`15`** 不憑空消失）。
       - **治安良好（城堡／酒館）**：易被衛兵、僕人或掌櫃收作失物招領（`safekeeping`）或暫代保管。
       - **治安不良（暗巷／戰場／匪區）**：當場或短時間內高機率被小偷／拾荒者奪走或撿走。
   - **小偷／拾取者 100% 必為真實 NPC**：凡發生「當場被小偷搶走」或「離場後被未知人物撿走」，**嚴禁只以空泛旁白帶過**；系統必須指派當地合適之既有 NPC 或**立刻動態建檔 1 位全新 NPC**（`is_dynamic = true`、`home_location` 預設綁定案發地點或同城區暗巷，沿用 `AssignNPCAgeAndLifespan` 寫入登場年紀與種族壽限、6 維度性格、異常經歷、寫實頭像與認知表，單回合背景生圖排程上限 `3` 張並 100% 隔離原失主資料），將物品所有權轉移給該 NPC（`owner_type = 'npc'`）：
     - 若該 NPC 留作自用（如冒險者、鐵匠、衛兵），會定期保養使品況提升（`maintained`），未來玩家遇見他時可認出該物品。
     - 若該 NPC 銷贓、拆解或送爐熔毀，則寫入 `destroyed / melted` 與 `terminated_star_timestamp`，**該物品的時間軸正式終結**（後續時間點不可再憑空出現，較早時間點亦受世界規則因果阻擋保護）；該小偷 NPC 記憶仍保留作案與銷毀經過供追查對質。
   - **物品星歷履歷唯讀查詢 API**：`laravel-api` 提供 `GET /v1/items/{inventoryId}/timeline`（支援 `world_id`、`locale`、`as_of_star_timestamp` 嚴守 `<= T` 隔離），比照 `§8` / `§10` 投影為 11 語系自然敘事描述，嚴禁曝光 NPC `internal_thought`、6 維度性格數值、好感度與工程枚舉。

---

## 10. 獨立「角色故事書（Character Storybook）」觀察者閱讀頁

*(產品定位：「每個角色都是一本書」— 觀察者維度的獨立小說圖書館)*

1. **維度分離原則（角色無權看、玩家可全覽）**
   - **故事書是獨立於遊玩介面的專屬頁面**：在遊戲內遊玩的角色（如角色 B）**無法查閱故事書**，嚴格維持遊戲內 100% 星歷因果隔離與資訊隔離；而**玩家本人**以「觀察者維度」進入故事書頁面，可隨時瀏覽世界中任意玩家角色與 NPC 的專屬故事書。
2. **小說化排版與自動分章**
   - 呈現方式比照小說（整合旁白、動作、台詞交錯，非聊天室氣泡），並依地點轉換、星歷時間推進或重大事件自動切分章節，由背景輕量 AI 生成多語系章節標題。
3. **資料結構相容與資訊隔離**
   - 保留既有 `chat_messages`（不破壞 ULID 游標分頁與雙引擎壓測 OpenAPI 契約），擴充 `entry_type` / `chapter_id`，並新增 `chapters` 與 `story_participants` 多對多關聯表以支援任意角色／NPC 視角檢索而不重複存文。玩家角色與 NPC 故事書封面／章節人像統一透過 `actor_avatars` 依 `effective_star_timestamp <= T`（章節則依 `chapter.start_star_timestamp`）解析呈現。
   - 公開故事書僅呈現已發生的公開敘事，**嚴禁曝光 NPC `internal_thought`、未公開秘密與隱藏系統數值**。

---
name: storing-game-rules
description: Canonical worldbuilding, gameplay rules, and design invariants for the Taleweaving (formerly Storing) medieval fantasy RPG multi-NPC storytelling platform. MANDATORY to read before discussing any Linear feature/issue, writing specifications, or implementing code across laravel-api, go-chat, and vue-web.
---

# Taleweaving 世界觀與遊戲核心規則聖經（Canonical Game Rules）

本文件為 **Taleweaving（中世紀劍與魔法多 NPC 動態敘事聊天室）** 的唯一權威遊戲規則與世界觀規範。
**所有新需求討論、Linear 規格審查與程式碼實作，皆必須嚴格建立並遵守本文件所訂之規則**；除非與使用者明確討論達成修訂共識，否則**嚴禁靜默違反或覆寫以下規則**。

---

## 0. 規則治理與演進守則（Governance）

1. **討論必先讀規則**：每次針對 Linear Issue（開新單、回覆討論、準備開發）或任何遊戲功能展開規劃前，必須先核對本文件。
2. **衝突必須主動揭露**：若新需求與現有規則衝突（例如新單提議讓玩家手動修改數值或直改身份卡），Agent **不可直接迎合改壞規則**，必須主動指出衝突條款，與使用者討論確認要「維持原規則」還是「正式修訂規則」。
3. **定案即同步更新（含玩家指南）**：凡經討論拍板新增或修訂的世界觀／遊戲規則，必須同步更新本文件（`.agents/skills/storing-game-rules/SKILL.md`）與 `AGENTS.md` 摘要；**若該變更影響一般玩家的遊玩規則、操作方式或互動體驗，亦必須一併同步更新 `player-guide/` 對應章節（維持零技術術語的白話玩家視角並補上實戰範例）**，推送至 `azurlanebob/docs` 後並提醒使用者於 NotebookLM 同步對應章節來源，讓所有自動化代理、官方文件站與玩家 AI 助教皆保持最新一致。
4. **無狀態多題材引擎原則（`WorldPack` & `world_id`）**：後端核心敘事引擎（`go-chat`）保持無狀態且題材無關，所有世界觀守門詞、曆法、貨幣制度、種族、職業基準表、創角政策與視覺生圖基底一律外置於資料庫 `worlds`（`WorldPack` 設定層，搭配 Redis 熱快取），所有核心資料表皆帶 `world_id`。本文件為中世紀劍與魔法世界 **Taleweaving（`world_medieval`）** 的權威規則包；未來擴充星際戰艦、科幻或現代題材時，僅需新增 `WorldPack` 設定與獨立前端 UI，不修改核心引擎程式碼。

---

## 1. 核心理念與世界觀基調

- **產品名稱**：**Taleweaving**（講故事為核心的中世紀劍與魔法多 NPC 角色扮演世界；原早期專案代號 `Storing`，於 `BOB-52` 定案更名為 `Taleweaving`）。
- **核心原則**：讓玩家在不脫離劍與魔法大架構下**透過「講故事」自然寫出自己的人生**；不強制單一固定職業，所有身分、技能、裝備、稱號與關係皆隨劇情自然演化。
- **入口與帳號**：Google 單一登入（GIS）；**一個帳號可以建立並切換多個角色**（「講故事的人可以演很多角色」）。

---

## 2. 玩家身份卡鐵則（全面鎖死、純故事驅動、只增不刪）

*(演進來源：`BOB-5` ➔ `BOB-6` ➔ `BOB-7` ➔ `BOB-19` 進階敘事創角與動態種族擴充 ➔ `BOB-32` 玩家身份卡簡化定案 ➔ `BOB-38` 身份與經歷條目清理及 `suspected` 裁決例外定案)*

1. **定案後全面鎖死唯讀（不可手動竄改或編輯，僅限規定範圍內刪除誤判）**
   - 角色建立完成後，玩家**不可手動輸入或編輯**身份卡上的任何能力、職業、裝備、金錢、稱號或小傳；前端僅提供**唯讀身份卡／行囊檢視**與**「建立新角色」流程**；後端 `laravel-api` 須鎖住玩家端手動 `PATCH` 改寫身份卡，僅允許後端系統規則、Layer 1 硬邏輯結算與劇情抽取流程寫入。
   - **例外與清理邊界——`suspected` 裁決與「身份與經歷」誤判刪除（`BOB-38` 方案 2 定案，身份卡與 NPC 認知解耦原則）**：玩家 `identity_card` 之「身份與經歷」（`names`、`origins`、`titles`、`skills`、`passives`、`items`）本質上是供玩家整理與記錄角色定位的筆記結構，**與 `npc_character_knowledge`（NPC 獨立認知）及實體經濟行囊 `inventories` 架構解耦**（NPC 對話僅依公開外觀 `visibility_profile`、實體經濟／行囊與各自 `npc_character_knowledge` 反應；僅 `layer3_performer` 防劇透遮罩與 `extractor` 上下文比對會讀取身份卡）。因此嚴格區分「公開外觀裝備／過往正史」與「現行私人筆記」之鎖定等級：
     - **嚴格唯讀鎖死（`403`）**：所有 `status === 'historical'`（過往經歷）、誕生年份／年齡、以及公開外觀裝備 `visible_equipment` 的 `confirmed` 條目維持全面鎖死唯讀，嚴禁手動刪除或修改。
     - **`suspected` 條目雙選項裁決（含 `visible_equipment` 與私人筆記 6 欄）**：針對狀態為 `suspected` 之待確認條目，開放角色擁有者透過專屬裁決 API（`POST /v1/characters/{id}/suspected-entries/resolve`）與 UI 雙入口（左側欄 `疑似 ▾` 快捷氣泡 ＋ `CharacterCardModal` 行內二次確認）自主裁決：
       - **保留（移除疑似）**：將該筆 `suspected` 條目轉為 `confirmed`（同步移除 `suspected_fields` 標記並寫入確認事件至 `card_history`），但**不改動或覆寫任何 NPC 既有的 `npc_character_knowledge` 記憶**。
       - **刪除誤判**：真實刪除該筆誤判紀錄。
     - **「身份與經歷」現行 `confirmed` 條目開放二次確認刪除（`BOB-38` 方案 2）**：由於系統抽取或歷史資料偶爾會產生直接落為 `confirmed`（白字）的誤判，開放玩家對 `names`、`origins`、`titles`、`skills`、`passives`、`items` 之現行 `confirmed` 條目執行行內二次確認**刪除**（不提供「保留」鈕，亦不開放手動編輯／新增），無須動用 DB 腳本清理舊資料；`visible_equipment` 與所有 `historical` 仍嚴格鎖死。
     - **刪除實作與精準清理規範**：執行 `delete` 時從 `identity_card`／`visible_equipment`、`suspected_fields` 與對應 `card_history` **真實刪除**該筆條目（若刪除 `names` 導致失去現行名字且曾覆寫 `player_characters.name`，自動回退至其餘有效名字或世界預設稱呼「無名旅人」）；同時**精準連帶清理** `npc_character_knowledge` 中同角色同世界下 `(is_suspected = true OR fact_category = 'suspicion')` 且內容吻合該詞條的誤判紀錄，不影響其他正常 NPC 記憶。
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
       - **起始武器／裝備（戰鬥兵器凡品降級 vs 傳家寶／紀念物保留）**：戰鬥武器與防具受 `max_starting_equipment_tier`（預設 Tier 1 凡品）約束；若描述超出階級的神兵利器，系統自動接地氣降級為符合階級的凡品並寫入 `inventories`（手持／穿戴 `equipped` 同步曝光於 `visibility_profile.visible_equipment`；收納於包內 `carried` 對 NPC 第一眼隱藏；待未來實作完整裝備數值系統後再於故事中獲取高階裝備）。**高價值紀念物／家族信物／傳家寶（`heirloom` / `keepsake`）與戰鬥兵器區分**，不走武器降級，完整保留其具真實估值（`base_value`）之實體道具於 `inventories`，供玩家後續於故事中自由決定珍藏或典當變現。
       - **起始金錢（不設上限）**：允許扮演貴族或富商沒落等高財富開局，不設金額硬上限；流通零錢寫入 `wallets`，大額財富依世界邏輯轉為 `gold_bar` 金塊實體道具或票據融入 `inventories`，並自然承擔露白與治安風險（未提及財富時預設 `50` 銅幣）。
       - **起始背景專長**：上限 `1–2` 項基礎生活／背景特質，對所有 NPC 維持隱藏並押上創角星歷時間。
   - **創角必選「起始星歷日期＋時段」與「角色年齡」＋選填「起始場景」**：
     - 所選時間為角色開始展開故事的**遊戲起始星歷時間**（創角介面僅選到**年／月／日**，時段改選 **早上／中午／下午／晚上**，不需手動輸入時分秒；系統自動對應至星歷基準時刻：`早上 08:00`、`中午 12:00`、`下午 15:00`、`晚上 20:00`，預設 `星歷 1100 年 1 月 1 日 早上`，歷史年代預設集待日後擴充），**不是出生時間**。
     - **不限定年齡範圍**（支援如人類死靈法師以黑暗魔法長壽等設定，年紀僅代表角色在故事裡存在的時間），定案後隨身份卡鎖死唯讀；系統自動以「**所選起始星歷時間 − 年紀**」反推記錄角色的**出生星歷時間**。
     - **選填起始場景（`starting_location`，未選則預設世界預設據點如「港邊酒館」）**：創角介面（快速與進階模式皆適用）提供世界既定地點下拉清單與自訂起始場景輸入，經 `WorldPack.forbidden_concepts` 守門驗證後鎖定寫入；未填寫時預設於 `WorldPack.default_scene.location`（港邊酒館）開局，選擇非酒館起點時不載入酒館駐點 NPC。若角色選定之 `starting_star_time` 早於該建築據點之動工／落成星歷（`T < built_at`，例如選星歷 400 年於港邊開局），系統自動讓角色落腳於該座標的原始自然空地（如 `港邊空地`），不載入未來建築與尚未誕生之駐點 NPC。
   - 採用結構化 Enum Key 與系統校驗值，以確保多語言（11+ 語系）精準翻譯並維持世界觀一致性。
3. **純故事更新與上下文判定**
   - 所有身份、技能、裝備、被動、名稱與稱號的更新，一律由 `go-chat` 透過聊天故事背景語意抽取觸發。
   - **模糊語句不改卡**：必須結合上下文確認明確事實才寫入，不可因玩家隨口一句模糊話就亂改身份卡。
4. **只增不刪＋強制記錄星歷時間點**
   - 身份卡紀錄採 **Append-Only（只增不刪）** 原則，且**每一筆異動皆必須壓上遊戲星歷時間點**（以保留角色成長軌跡，例如從劍士轉職成騎士）。
   - **左側「玩家身份卡」側欄與「查看詳情」呈現規範（`BOB-32` 定案）**：
     - 左側「玩家身份卡」側欄之「公開外觀（`visible_equipment`）」與「身份與經歷（`names`／`origins`／`titles`／`skills`／`passives`／`items`）」**僅顯示現行有效項目（`confirmed` ＋ `suspected`）**，隱藏已標記為過往（`historical`）的刪除線項目；其中「身份與經歷」依星歷／建立時間**由新到舊**排序後顯示**最新 10 個**（超出時保留 `+N 項` 提示），最下方故事背景形容（`backstory`）完整保留。
     - 「查看詳情」彈窗（`CharacterCardModal`）**預設僅顯示現行有效項目**，並提供**「查看過往紀錄」摺疊展開開關（預設收合）**以供查閱 `historical` 項目與 `card_history` Append-Only 時間軸履歷，兼顧版面簡潔與歷史追溯鐵則。
     - 故事抽取引擎（`go-chat` `extractor.go`）須嚴格隔離「主角本人 vs 其他在場 NPC／旁白」，禁止把他人外觀、遭遇或身體裸露狀態抽成主角 `titles`／`visible_equipment`；`markOrAddSuspected` 移除 `default -> Titles` 隱式歸類且 `suspicions` **嚴禁憑空在身份卡新增原本不存在的條目**（若卡片無該條目僅能寫入高疑心 NPC 的 `npc_character_knowledge`）。同時須拆分頓號／逗號串接之 `visible_equipment` 與 `items` 詞條，過濾純身體／外觀描述（歸入 `appearance_notes`）與人物／NPC／護衛詞條避免誤入 `items`，並停止在 `field === 'name'` 時把自報姓名鏡像重複寫入 `card.Titles`。
5. **疑似／矛盾項目標記「懷疑屬性（Suspected）」**
   - 當玩家對不同 NPC 報出多個名字、或出現未證實／彼此矛盾的設定（例如外觀陰暗卻自稱聖騎士）時：
     - **全部保留列出**，但加上「懷疑／未確認（`suspected`）」狀態屬性；
     - 前端以明顯視覺區分（例如**灰階標示**）呈現其不明確狀態，並依 `§2.1` 例外條款提供玩家自主「保留（移除疑似）」或「刪除誤判」之裁決入口（`visible_equipment` 的 `confirmed` 條目與全欄位的 `historical` 條目維持唯讀鎖死，私人「身份與經歷」現行 `confirmed` 條目亦開放二次確認刪除誤判）。

---

## 3. NPC 獨立認知網、個性與人生目標

*(演進來源：`BOB-5` ➔ `BOB-6` ➔ `BOB-8` ➔ `BOB-12` ➔ `BOB-16` ➔ `BOB-24` ➔ `BOB-27` ➔ `BOB-34` ➔ `BOB-42` ➔ `BOB-44` ➔ `BOB-46` ➔ `BOB-47` ➔ `BOB-48` ➔ `BOB-53` ➔ `BOB-54` 修訂定案)*

1. **公開外觀 vs 隱藏能力、年齡與名字嚴格隔離（Information Asymmetry）**
   - NPC 第一眼**只看得到**角色公開外觀（種族、體形、性別、外貌風格、外顯裝備；若無特別強調則視為**一般長相**），並據此客製化對話；**不可主動將角色名稱（`name`）或真實歲數當作公開外觀直接洩漏給尚未認識該玩家的 NPC**。
   - 角色名字、真實年齡／出生星歷、隱藏能力、背景與秘密（如會打鐵、其實是聖騎士或活了數百年的死靈法師）**預設對所有 NPC 不可見**；NPC 僅能從外貌旁觀猜測年紀感，須經玩家親口告知或對話問出後寫入 `npc_character_knowledge` 才可見，嚴禁 Prompt 劇透。
2. **NPC 綁定獨立認知條件＋多來源多日期紀錄（`npc_character_knowledge`）**
   - 認知紀錄綁定 `(world_id, npc_id, target_character_id)` 並支援 `visibility`（`'character'` / `'world'`），只有透過「玩家親口告知」、「其他玩家轉述」、「其他 NPC 轉述」或「現場目擊」才會寫入該 NPC 的認知表。
   - `go-chat` 推論讀取採 `WHERE world_id = ? AND npc_id = ? AND (target_character_id = ? OR visibility = 'world') AND (learned_star_timestamp = 0 OR learned_star_timestamp <= ?)`，確保 `world_id` 與星歷因果隔離；玩家個人端認知列表（`listNpcKnowledge`）僅回傳 `target_character_id = ?` 的紀錄，不混入未綁定該角色的 `world` 傳聞。
   - **允許同一個情報保留多筆紀錄**，每筆皆須押上**遊戲星歷時間**（含可排序的星歷時間戳記）與**情報來源處**。
   - **角色變動不洗掉 NPC 舊認知**：若角色外觀／言行與 NPC 既有認知產生反差（例如自稱聖騎士但外觀極為陰暗），NPC 認知會加上「**懷疑**」並自然接梗反應，絕不直接覆寫歷史記憶。
3. **NPC 資料庫化、英文基準名單一真源、7 維度性格、人際評價網與動態登場**
   - **NPC 英文基準名與多語系單一真源（`canonical_name` ＋ `translations`）**：**廢除「共用預設 NPC」特例**——全服所有 NPC（包含創世既有住民如 `npc-innkeeper` `Innkeeper · Irene`／`老闆娘・艾琳` 與 `npc-knight` `Wandering Blade · Raine`／`流浪劍士・雷恩`，以及故事動態登場 NPC）皆是單一共享星歷時間線裡的真實個體（無每房／每人複製副本或特權豁免）。於 `npcs` 資料表與領域模型均須具備英文基準全名（`canonical_name`）及 11 語系名稱對照（`translations JSON`）作為 Single Source of Truth，消除前後端雙份硬編碼落差。動態建檔 NPC（`SpawnedNPCSpec`）建立時須一併產出 `canonical_name` 與當前房間語系譯名寫入 `translations`。LLM 扮演 Prompt、Layer 2 導演編舞與英文推論全面使用 `canonical_name`（附短名），點名快篩與轉場識別同步支援 `canonical_name`、英文短名與 `translations` 各語系別名。
   - **NPC 動態取名／改名／揭露真名（`npc_identity` 時間軸、`<= T` 與認知隔離，`BOB-48` 定案）**：當既有 NPC 在劇情中被正式取名、改名或自報真名，且經完整回合（玩家發言＋旁白＋在場 NPC 回應）確認成立接受時（單方取名遭 NPC 拒絕不成立），於 Layer 4 通過既有 `WorldPack.genre_rules.forbidden_concepts`（`isOutOfWorldTextWithWorld`）與 `isNarrativeClauseNotNPCName` 世界觀守門（違規現代／惡搞命名不寫入時間軸，改由 NPC 自然疑惑拒絕），並以 Append-Only 寫入獨立 `world_entity_states`（`entity_type = 'npc_identity'`，避免與 `entity_type = 'npc'` 所在位置／生死狀態互蓋；**嚴禁覆寫 `npcs` 主表**），`state_payload` 記錄 `name`、`canonical_name`、`translations`（11 語系）、保留原稱呼之 `aliases`（確保舊稱指代續通）、`naming_source`（`named_by_player` / `self_revealed` / `third_party`）與 `witness_character_ids`（在場聽聞或後續經轉述得知之角色清單），並押上 `effective_star_timestamp`。投影嚴格要求 **`effective_star_timestamp <= T` 且觀察者位於 `witness_character_ids`**，方於側欄、`@` 選單、`buildRoomGlossary` 專有名詞鎖定表與後續新訊息改顯新名稱；未聽聞或停留較早星歷之角色仍見原外貌泛稱。對話歷史舊訊息頭像旁名稱（`displayNpcSenderName`）與冒險回憶錄依發話／章節當下星歷（`<= msg_star_timestamp`）維持當時稱呼，不以新名字回蓋舊訊息。
   - 所有 NPC 存於 TiDB，具備獨立 **7 維度性格參數（0–100，`BOB-54` 擴充第 7 維）**：**勇氣（`courage`）、疑心（`suspicion`）、行動力（`proactivity`）、利他性（`altruism`）、外向度（`extroversion`）、直率度（`directness`）、廉潔守信度（`integrity`）**，並搭配外置於 `WorldPack` 的職業基準區間表、**三層目標結構與 4 大當下自我意識**（靜態長期人生目標 `life_goal` ＋ 登場當下正在忙的具體事務 `current_activity` ＋ 隨回合演進並強制具體物理標的定錨之短期盤算 `short_term_agenda`／未解懸念 `pending_hook`；搭配 ① 手邊動作與姿勢連續進度 `activity_state` 防動作失憶重置、② 時辰×天氣×場域之當下作息與器物生活意識、③ 依 7 維性格驅動之耐心節奏與反客為主主動提案權、④ 對自身持有道具 `inventories` 與錢包寬裕度之自我認知；上述內部目標與狀態 100% 後端隱藏、絕不顯示於玩家側欄，僅於 `BOB-53` 專屬除錯後台呈現），以及**外在／內在雙欄人設分離（`BOB-42` 定案）**：`npcs`（與 `SpawnedNPCSpec`）須拆分儲存「外在習慣表現／感官特徵（`outward_demeanor`，如動物的『低鳴警告、夾尾警戒、毛髮易豎』或人物的『總是微笑擦杯、眼神微眯』）」與「深層內在動機／本能驅力（`inner_motivation`，於側欄與前端嚴格隱藏）」。既有僅含 4／6 維度之資料遷移時保留舊鍵值並依職業基準相容補齊 7 維度與預設面具。
   - **天生底色不變 × 特定對象偏心修正（Pairwise Affinity Modifier，`BOB-54` 定案）**：主表 7 維度永遠代表對一般陌生人的天生底色（絕不因跟單一玩家變熟而覆寫主表）；對特定對象 X 互動與 Layer 1 金流結算時，依對 X 之 `affinity` 與 `trust`（單回合增減夾擊 `-15 ~ +15`）動態合成偏心修正值 **`mod = round((0.6 × affinity + 0.4 × trust) × 0.25)`（夾擊 `[-25, +25]`）**，並計算**當下對 X 的有效性格值（`effective_altruism = altruism + mod` / `effective_integrity = integrity + mod` / `effective_suspicion = suspicion - mod`）**——實現「平常對外人一毛不拔（鐵公雞），但對高好感摯友願意自掏腰包墊錢甚至免費幫忙」的人性雙標。
   - **通用人際主觀評價網（`NPC ➔ 玩家角色` ＆ `NPC ➔ 其他 NPC`，`BOB-54` 定案）**：人際關係支援雙目標類型（`target_type = 'character' | 'npc'`），拆分 **`affinity`（好感度 `-100 ~ +100`）** 與 **`trust`（信任度 `-100 ~ +100`）**，並記錄依該 NPC 自身 7 維度性格有色眼鏡產生的 **`evaluation_summary`（1 句主觀評價與應對態度）**（同一行為在不同性格 NPC 眼中會形成「體恤人的豪爽旅人」vs「錢多好騙的肥羊」之差異評價並驅動後續行為；同場或同鎮 `NPC ➔ NPC` 評價同步影響群戲互嗆／防備張力與玩家打聽口碑回應）。為守 `§5.5`／`§5.6` 星歷因果隔離，**`NPC ➔ NPC` 共享評價須以 Append-Only 寫入 `world_entity_states`（`entity_type = 'npc_relation'`，押上 `effective_star_timestamp`）並依觀察者 `<= T` 投影讀取**；對特定角色之 `short_term_agenda`／`pending_hook`／`pending_debt` 獨立綁定 `(world_id, npc_id, character_id)`，嚴禁將對單一玩家的短期盤算回寫覆寫 `npcs.short_term_goal` 主表。
   - **外顯面具（`surface_persona`）**：當 `directness < 40` 時強制賦予表裡不一之外顯面具標籤（如「笑面虎」、「唯唯諾諾」），對外台詞必須維持面具，真實算計只流露於 `internal_thought`。
   - **異常值觸發經歷（Outlier-Driven Backstory）**：動態生角時先依職業基準確定性擲骰讓 NPC 立即登場，各維度 **85%** 落於常態區間、**15%** 觸發異常偏移（超出區間 `±20` 以上，單角最多保留 `1–2` 項異常），再於 **Layer 4 非同步**（或併入該次結構化轉場結果）由輕量 AI 生成 `≤ 50` 字英文基準過往經歷寫入 `npcs.anomalies`（降級時採 `WorldPack` 規則式 fallback 短述）作為永久性格錨點。
   - **NPC 登場年紀、自然壽限與生死先到先得（`BOB-21` / `BOB-22` 定案）**：所有動態建檔 NPC（含小偷／拾取者）皆依 `WorldPack.races` 賦予 `age_at_spawn`、`birth_star_timestamp`、`natural_lifespan_years` 與 `expected_death_star_timestamp`（對玩家維持隱藏、僅透過公開外觀描述呈現歲月感）。無意外時自然活至 `expected_death_star_timestamp`；若發生意外死亡，寫入 `death_star_timestamp` 與 `world_entity_states`（`entity_type = 'npc'`、`status = 'dead'`、`is_major_event = true`），並全程受雙向星歷因果隔離與先到先得保護（較早時間點不可殺死未來已目擊存活／已發生既定死亡前提之 NPC，逾壽限或死後亦不再於較晚時間點憑空現身）。
   - **獨立玩家關係與記憶濃縮**：透過 `npc_player_relationships` 與 `npc_memory_summaries` 統一以複合鍵 `(world_id, npc_id, target_character_id)` 隔離不同玩家角色與星歷時間線。前者記錄認識程度、好感度（`-100 ~ 100`，單回合增減夾擊 `-20 ~ +20`）與印象標籤（數值嚴禁外洩至玩家側欄）；後者保留近 `5–10` 筆（預設 8 筆）`recent_events` 並搭配 `summarized_up_to_message_id` 與 `summarized_up_to_star_timestamp`，更舊事件由背景任務非同步壓縮入 `summary`。
   - **外在表現 vs 內在動機／獨白（`internal_thought`）雙軌硬隔離與 1-on-1 結構化輸出（`BOB-42` 修訂定案）**：
     - **每回合訊息雙軌分離（做法 B）**：無論 1 對 1 單角回合或群戲 `scene_beats`，一律改採**結構化 JSON 先分離後推播**——AI 於同次請求分別產出純外在表現（`action`／`dialogue`）與精簡 1 句私密 `internal_thought`（內在動機），由後端驗證並剝除 `internal_thought` 後，僅將乾淨的外在表現寫入公開聊天流與推播至前端（100% 杜絕心理活動於逐字串流中途外洩，並省去回合後二次推論成本）。
     - **Show, Don't Tell 外顯鐵則**：`sentient` NPC 的可見 `action` 僅寫「肉眼可見的神情、眼神與肢體動作」，`dialogue` 僅寫「說出口的話」，禁止將「心想／盤算／懷疑」等心理獨白寫入可見文字。
     - **後端私密保留與 Context 雙軌回餵**：以 `(world_id, npc_id, target_character_id)` 持久化保留近 `1–3` 輪 `internal_thought`（超過 3 輪即捨棄，避免跨 Pod 遺失或跨角串線），且組裝 AI 推論 Context 時**一併納入**該 NPC／生物過往「外在表現（公開）」與「當時內在動機（私密）」維持行為連貫並嚴守跨角隔離。**前端遊玩介面與公開故事書一律預設隱藏**（後端預留 `InsightUnlockChecker` 介面，預設回傳 `false`，待未來 RPG「洞察」等技能條件解鎖）。
   - **單一真實時間線 NPC 時空軌跡（Location-Time Presence Timeline，`BOB-34` 定案）**：全服不存在「共用預設 NPC」；像老闆娘・艾琳只是在創世起始及該段星歷時辰剛好待在港邊酒館的真實住民，才會讓同時間造訪酒館的旅人同時遇見她。**每位 NPC 在每個星歷時間點出現在哪個場景、以及是否正隨特定玩家同行，皆必須 Append-Only 寫入共享時間軸（`world_entity_states` `entity_type = 'npc'`，押上 `effective_star_timestamp`、`location_id`／`location`、`presence_status` 與 `companion_character_id`）並依 `<= T` 因果判定在場**。若某 NPC 在星歷 `T1` 已跟隨角色 A 出門旅行（例如星歷 1000 年隨 A 離開酒館），則同時間或未返程前（`T >= T1`）新角色 B 走進原據點時**不會同時看到他、更不能同時找他出發旅行**；若較早時間點企圖殺死或永久帶離該 NPC 而破壞未來已發生的既定時空前提，Layer 1 觸發 `causality_intervention`（世界規則自然阻擋）。
   - 區分 **駐點住民（`anchored` / `anchored_resident`）**（平時在固定據點活動並依時辰切換早晚敘事狀態的普通住民，如酒館老闆娘・艾琳、流浪劍士・雷恩；同樣適用上述時空軌跡時間軸，若在故事中離場或隨特定角色結伴離開，在返回前即不在原據點）、**隨行夥伴（`companion`）**（僅限在該星歷時間實際與特定角色結伴同行時才隨該角色移動轉場），以及 **流動過客（`transient`）**（動態建檔之路人、酒客、街頭生物）。
   - **NPC 在場實存原則、情境驅動離場與同場景三層呈現（`BOB-47` 修訂定案，取代 `BOB-27` 固定時數原地蒸發規則）**：
     - **取消同場景超時蒸發**：`transient` 僅代表「尚未固定駐點／未同行」之定位狀態，**廢除同場景固定小時數（`active_until_star_timestamp`）倒數自動隱藏機制**；只要 NPC 在 `world_entity_states` 的位置仍位於本場景、未死亡且未觸發離場事件，即視為仍在該場景。玩家或旁白明確描述帶著在場 NPC 同行／繼續上路時，自動將其 `mobility` 升級為 `companion`（仍受雙向星歷因果保護）。
     - **情境驅動離場 ＋ 必附離場交代 ＋ 防幽靈 NPC 硬約束**：離場須由真實情境觸發——① 劇情明確道別／趕走／分道揚鑣；② 未建立深交（非 `companion`／未相識）的 `transient` NPC 連續 **5 輪** 完全未被玩家理會、互動或提及（**純旁白／`/narrator` 回合不列入此 5 輪計數**）而覺得無趣／自行離去；③ 時辰／作息到了離開（例如打烊散場）；④ 玩家移動轉場時未同行之駐點／過客留在原場景。**凡在玩家停留期間觸發離場（含作息散場與冷落離去），當輪必須產出旁白或臨別動作自然交代（絕不靜默蒸發）**，同步寫入 `world_entity_states`（`<= T` 因果隔離），並於 Layer 3 Prompt 顯式注入 `[Not Present / Departed]` 硬約束，禁止留守 NPC 對著空氣繼續與已離場者對話。
     - **NPC 自己換場景徹底不可見鐵則**：若 NPC 是**自己換去其他場景**（依時辰／作息前往他處或劇情明確移動至其他場景），除當輪旁白自然交代動身並於 `world_entity_states` 記錄離場與遷移後的新場景外，**亦不可在本場景的側欄任何區塊（含互動中、同場折疊區及剛離場列表）繼續看到該 NPC**；玩家須前往其新所在場景或於故事中打聽尋回。
     - **左側「在場 NPC」三層呈現與 `@` 全場景搜尋（不憑空刪人，依 `§8` 零出戲呈現）**：
       1. **在場互動中（Focus，預設上限 6 人）**：依 `companion` > 近 1–3 輪剛發言／被提及（超額時彈性保護不截斷） > 核心駐點／近期互動排序；僅 Focus 層進入每輪 Layer 2/3 對話編舞。
       2. **同場其他人物 (N) ▾（預設折疊，附搜尋框）**：仍在本場景但暫未互動之其餘在場人物（維持正常亮色頭像）；於折疊區點選、搜尋叫出或於發言框 `@`（自動補全涵蓋 Focus + Nearby）點名，即自動拉回前景互動。
       3. **本次同場景剛離場（排於未離場頭像下方、頭像變淡＋零出戲「已離去」標籤）**：僅保留「在本場景剛退席／走開、且非明確換去其他場景」的最近 **5 位**；依然可點擊頭像檢視 `<= T` 全身立繪，**不納入**視角代寫膠囊，可於 `@` 選單最下方分區列出方便點名打聽或劇情追回（找回即恢復亮色回到在場區）；玩家移動至新場景後清空前場景剛離場名單。
       4. **分頭行動中旅伴獨立小卡（方案 B，`BOB-54` 定案）**：當旅伴處於暫時分離辦事或等候會合期間，不顯示於當前在場互動區、`@` 或視角代寫膠囊（防止隔空對話），改於左側人物欄最底部獨立顯示變淡旅伴小卡與 11 語系零出戲狀態（如 `前往鐵匠鋪途中`、`位於鐵匠鋪`、`前往港邊酒館會合`、`於港邊酒館等候會合`、`逾時未會合 · 已先行離開`；逾時後保留該狀態小卡直到玩家移動場景或再次碰面時清除），仍可點擊頭像檢視 `<= T` 全身立繪。
     - **NPC 自主道別離場、雙層隨行鬆緊度與 3D 速度綁定分頭辦事軌跡（`BOB-54` 定案）**：
       - **Layer 3 自主退場權與 Layer 1 確定性護欄**：NPC 於短期目標／考驗完成該去忙原定事務、時辰作息到了、遭嚴重冒犯或低 `courage` 遇高 `threat` 逃離時，可由 Layer 3 `SceneBeatOutput` 主動發出退場意圖（`leave_scene` / `move_to_location`），當輪親自演出道別／轉身離開並寫入 `world_entity_states (<= T)`。Layer 1 強制檢查退場護欄：若本輪玩家正點名該 NPC、提問或對峙且無道別／驅趕／敵對決裂，則否決退場；`move_to_location` 目的地必須經 Location Resolver 解析為既有地點或該 NPC `home_location`（解析不到降級為 `leave_scene`，不得任意憑空建場）。
       - **任務同行 vs 親密羈絆雙層隨行制**：保留既有 `mobility = 'companion'` 相容，另以 `companion_tier`（`quest_companion` / `bonded_companion`）與 `companion_purpose` 區分鬆緊度——一般同行（`quest_companion`）於任務完成或回城鎮安頓／過夜時主動道別解除隨行回歸日常；唯有深厚親密關係（`bonded_companion`：伴侶、生死之交、宣誓護衛／僕從，或玩家馴養之寵物／坐騎 `creature`）於日常無特定任務時亦常駐隨行。
       - **分頭辦事三段式速度軌跡與 6+1 種人性帳務結算**：分頭辦事（如交錢與受損裝備去鐵匠鋪修、約於酒館會合）於 `T_split` 先由 Layer 1 ACID 移轉代管錢物至該 NPC 名下（修繕報價外置於 `WorldPack`，依物品 `base_value` × 受損比例並設最低工錢 `5` 銅），再依 `BOB-37` 3D 距離 × 該 NPC 步行／坐騎速度與地形係數寫入時間參數化軌跡（`[T_split, T_arrive)` 趕路 ➔ `[T_arrive, T_leave)` 真實位於辦事店內，**其他玩家角色或提前找來的本人於該時段進店 100% 可見且他會因有約婉拒他人同行**；若店鋪已毀則跳過修繕原物帶回 ➔ `[T_leave, T_reunion)` 惰性結算修繕與前往會合點 ➔ `[T_reunion, T_reunion + 180m]` 會合等候，逾 `3 小時`／打烊未赴約則結束等候攜代管物回歸日常並保留 `timed_out` 小卡提示）。金流**僅由 Layer 1 確定性觸發（嚴禁由玩家文字或 LLM 任意指定 NPC 墊付金額以守 `§9.2` 防盜轉）**，依對玩家之有效 `altruism × integrity × directness × proactivity × suspicion × affinity` 與 NPC 錢包餘額判定：差錢時「④ 錢包不足／`eff_altruism < 35`／`eff_suspicion >= 75` 不墊不修原銀原物退回 ／ ① `eff_altruism >= 75` 且 `directness >= 60` 直爽幫付不計較 ／ ② `eff_altruism 35–74` 且 `directness >= 60` 且 `proactivity >= 50` 先墊錢記 `pending_debt` 當面討錢 ／ ③ `eff_altruism >= 50` 且 `directness < 40` 先墊錢嘴上不催暗記人情（其餘回退④）」；有找零時「⑤ `eff_integrity >= 45` 或 `affinity >= 65` 誠實如數找還 ／ ⑥ `eff_integrity < 45` 且 `eff_altruism < 50` 私吞留入 NPC 錢包（低直率報假帳偷 A 並留私密記憶供查證／威脅抓包；高直率明扣跑腿費）／ ⑥′ `eff_integrity < 45` 且 `eff_altruism >= 50` 順手以找零買小禮物或請客」。
   - **智慧能力（`sentient` vs `creature`）與外觀形態解耦、非人生物行為規範（`BOB-27` ➔ `BOB-42` 修訂定案）**：
     - **智慧／說話能力與外觀形態徹底解耦**：`entity_kind`（`sentient` vs `creature`）與 `can_speak`（`bool`）獨立於種族／外觀形態。故事中允許「外觀非人形但具智慧且會說話」的奇幻存在（如狼形風精靈、元素靈體，標記為 `entity_kind = "sentient"`、`can_speak = true`）：生角邏輯（`resolveCreatureSpecWithWorld`）不得因名稱或外貌含「狼／wolf」等動物關鍵字而無視 LLM 明確給出的 `sentient`＋`can_speak = true` 強制覆寫降級為啞巴 `creature`；動態建檔 Prompt 與生圖基底（`BuildDefaultAppearanceSeedPromptWithWorld`）亦須區分「非人形智慧體」與「人形種族」，不得對狼形精靈等非人形智慧體硬塞 `"humanoid"`、`woman/man` 或旅人服飾。
     - **凡俗非智慧生物／動物（`creature`，`can_speak = false`）**：依 `WorldPack` 生物種族標記（如 `野獸`、`狗`、`馬`，於 `WorldPack.races` 標註 **`playable: false`** 以免污染玩家創角選單），**嚴禁回退填為「人類」**，亦不捏造人類職業與人形面具／人生目標，並套用對應動物壽限與寫實動物攝影風格全身圖。後端可為 `creature` 保留**極簡、非擬人化的「動物本能驅力／警戒傾向」**於隱藏內在動機欄位（例如 `guarded of unfamiliar scent; seeks food`），100% 隱藏不外顯；前台輸出給玩家的可見 `action_only` / `narrator` 描寫**強制採第三人稱純外部感官觀察**（僅寫毛髮豎立、耳朵後貼、尾巴向下縮或輕搖、低沉吠聲、嗚咽、哈氣、後退嗅聞、直視等肉眼可見動作與可聽見聲音），**絕對禁止**出現第一人稱（「我／我的」）與任何擬人化心理推測或內心戲。Layer 2 編舞器與驗證器對 `creature` **嚴禁排入 `dialogue` 或 `interrupt` 台詞節拍**，一律僅以 **`action_only`** 或 **`narrator`** 呈現。
   - **故事動態建檔、指代消歧與群體漸進展開（Dynamic NPC Spawning, Coreference & Progressive Group Expansion）**：
     - **提到就算（Any In-Scene Mention Spawns）**：不論是**玩家發言**、**場景旁白（`narrator`）**或**既有 NPC 對話**中，只要提到當前場景內出現尚未建檔的新在場人物／生物或群體（例如「角落有一桌矮人在喝酒」、「吧台旁坐著一名女精靈」、「門口的白狗」；僅排除純假設、傳聞或不在現場的遠方人物），即刻自動建檔寫入資料庫並綁定當前地點；尚未被玩家主動搭話前設為 `passive`（在場未搭話，不強行插嘴）。
     - **既有 NPC 跨場景指代消歧與禁止覆蓋 LLM 空白生角（`BOB-27` 定案）**：場景轉場 Prompt 須一併提供「同區近期互動或暫時離場的 NPC 名單」供指代消歧（例如玩家說「精靈依然在門口等」應再啟用並移動既有的「美麗的精靈」至當前地點，而非重覆生角）；當 LLM 已看過在場／近期名單並明確回傳 `spawned_npcs: []` 時，**嚴禁再用正則 `heuristicNPCFallback` 強制覆蓋生角**；離線 fallback 亦須排除「依然／正在／還在／等／睡著」等狀態動詞長句，不可把敘事子句誤當 NPC 名字。
     - **群體漸進式展開（先 1 位代表，互動時再補建其餘成員）**：遇複數群體描述（如「一桌矮人」、「幾位年輕的農夫」）時，**初登場先建立 1 位代表性 NPC**（註記其所屬群體與同桌／同行成員情境），**待玩家實際與該代表或該群體互動時，再動態補建該群體剩下的同伴 NPC**（各具獨立外觀、性格與 `(npc_id, target_character_id)` 認知表）；唯有敘事當下即明確分別描寫不同個體時才直接各別建檔。
     - **故事關係自由初始化（廢除正向關係防作弊限制，`BOB-44` 修訂定案）**：玩家透過故事描述讓新 NPC（如重病親人、老管家、恩師、摯友或宿敵世仇）登場時，不強制從 `affinity = 0`（陌生人）起跳；`SpawnedNPCSpec` 支援依劇情脈絡直接初始化 `initial_acquaintance_status`（`stranger` / `acquainted` / `friendly` / `close` / `hostile`）與合理初始好感 `initial_affinity`（夾擊於 `[-100, +100]`），讓親情羈絆或世仇張力於登場當下即與 `threat`／`choreographer` 連動。若劇情明確交代雙方本就相識（如家人／舊友／宿敵），系統僅同步將該關係線索寫入**該名專屬 NPC** 的 `npc_character_knowledge`（仍嚴守對其他無關陌生 NPC 與世界共享池之資訊隔離，不洩漏未公開玩家本名）。
     - **世界觀與認知隔離護欄**：所有動態建立之 NPC 皆須嚴格遵守當前 `WorldPack` 世界觀與認知隔離鐵則（除上述劇情明確交代原本相識之專屬 NPC 外，一般新登場 NPC 初始僅見玩家公開外觀，不預載未知姓名、年齡或隱藏能力）。
4. **角色與 NPC 側欄資訊隔離與寫實風格多頭像 Append-Only 星歷時間軸（`actor_avatars` 單一真源）**
   - **側欄與介面資訊隔離**：在場 NPC 卡片與對外介面嚴禁在玩家未得知前提前曝光隱藏職業（`rpg_class`）、7 維度數值、好感度數值、`surface_persona`、`internal_thought`、人生目標（`life_goal`）、內在人設（`persona_prompt`）、NPC 錢包與背包以及未得知之真實姓名／年齡；僅顯示肉眼第一眼可見之外觀摘要（`appearance_summary`）、種族與外顯狀態標記（同行中／尚未搭話／已離去）。已公開或具稱謂之 NPC 優先依後端下發的 `translations[locale]`（查無再 fallback）顯示本地化名稱；未得知姓名的動態 NPC 於側欄僅顯示基於外貌之稱呼（如「角落的銀髮女精靈」）。同場相遇之其他玩家角色亦嚴守相同隔離原則：互相告知姓名前僅顯示公開外觀稱呼與 `<= T` 人像，嚴禁洩漏未公開本名、年齡、隱藏職業、能力或行囊。
   - **統一寫實攝影風格、直式全身立繪與 R2 星歷時間軸（`actor_avatars`，`BOB-35` 升級整合）**：Taleweaving 中世紀世界全站角色（含**玩家角色 `character`** 與 **既有／動態登場 `npc`**）視覺統一採用 **寫實攝影風（Realistic Medieval Photography，以已調校驗證之 ComfyUI 寫實工作流與分層正負向基底為準）** 之 **直式全身立繪（`VisualPresetFullBody` `768×1344`，9:16 長比例，完整呈現全身服飾、武器、四肢與非人種族特徵）**；所有角色圖片**統一儲存於 Cloudflare R2，並於資料庫與前後端全面整合為單一 `actor_avatars`（`actor_type = 'npc' | 'character'`、`actor_id`）Append-Only（只增不刪）星歷時間軸與單一解析器**（不維護兩套重複人像表或解析邏輯，不落容器本地磁碟；雲端備援生圖亦對齊寫實攝影提示詞基底）。前端採「單圖雙用」：側欄與對話氣泡預設以 `object-fit: cover; object-position: center 14%` 裁切呈現頭像；**遊玩頁展開全身立繪 Lightbox（`object-fit: contain`）一律僅顯示單張符合當前時間點 `<= T` 最新外觀的全身立繪（適用 NPC、玩家自己與同場其他旅人，徹底移除下方歷代選圖列，不顯示過去圖片且絕不劇透未來；資料庫 `actor_avatars` Append-Only 時間軸、對話氣泡依發言當下時間呈現以及冒險回憶錄依章節時間呈現皆完整保留）**。
   - **NPC 外觀描述文字時間軸（`npc_appearance` 依 `<= T` 動態投影，`BOB-48` 定案）**：當 `AvatarChangeDelta` 偵測到 `equipment_changed` 或 `appearance_changed` 時，除依排程重產立繪外，同步產出簡潔客觀之當下可見外觀摘要（`appearance_summary_en` ＋ 11 語系翻譯快取，嚴格排除名字、年齡與隱藏職業），**立即** Append-Only 寫入 `world_entity_states`（`entity_type = 'npc_appearance'`，押上 `effective_star_timestamp = T`）並即刻透過 WS 推播更新側欄卡片文字（0 秒同步、不受生圖排隊、冷卻或配額失敗影響；嚴禁覆寫 `npcs.appearance_summary` 初登場基底）。讀取在場名單、唯讀卡與冒險回憶錄時，統一依 `<= T` 取最新一筆 `npc_appearance` 覆蓋投影顯示，與 `actor_avatars` 圖片時間軸並軌同步。
   - **純外顯生圖、不可變身體基底、可變穿著與即時場景背景分離約束**：生圖 Prompt 僅納入肉眼第一眼可見之公開特徵，嚴禁寫入未公開姓名、真實年齡（自動過濾年齡數字與詞彙）、隱藏職業或秘密背景，並過濾 `camera`/`lens`/`DSLR` 等器材字眼；並嚴格切分三層外顯資料：
     - **`npcs.appearance_seed_prompt` / `player_characters.appearance_seed_prompt`（不可變先天身體基底）**：優先讀取結構化性別欄位（`npcs.gender`／`visibility_profile.gender`，非僅依文字關鍵字推斷）鎖定性別，並僅記錄種族強制特徵（含龍裔尾巴）、體格骨相、膚色色碼、五官輪廓、瞳色與先天胎記／先天種族印記（搭配固定 `visual_seed` 鎖定角色本體）；**嚴禁寫入可變的髮色髮長髮型、鬍鬚、後天傷疤／紋身（見 `§12.5`，改走 `<= T` 可變外觀時間軸）、衣服、鎧甲、斗篷等可變穿著、暫時性裸露／傷勢狀態（如 `naked`、`nude`、`undressed`、`bloody`）、一次性姿勢動作（如 `crouching`、`kneeling`、`sitting`、`crying`）、隨身武器／裝備或場景背景**；於建檔寫入前與組裝生圖 Prompt 前（含舊 NPC 換裝重產）雙向執行 `SanitizeImmutableSeedPrompt` 淨化，初登場之當下髮型／傷疤／紋身／穿著／裸露／姿勢分別由 `<= T` 可變外觀時間軸與 `initial_attire_en` 承接寫入首筆 `actor_avatars.appearance_delta`，杜絕換裝或變髮、留疤時新舊詞衝突。
     - **`actor_avatars.appearance_delta`（當下可變髮型、後天印記、穿著、裝備與即時外顯狀態）**：初登場／創角定案與後續剪染髮、蓄鬚、留疤、刺青／銘文、換裝／增減裝備／受傷時，皆將當下 `<= T` 生效的髮色髮長髮型、有效傷疤與紋身、穿著（含未著衣／部落裝扮）、隨身武器與神情忠實寫入 `appearance_delta`（嚴禁 LLM 腦補未提及的鎧甲或服飾），確保角色變髮、添疤或換裝時不與舊基底衝突。
     - **即時場景背景（動態注入、不污染主表）**：每次產圖（初登場／創角定案）或外觀異動重產時，皆動態讀取當下 `SceneSnapshot`（地點、天氣、時辰、建築狀態與地點視覺基底）拼入 `background setting: ...`，不另開 DB 欄位也不回寫 `appearance_seed_prompt`，僅連同完整生圖詞留存於 `actor_avatars.visual_prompt` 供除錯追蹤。
   - **觸發時機、玩家人像優先權與防呆（每回合背景檢查＋單 Worker 序列接力）**：
     - **玩家角色（`character`）**：依 `§2.1` 唯讀鎖死鐵則，**不開放玩家手動上傳圖片或手動重繪**，亦不在「進階創角預覽」階段先繪圖以免未定案浪費 VRAM；於確認建立角色（`POST /v1/characters`）後立即允許進場（未完圖前左側顯示沉浸式羊皮紙剪影微光佔位圖），非同步生成第 1 張全身立繪並透過 WS 無縫切換；故事進行中由 Layer 4 `extractor.go` / 經濟結算偵測到明確 `visible_equipment` 異動或持續性 `appearance_notes` 外顯變化時，自動追加新一筆 `actor_avatars` 紀錄並廣播更新。
     - **排程與優先權**：僅於初登場／創角（尚無頭像）或劇情明確發生持續性外顯變化（換裝、增減武器裝備、留下傷疤等）時非同步背景生成並追加紀錄；採「每回合背景檢查＋單 Worker 並發數 1 序列接力」排程避免打爆 VRAM，其中**玩家角色人像（尤其創角首張）於共用 `lock:gpu:win11` 排隊中享有較高優先權與保護配額**，避免被大量動態路人 NPC 搶光當日生圖額度。同回合動態建檔多位新 NPC（單回合最多 3 位）依序補產；既有角色或 NPC 之劇情外顯變化重產每回合最多觸發 1 次並受冷卻與全域上限保護；若因額度或異常尚未生出首張圖，後續回合檢查自動惰性補齊。日常動作（舉杯、點頭等）不觸發重產。
   - **星歷時間因果隔離（`effective_star_timestamp <= T`）**：自己左側身份卡顯示自己當前最新（`<= T`）造型；在場 NPC、相遇之其他玩家角色側欄頭像依觀察者當前星歷時間 `T` 解析最新（`<= T`）造型，對話流歷史氣泡小頭像依發話當下 `min(msg.star_timestamp, viewerStarTimestamp)` 截斷解析，而**從側欄或歷史對話氣泡點擊展開全身立繪 Lightbox 時，一律顯示該角色於觀察者當前星歷時間 `<= T` 條件下最新的一張單張外觀立繪**（後端只下發 `effective_star_timestamp <= T` 之紀錄，絕不把未來換裝或受傷造型劇透給較早時間點的玩家）。
5. **外顯影響力三軸系統、情境修正與性格驅動之即時互動（`BOB-44` 定案）**
   - **獨立於性格 7 維度之外顯影響力三軸（`charm_profile`：`allure` 感官風采 ＋ `presence` 氣場威望 ＋ `threat` 威脅度，0–100）與體型／體階結構化落庫**：不更動性格 7 維度，將三軸作為外在吸引力、社會氣場與物理／心理威懾的交互調變因子（Modifier）。玩家端嚴守唯讀鐵則，不得手動編輯分數；`WorldRace`（`worlds.races`）外置預設 `size_tier`（嚴格 Enum：`tiny` / `small` / `medium` / `large` / `huge` / `colossal`）與種族三軸基底，`npcs` 與 `SpawnedNPCSpec` 補齊 `body_type`、`size_tier`、`gender` 與結構化三軸基底（`base_allure`、`base_presence`、`base_threat`）並於側欄嚴格隱藏數值。**建檔期定型 ＋ 回合期確定性計算**：創世住民與玩家角色直接讀取 `WorldPack.races` 與 `visibility_profile.body_type`；動態登場之新 NPC／生物於首次建檔時由規則＋AI 依嚴格 Enum 一次性定型 `size_tier`／`body_type`／`gender`（附關鍵字確定性 fallback）並永久落庫，後續回合不隨模型切換飄移，每回合由 `go-chat` 後端依固定規則確定性合成雙方當下有效 `allure`／`presence`／`threat` 並注入編舞與演出層。
     - **感官風采（`allure`）**：由種族天賦基底（外置於 `WorldPack.races`，如精靈、半精靈、星詠混血等具較高天賦加成；非智慧生物 `creature` 為 `0`）＋ 創角外觀風格基底 ＋ 當下衣著顯露度與整潔度（由公開外貌／穿戴狀態評估為 `嚴實／得體／清涼／裸露` 與 `整潔／狼狽血污`）動態合成。
     - **異性吸引加成（Gender Affinity Bonus）**：角色與 NPC 性別互為二元異性（`男性 ↔ 女性`）時，對當下互動之 `allure` 套用額外異性吸引加成（須於 `NPC`／`SpawnedNPCSpec` 記錄或解析性別）；同性（男對男、女對女）或任一方為中性／未指定時**不套用額外加成**，維持一般性格與情境規則（`presence` 氣場威望與 `threat` 威脅度皆不受異性加成影響）。
     - **氣場威望（`presence`）**：由肉眼可見之華服、徽記與權勢裝備（`visible_equipment` 與 `inventories` 穿戴狀態）＋ **該名特定 NPC 在 `npc_character_knowledge` 中已知曉且非 `suspected` 的公開頭銜／顯赫經歷** 合成，嚴守 `§2.1` & `§3.1` 資訊隔離（不知情 NPC 僅依衣裝與舉止感受氣場，不提前吃到隱藏地位加成）。
     - **威脅度（`threat`）**：與 `presence` 區隔（華服富商高 `presence` 低 `threat`；刀疤斧匪高 `threat` 低 `presence`；披甲將軍雙高），由兩層動態合成並嚴守資訊隔離：
       - **肉眼可見外觀威懾**：體格（`高大結實` / `壯碩`）、種族體格／兇猛度基底（外置於 `WorldPack.races`，如獸人、龍裔偏高）、公開外貌線索（`appearance_notes_en` 之刀疤／煞氣／血污）與穿戴／手持武裝（`visible_equipment` ＋ `inventories` 重甲、戰斧、長劍等）。
       - **已知身份／兇名威懾**：僅當該名特定 NPC 在 `npc_character_knowledge` 中已知曉且非 `suspected` 的威懾身份或惡名（如將軍、強盜頭領、通緝犯、著名殺手，或親眼見證對應軍徽／通緝令）時，才對該名 NPC 疊加身份威懾；未揭露前 NPC 第一眼吃不到隱藏頭銜威脅加成。
       - **非智慧生物（`creature`）與巨獸參與物理 `threat`**：雖然 `creature` 跳過 `allure` 曖昧與成人互動，但仍依體型、掠食性與物種位階擁有純物理／野性 `threat`（外置於 `WorldPack.races` 與生物規格，例如野狗較低、灰熊／巨狼具高威脅度、龍與古龍具極高威脅度；高 `threat` 戰士能震懾野獸不敢撲擊，反之低 `threat` 旅人面對熊或古龍會承受強烈物理壓迫與退縮傾向）。
   - **情境修正（Contextual Modifiers）**：衣著顯露、氣場與威懾的實際效應必須結合 `SceneSnapshot`（地點屬性、氣候、時辰、安全等級）動態修正——溫暖酒館或社交場合中清涼／裸露顯著放大 `allure` 注目度；暴雪／暴雨／低溫露天場景穿得單薄或裸露會產生寒顫狼狽扣減與寫實反應（甚至觸發高利他 NPC 遞披風／熱飲）；莊嚴神殿、王宮大廳或高警備哨所下過度暴露反而削弱端莊 `presence` 或引來衛兵盤查提醒，而體面華服與徽記則大幅放大 `presence` 說服力。
   - **無好感逐步解鎖門檻・成人描寫開放與性格驅動之即時互動**：
     - **不採好感度逐步解鎖鎖死門檻**：主動搭話意願、議價／贈物／脅迫讓步傾向與試探／成人親密肢體接觸**不由單一好感度階段鎖死**，而是由「當下三軸有效影響力（`allure`／`presence`／`threat`）× 情境 × NPC 7 維度性格與雙軌面具」共同決定。
     - **分層連動規則**：
       - **主動搭話與注目（Layer 2 `choreographer`）**：高 `allure`／`presence` 提高高 `extroversion`／`proactivity` NPC 主動靠過來攀談的權重；低 `extroversion`（內向型）不強行變熱情，改為保持沉默注視或簡短應答並將心動藏於 `internal_thought`。高 `threat` 則讓膽小或低 `courage` NPC 保持距離或主動避讓。
       - **物品取得、讓步與威脅強索（Layer 3 ＋ Layer 1 守恆）**：高 `allure` 較易打動高 `altruism` 或外向角色請客、打折或贈與小禮物；商人／工匠／衛兵較看重 `presence`（體面與已知地位）。`threat` 採雙向差值（`施壓方有效 threat - 目標有效 threat`）結合目標 `courage` 判定：高對低威壓明顯提升低 `courage` 目標因畏懼交出隨身財物或讓步的機率；但所有物品／金幣交付仍 100% 嚴守 Layer 1 ACID 結算與「曾經存在過」守恆鐵則（`§9.2`），不可再生已送出物品或逼出對方未持有的違禁造物。
       - **威脅逼供吐實（`threat` × `courage` × `directness`）**：於 `layer3_performer` 注入雙方威脅差提示；當高 `threat` 明顯壓制低 `courage` 目標時，會壓低對方原本 `directness < 40`（`surface_persona` 面具型）或高 `suspicion` 的嘴硬防線，使外顯 `action`/`dialogue` 呈現緊張、結巴並吐露其 `npc_character_knowledge`／記憶中真正知曉的實情（不憑空捏造對方不知道的情報）；若目標 `courage` 極高則寧死不屈，外顯維持強硬並將壓力寫入私密 `internal_thought`。
       - **公然威脅之反抗與環境代價**：在城鎮酒館、王宮或衛兵巡邏等高警備地點（`security_level`）公然以高 `threat` 強索物品，或對上高 `courage`／高 `threat` 對象（如將軍、衛兵、強者）強逼時，NPC 依性格保有直接拒絕、拔劍對峙或反擊的自主反應，並依地點治安觸發衛兵介入旁白或留下目擊惡名／認知紀錄（避免高 `threat` 變成無風險搶劫）。
       - **成人描寫與即時肢體接觸（Layer 3 雙軌演出）**：允許寫實成人與親密描寫（不作道德說教）。`directness` 高且外向／低戒心 NPC 在高魅力吸引下可能直接大膽調情或發起肢體接觸；`directness < 40`（`surface_persona` 面具型）或內向低 `extroversion` NPC 即使動心，外顯 `action`/`dialogue` 仍維持克制、禮貌或閃躲，把渴望、悸動或戒備算計寫進私密 `internal_thought`；高 `suspicion`（如 `>= 70`）者亦可能懷疑美人計而保持距離。NPC 依自身性格保有拒絕、推開或反抗的真實自主反應。
     - **嚴格安全隔離**：成人與曖昧互動**僅限 `entity_kind = 'sentient'` 的成年智慧角色**；`creature`（非智慧動物）全面跳過成人與曖昧互動（維持純外部感官 `action_only`，僅參與物理 `threat`），未成年角色亦 100% 隔離不觸發成人性描寫；`actor_avatars` / `location_visuals` 生圖維持寫實服飾／清涼衣裝尺度，不產出露骨成人圖片（由文字敘事承載）。
   - **零出戲呈現（不外露公式與數字）**：玩家左側唯讀「身份卡」與「查看詳情」僅顯示 **11 語系零出戲敘事氣質標籤**（反映公開外觀魅力、對外氣度印象與威懾感），**嚴禁顯示任何數字、加減公式、百分比或 `allure`/`presence`/`threat` 工程詞彙**；NPC 側欄卡片依然 100% 隱藏其三軸數值與內在動機。

---

## 4. 三層式場景編舞導演、動態轉場與群戲演出

*(演進來源：`BOB-8` ➔ `BOB-13` ➔ `BOB-27` ➔ `BOB-31` ➔ `BOB-34` ➔ `BOB-42` 升級定案)*

- **三核心層 ＋ 一背景層架構（防呆與職責分離）**：
  1. **Layer 2（世界 GM / 場景編舞導演）**：採「零成本規則優先＋極速分類器（`DecisionClassifier`，主實作串接 **Gemini Decision 2** `/v1beta/decisions`、`0 Output Tokens`、嚴格 `enum`/`choice`/`noul` 鎖死，無金鑰或額度受限自動降級至 `FallbackStreamer.Complete()`）＋必要時開放式 JSON 細節抽取」兩段式判定，並加上後端強型別 Schema 驗證與最多 1 次重試（仍失敗則不寫入 DB、安全降級並記異常日誌），產出本回合「節拍編舞表（`beats_plan`，支援 `npc_beats` / `narrator_only` / `no_reply`）」。
  2. **Layer 1（硬邏輯與因果守門層）**：純後端程式＋TiDB ACID（`SELECT ... FOR UPDATE`），**絕不交由 AI 算數學或決定因果合法性**；完成餘額／物品／所有權驗證與世界物件時間軸檢查（帳本與物件時間軸上線前維持所有權防注入、世界觀守門與旁白順勢互動過渡邊界），輸出「既定事實」、「失敗旁白標記」或「世界因果阻擋標記」。
  3. **Layer 3（多 NPC 演出與旁白層）**：依 Layer 1 拍板結果與 Layer 2 編舞表進行結構化 JSON 雙軌演出（`narrator` / `dialogue` / `action_only` / `interrupt`，含 1 對 1 與多角回合皆先分離驗證外在表現後推播），並同步回傳 `internal_thought`（後端留存 1–3 輪並於後續 AI Context 一併納入，前端與故事書隱藏）與狀態增量（Delta）。
  4. **Layer 4（非同步背景層）**：不阻塞主對話，於背景執行多語系翻譯快取、身份卡／認知抽取、記憶濃縮、ComfyUI 頭像補產、NPC 惰性目標重算、故事書分章與 7 天期除錯日誌。
- **複合發言視窗、無痕共創呈現與自動沉默判定（`BOB-34` 定案）**：
  - **純鍵盤複合輸入流（含 `@` 即時篩選、統一英文 `/` 指令、雙欄整合與書寫說明書）**：移除獨立右側場景控制欄，全站改為「左側身份／章節／在場名單欄 ＋ 中央寬幅敘事舞台」雙欄版面，將天候、星歷推進、曆法切換、時辰與移動全數整合進對話輸入區（同時支援 `/` 鍵盤指令與快選展開入口，既有環境氛圍與引擎狀態保留於左側章節卡與頂部 `#llm-chain-popover`）。玩家於同一發言視窗內可同時混合輸入 **主角言行**、**故事旁白**、**替在場 NPC（含非智慧生物 `creature`）或新登場角色代寫之台詞／舉動**，以及 **`/gm` 幕後導演指令**（提供上方預設視角膠囊——同步開放列出在場 `creature` 並自動引導以 `*動作*` 描寫外部表現、`Alt+數字` 純鍵盤切換、`@<關鍵字>` 彈出在場 NPC 自動完成並依打字內容即時模糊篩選——嚴守 `<= T` 在場與 `§3.4` 資訊隔離，僅比對並顯示已公開名稱或外貌稱呼，且不可選取同場其他真人玩家角色代寫、`↑`/`↓`/`Enter`/`Tab`/`Esc` 與中文輸入法組字防誤觸、輸入框自動撐高、預設 **`Enter` 換行（`Cmd/Ctrl+Enter` 送出）**（可切換回 `Enter` 送出）、視角膠囊與 `Alt+數字` 採智慧前綴鎖定／替換（當前行已有對話時自動鎖上原視角前綴並換至下一行接續新前綴；無對話時直接插入前綴；僅有前綴時切換僅替換前綴；純前綴空段落不觸發送出）、輸入框正上方即時段落歸屬標籤預覽列，以及發言視窗旁可開合的 **11 語系零出戲「書寫指南／說明書」**）。
  - **代寫非智慧生物約束（`BOB-42`）**：玩家透過視角膠囊或 `@` 替 `can_speak === false` 之 `creature` 代寫內容時，後端維持鐵則——即便玩家寫成台詞格式亦強制收斂為純動作 `action_only`（不讓無智慧動物說人話），並將玩家已代寫之表現標記為當回合既定演出餵給 AI，避免重複補充或外洩內心戲。
  - **統一英文 `/` 指令與暫存統一送出**：因應 11 語系一致性，所有 `/` 指令**統一使用英文**（不使用 `/天氣` 等本地化指令詞；選單說明與故事範例則對應 11 語系顯示）：敘事與導演指令含 `/narrator`、`/action`（或 `*...*`）、`/me`、`/gm`、`/silent`；場景與時間指令含 `/weather`（開放全 **13 種**標準天候快選）、`/time`（開放 5 種標準跨度快選並支援自訂如 `+2d`／`+5h`）、`/period`（4 種時辰快選）、`/move`（世界地點快選或自訂場景）與 `/calendar`（即時切換王國曆法顯示、不耗回合）。前四項選取後皆先暫存於 `.composer-staged-bar` 統一隨送出套用，支援連寫對話一併送出或只選取單一時間／場景項目後單獨送出。
  - **讀者零出戲無痕呈現**：後端 `go-chat` 依段落拆存為獨立 `Message`（`narration` / `dialogue` / `action`）與順序 ULID；作者代寫的 NPC／他人台詞呈現於**左側（NPC 同側，不加「共創演繹」或來源標籤）**，作者寫的旁白呈現於**置中羊皮紙敘事條（`.msg-narrator`）**，使聊天流與角色故事書皆能 100% 順暢沉浸閱讀。`/gm ...` 幕後指令僅作為當前回合世界 GM 調度參考，絕不寫入公開故事流或故事書，且仍受 Layer 1 世界觀守門與星歷因果／物品守恆鎖約束。
  - **前後文自動判斷「講話 vs 沉默」**：`DecisionClassifier` 結合本輪複合段落完整語意判定是否接戲——若玩家該輪已用旁白與代寫台詞完整收束當下互動且無開放提問、新衝突或牽動未發言在場 NPC，自動判定 `no_reply` 安靜落盤不強行插嘴；若留下互動鉤子、帶出新場景事件，或觸發 Layer 1 因果／物品攔截，則強制進入 `npc_beats` / `narrator_only`。輸入列旁保留低調防誤判切換「自動接戲（預設） / 僅寫入暫不回覆」。`room_id` 固定不跳轉，隨劇情移動與時間推進動態更新當前地點／天氣／時辰／氛圍與在場角色名單。左側介面僅顯示「當前章節與足跡地點」（後端維持保留最近 20 筆完整軌跡供上下文使用，前端左側 `.chapter-card` 僅渲染最近 **5 個** 足跡地點；當總足跡超過 5 筆時，於最左側顯示 muted `… ➔` 暗示更早旅途，最右側為當前所在地點高亮），不提供點擊切換聊天頻道的多據點按鈕，確保敘事連貫不中斷。
  - **純鍵盤角色分頁切換與防誤觸關閉保護**：多角色分頁列支援三軌純鍵盤無滑鼠切換——`Alt+[` / `Alt+]` 左右循環切換（採實體鍵位 `event.code` 相容 macOS Option 鍵）、`Alt+Shift+1..9` 對應分頁編號直達（分頁左側顯示數字徽章，與 `Alt+1..9` 寫作視角熱鍵不衝突）、以及 `Alt+K` 開合「搜尋角色」浮層並自動聚焦搜尋框以 `↑/↓` ＋ `Enter` 選角切換（切換後自動聚焦發言輸入框）；非當前分頁隱藏 `×` 關閉鈕以免點選切換時誤觸，僅於當前分頁 hover／focus 時顯現圓形微按鈕，並支援滑鼠中鍵點擊關閉且對串流回合中（`isSessionTurnBusy`）分頁禁止關閉。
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
   - **同地線上多玩家即時相遇與「同意後同步」對話小圈（`BOB-35` 定案）**：
     - **同地可視條件（僅限線上、支援同帳號多角、未同意前互不影響時間線）**：當多位**線上活躍中（Active WS 連線）**的玩家角色（含同一帳號切換／多開之不同角色）處於同一 `world_id` 且精準比對為同一 `location_id`（嚴守室內／外子地點隔離），且彼此星歷時間差 **`|T_A - T_B| <= 60` 分鐘**時，即於左側「在場旅人」列表看見彼此（互通姓名前僅顯示公開外觀稱呼與 `<= T` 頭像；點擊頭像右下角獨立 `🔍` 按鈕展開 9:16 全身立繪 Lightbox，與點擊加入／離開對話手勢完全分離）。**在對方同意加入前，系統不強制對齊或同步彼此星歷時間，訊息流亦完全互不可見**，確保不會擅自影響他人的個人故事線。
     - **敲門邀請與全員同意機制（Consent Gate）**：一人同時僅處於一個對話小圈；點擊其他玩家卡片／頭像即發出敲門加入邀請（若發起方正在另一小圈，切換時先自動退出原小圈）。若對象為獨處角色，需該對象同意；若欲加入已在交談中的多人小圈（例如 `A` 欲加入 `{B, C}` 的對話），**必須獲得該小圈當下全體在席成員（`B` 與 `C`）一致同意**後才算加入成功。若任一成員婉拒、離線、離場或等待期間星歷差超出 `60` 分鐘，邀約即自動取消且不影響對方既有時間線與對話。
     - **同意後才對齊時間（只進不退）與觸發加入**：直到目標對象（或全體圈內成員）全數同意的當下，系統才依發起方與目標之 3D 座標距離及當下移動速度（預設步行或當時載具／坐騎速度）換算會合耗時 `travel_minutes`，統一將該對話小圈成員向前對齊至 **`T_sync = max(T_members) + travel_minutes`**（嚴禁倒流覆寫已發生的較晚時間線事件）、將發起方座標移至目標身旁，並開始全域同步推進時間；同時僅於**同意完成後**才觸發沉浸式加入旁白（如「`<A>` 從林間小徑朝你走來，加入了交談。」、「你走近了 `<B>`，加入了交談。」），**零腦力負擔鐵則：會合旁白與敲門語一律不寫出分鐘數或公尺距離**。若發起方於敲門邀請時曾寫下一句敲門話，亦於**同意後同時代入**對話流（同意前各自的所有舊訊息一律隱藏）。對方發言嚴格由真人玩家親自回覆（AI 絕不代演），在場 NPC 預設維持沉默旁觀（`silent_observe`），僅於對話直接牽動 NPC 或環境時才反應。左側「在場旅人」並依狀態呈現：同圈暖白金光暈置頂（`同席交談中`）、敲門邀約呼吸脈衝與同意／婉拒按鈕、旁桌低調半透明（`與他人低語中`，不揭露對象與內容）、及獨處可搭話樣式。
     - **免同意即時離開與大幅時間跳轉解除同步**：離開對話小圈**無需他人同意**——任一成員點擊「離開交談」／同圈成員頭像、移動離開該地點，或發起大幅時間跳轉（跳轉確認／跨越多小時以上跳躍）時，僅立即將該角色切離對話小圈恢復個人獨立時間線，並對其餘留駐成員顯示「`<X>` 已離開對話」；留駐原地的其餘成員繼續維持對話小圈與時間同步。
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

## 6. 多語言系統（11 語系、原生語系直出與非同步英語基準補譯）

*(演進來源：`BOB-7` ➔ `BOB-24` ➔ `BOB-50` 原生語系直出與非同步英語基準補譯定案)*

1. **支援 11 種遊戲常用語系（繁／簡分開，預設英語 `en`）**
   - `en`（英語 — 預設與 DB Canonical 語系）、`zh-CN`（簡體中文）、`zh-TW`（繁體中文）、`ja`（日語）、`ko`（韓語）、`es`（西班牙語）、`pt-BR`（巴西葡萄牙語）、`fr`（法語）、`de`（德語）、`ru`（俄語）、`id`（印尼語）。
   - 自動偵測瀏覽器語系（無匹配則回退 `en`），並提供介面手動切換語系。
2. **原生語系直出、非同步英語基準補譯、無劇透專有名詞鎖定表與快取（`BOB-50` 定案）**
   - **原生語系直出（適用全部 11 語系）**：廢除「非英語輸入先同步翻英文 ➔ AI 英文生成 ➔ 再同步翻回原語系」的雙次轉譯路徑。玩家以任一支援語系（`srcLocale`）輸入時，訊息直接保留 `source_locale = srcLocale` 與 `original_content = 原文` 落盤，不在送出當下同步英譯；AI 導演／演出（`BuildSystemPromptWithWorld`、`buildLayer3SceneBeatsPrompts` 與歷史上下文組裝）動態依當回合目標語系直接理解同語系上下文並以該原生語系直出 `narrator`、`action`、`dialogue`（即時寫入 `source_locale = srcLocale` 與 `original_content` 並推播前端），完整保留語氣與文學語感並省去每回合雙向翻譯延遲與免費 LLM 額度消耗。
   - **資料庫雙語持久化與非同步英語基準補譯**：資料庫仍維持同時留存**原文（`original_content`）**與**英語基準版（`chat_messages.content` / `chat_message_translations['en']`）**以支撐多語系切換、跨語系同場對話與故事書閱讀。非英語原生訊息落盤後，由 Layer 4 背景任務非同步補譯為英文基準版並刷新快取與推播 `message.translation.ready`；若當下雲端免費 Provider 全數冷卻或本地 Ollama 忙碌中，不硬搶本地 16GB VRAM，保留 `translation_pending` 待空檔或異語系玩家／冒險回憶錄切換檢視時再按需觸發補譯。
   - **跨語系投影與「檢視原文」顯示原則**：讀取歷史訊息或 WS 推播時，若 `viewerLocale == source_locale`（同語系觀察者），即便背景英譯尚未完成，仍直接回傳 `original_content`（`is_translated = false`、`translation_pending = false`，零等待、零出戲）；若切換至 `en` 或其他語系，則優先讀取持久化翻譯快取或於未就緒時標記 `translation_pending = true` 並觸發補譯。前端支援**切換檢視原文（方案 A）**，且僅在實際呈現給該玩家的內容屬於翻譯結果（`is_translated === true` 或 `source_locale !== currentLocale`）時才顯示切換鈕（不對同語系原生生成訊息多餘顯示）。
   - **隱藏欄位與背景抽取語系**：私密 `internal_thought` 與背景 `npc_memory` 濃縮可維持使用英文或跟隨主語系以節省額外翻譯成本（前端與故事書 100% 隱藏）；身份卡抽取、場景轉場、純文字經濟結算與 `sanitizeSecretLeakage` 守門須相容原生語系文本直判與雙語關鍵字檢查。
   - **無劇透・語境專有名詞鎖定表（Proper Noun Glossary）**：於非同步英語基準補譯、跨語系翻譯及歷史補翻譯時，語言模組須動態注入該房間當下的已知專有名詞雙向對照表，涵蓋**在場與駐留 NPC 全名與短名**（`canonical_name` ⇄ `translations`）、**當前地點名稱**（`locations.canonical_name` ⇄ `translations`）與**可見世界物件／物品名稱**。**嚴格遵守認知隔離（§2.1 & §3.1）**：僅當玩家自取本名／稱呼已親口揭露並寫入 `npc_character_knowledge` 時，方可加入該房間公開稱呼對照；**未揭露的玩家個人本名絕對禁止進入翻譯詞彙表或任何 Prompt**。命中詞彙表的專有名詞必須原樣對應指定譯名，嚴禁將人名意譯為普通名詞（例如「雷恩」誤譯為 `rain`）或重新音譯變形（例如 `Raine` 誤譯為「阮」）。
   - **未知／玩家新自創人名翻譯策略（方案 A 定案）**：針對未命中已知詞彙表的玩家自由輸入新自創人名或專有名詞，轉譯為英文基準版時採**穩定音譯拼寫（嚴禁意譯為普通名詞，且不在純英文內容夾雜原文括號）**；一旦該名字成為玩家已揭露稱呼（寫入 `npc_character_knowledge`）或觸發動態建檔為 NPC，即固定寫入該角色／NPC 的 `canonical_name` 與原文對照至鎖定表，確保後續全場雙向翻譯前後一致。

---

## 7. AI 模型算力路由、混合備援與除錯日誌原則

*(演進來源：`BOB-20` 討論定案)*

- **文字推論統一自動備援鏈（含世界 GM 與 NPC 對話）**：
  - 優先順序為：**Groq（#1）➔ OpenRouter（#2）➔ 選配雲端免費 Provider ➔ 本地 Windows 11 Ollama（`qwen3:14b`，末位備援）**。
  - 額度／Token 耗盡（HTTP `429` / `402`）、`5xx`／逾時，或雲端節點針對合規成人劇情回傳安全拒絕語（Refusal）時，自動進入冷卻並無縫切換下一節點（最終落至鏈尾本地 Ollama，非串流 JSON 呼叫可當下重試切換不中斷流程）；100% 保留給遊戲核心引擎，Linear 需求討論與開發仍由 Antigravity 親自處理。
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
   - 所有系統機制必須轉譯為符合中世紀奇幻世界觀的敘事語彙（例如：「永不抹除的冒險履歷」、「故事傳訊連線中」、「述說中…」）。
2. **曆法與歷史紀年必須符合世界觀語境（禁止顯示 `offset` 與負數年份）**
   - 王國曆法下拉選單不可顯示 `offset -1000` 等工程公式，應顯示世界內紀年說明與當前換算年分（例如：`奧瑞恩王國曆（奧瑞恩曆 100 年）` 或 `奧瑞恩王國曆（奧瑞恩建國前 100 年）`）。
   - 換算當地年份 `localYear = starYear + year_offset` 時：
     - `localYear > 0` ➔ 顯示 `<紀元名> ${localYear} 年`（例：`奧瑞恩曆 100 年`）
     - `localYear === 0` ➔ 顯示 `<紀元名>建國元年`
     - `localYear < 0` ➔ 顯示 `<紀元名>建國前 ${Math.abs(localYear)} 年`（例：`奧瑞恩建國前 100 年`，**嚴禁出現 `-100 年`**）
   - 若長壽角色的出生星歷推算至 `<= 0`，顯示為 `星歷前 ${Math.abs(year)} 年`（`0` 為 `星歷元年`），不得顯示負號。
3. **統一敘事語氣與視覺沉浸感**
   - 錯誤訊息、空狀態、確認視窗與載入提示皆以「旅人日誌／冒險見聞」的世界觀口吻撰寫，避免冰冷的技術報錯字樣讓玩家出戲；同時嚴禁於玩家介面出現未於世界觀設定之「冒險者公會／Guild」或「觀察者」等抽離詞彙（`BOB-36` 定案）。
4. **開發者／作品集輔助資訊與專屬上帝視角 Admin 除錯後台隔離（`BOB-53` 定案）**
   - 如即時 AI 引擎狀態、雙引擎歷史壓測等屬技術展示需求的功能，應保持低調收合或置於輔助區塊，絕不把內部技術術語混入遊戲設定選單與故事敘事流程中。
   - **專屬擁有者與 Agent 同源直讀之 Admin 世界實體時空切片觀測後台（`/admin` World Inspector Console）**：與一般玩家沉浸介面徹底物理隔離，全站認證採統一長效架構（`BOB-57` 定案）——登入時於 `POST /v1/auth/google` 以 Google 官方 JWKS 公鑰密碼學真實驗簽一次後，換發由 Infisical `APP_AUTH_JWT_SECRET` 簽章之自家長效 HS256 JWT（`14 天`滑動續期、`30 天`絕對上限 `auth_time`，同步種下 `.azurlane.uk` `HttpOnly; Secure; SameSite=Lax` Cookie 並相容 `Authorization: Bearer`，登出即時寫入共用 Redis DB 1 `auth:revoked:{jti}` 黑名單全站失效），統一套用於 `laravel-api` 玩家／上傳 API、`go-chat` WebSocket／移動預估（含角色所有權核對）與 `/v1/admin/*`；後端 `/v1/admin/*` 強制實施雙軌嚴格驗證——① 本人瀏覽器以自家長效簽章 JWT（或相容 Google JWKS）並**即時動態比對** Infisical `ADMIN_ALLOWED_EMAILS`（公開程式碼零硬編碼帳號）；② Antigravity Agent 支援 Infisical `ADMIN_DEBUG_API_KEY` 恆定時間驗證直讀同一套 `/v1/admin/inspector/*` JSON API 與網頁快照（前端零二次公式推導、共用 `?as_of_character_id=` / `?as_of_star_timestamp=` 切片參數並附一鍵複製同源 JSON，確保人機除錯資料來源 100% 一致）。UI 針對星歷時間維度採**「置頂時空觀測錨點列（跟隨指定角色視角 ／ 關鍵事件橫向刻度軸 Event Scrubber 含分頭行程三段進度尺 ／ 上帝全知總覽 `T = ∞`）＋ 左側錨點 `T` 當下生效快照 vs 右側全星歷因果事件流雙色同屏對照（實心綠標 `<= T` 已生效 vs 琥珀虛線 `> T` 未來已因果隔離未劇透）＋ 星歷時間／現實寫入時間雙排序切換」**。後台採模組化多實體架構（首發完整涵蓋**智慧 NPC** 與**獸類／坐騎／怪物生物**，預留並逐步擴充全服道具圖鑑與履歷、怪物生態、場景時代與 `llm_logs`），完整直出所有隱藏精確數字（初登場／當下歲數、出生／自然壽限／預計壽終／實際死亡星歷與剩餘陽壽進度尺、身高體重、四維能力、移動／快衝參數、7 維度性格、三軸影響力、人際 `affinity`/`trust`/有效偏心性格值/主觀評價、三層目標與手邊動作進度 `activity_state` 及 `internal_thought`、獨立認知庫、跨角色對話紀錄、錢包與**歷史曾持有過的所有道具流向**及時空移動軌跡）。
5. **世界公開狀態摘要與場景圖呈現（預設靜默、有變動／有線索才顯示）**
   - 嚴禁於前端暴露 `intact`、`ruins`、`world_entity_states`、`hidden` 等工程欄位或系統警告彈窗，改採三處整合沉浸呈現：
     1. **頂部場景列（`.scene-banner`）精簡標記**：地點處於一般完好狀態時不額外加字；僅非預設狀態於 `📍 地點名` 旁以自然語彙括號標註（依語系翻譯，如 `📍 港邊酒館（焦黑廢墟）`、`（重建中）`）。
     2. **左側「當前章節」卡片（`.chapter-card`）「現場見聞」區塊**：頂部嵌入 `<= T` 對應狀態之 `16:10` 寫實場景橫幅縮圖（`location_visuals`）、顯示 1 句依當前語系投影的公開現況摘要，以及 `<= T` 公開可見（非 `hidden`）的地上物件膠囊（最多 3–5 筆，100% 隱藏 `hidden` 物件與未來時間線資料）。
     3. **中央故事流旁白（`.msg-narrator`）**：踏入異動地點或敘事衝突時由旁白自然帶出景象與細節。
6. **回合等待動圖與防過度操作鎖定（`BOB-20` 定案）**
   - 玩家送出發言或觸發場景／時間操作後、於首段文字串流抵達前，對話流底部應顯示**中世紀奇幻風格 SVG/CSS 動態等待狀態卡**（搭配 11 語系零出戲敘事文案，嚴禁出現 `Ollama`、`VRAM`、`Redis` 等工程詞彙；進入 `waiting_gpu` 或等候較久時切換為安撫性敘事提示）。背景生成場景實景圖或 NPC 頭像時僅於對應縮圖框顯示微光動效，不阻擋聊天主視窗。
   - **回合鎖定與安全保底**：回合忙碌期間（`isTurnBusy`）鎖定會引發時序衝突的操作（送出訊息、Enter 送出、切換角色、整合於發言視窗之天氣／時間推進／時辰／移動快選與 `/` 指令、模糊時間確認卡連點），同時保留自由捲動對話紀錄與檢視左側唯讀身份卡／行囊／NPC 列表；除依後端 `turn.status: "idle"` 與斷線事件即時解鎖外，前端設 **`200s` 保底超時解鎖**，確保極端網路異常下按鈕不致永久鎖死。

---

## 9. 多題材經濟、多幣別錢包與純文字交易鐵則

*(演進來源：`BOB-17` ➔ `BOB-34` 修訂定案；核心設計：多幣別自動找零 ＋ 金塊實體道具 ＋ 「曾經存在過」守恆履歷與劇情鑄造 ＋ 純文字 ACID 結算 ＋ 預留未來裝備數值)*

1. **多幣別帳本（`currencies` / `wallets`）與實體物品（`item_templates` / `inventories`）雙軌切分**
   - **世界貨幣定義（`currencies`）**：綁定 `world_id` 自由定義該世界之 0～N 種流通幣制（`denominations JSON` 定義階級與多語系標籤，支援多王國貨幣、星際信用點；無貨幣世界可完全留空不啟用）。
   - **Taleweaving 中世紀貨幣與物價錨點**：以「**酒館一餐 = 10 銅幣**」為錨點，採百進位：`1 銅幣 = 1`、`1 銀幣 = 100 銅`、`1 金幣 = 10,000 銅（100 銀）`。
   - **通用錢包（`wallets`）與多王國幣制隔離**：採 `id (CHAR(26) ULID)` 為主鍵與複合唯一鍵 `UNIQUE(world_id, owner_type, owner_id, currency_id)` 存最小單位 `BIGINT`（玩家角色與 NPC 共用經濟系統），花費同幣制貨幣時自動進位與找零；跨王國不同 `currency_id` 採獨立餘額列，**預設不跨幣別自動匯兌扣款**（除非劇情於錢莊／商人進行兌換結算）。
   - **起始資金與單一真源（Single Source of Truth）**：世界預設起始零用錢外置於 `WorldPack.starting_character_policy`（中世紀旅人預設 `50` 銅幣，足以應付酒館點餐消費）；白名單創角選中之 `visible_equipment` 同步寫入 `inventories`（壓上 `starting_star_timestamp`），既有人物與預設 NPC 資產亦做冪等種子回填。**`inventories` 為手持與穿戴物品的 Single Source of Truth**，角色唯讀 API 聚合回傳行囊與持有狀態，不與 `visibility_profile` / `identity_card` JSON 產生雙寫不一致。
   - **金塊（`gold_bar`，官方估值 `1,000,000` 銅幣）必為實體道具**：高面額金塊、銀票、寶石與所有武器／道具一律存於 `inventories`，不參與錢包自動找零（避免偏遠小店找零出戲，並天然製造露白搶劫／兌現等劇情鉤子）。
   - **物品、11 語系與未來裝備數值預留**：`item_templates` 含英文基準 `canonical_name` 與 `translations JSON`，並預留 `rarity_tier` 與 `base_stats JSON`；`inventories` 支援 `owner_type`（`character` / `npc` / `location`）、動態敘事物品（`template_id = NULL` ＋英文基準 `custom_name` 與原文／語系翻譯快取）、`item_status`、`instance_stats JSON` 與 `acquired_star_timestamp`。
2. **純文字沉浸交易、防注入授權邊界與失敗轉旁白**
   - **移除 UI 交易／給予彈窗**：所有交易、贈與、消耗與裝備使用皆以純文字輸入完成，保留情感與文學張力（玩家僅可於唯讀個人卡／行囊檢視自身持有資產，不可手動增減，亦嚴禁對玩家顯示 NPC 錢包與背包）。結算成功後透過 WebSocket 僅向本人角色推播資產更新事件（如 `assets_updated`），即時刷新左側唯讀面板。
   - **Layer 2 兩段式經濟指令萃取**：沿用 `AssetOpType` Enum（`none` / `transfer_currency` / `give_item` / `use_item` / `drop_item` / `pick_up_item`，消耗／使用／穿戴統一走 `use_item`）；`intent_type == asset_action` 時由輕量 JSON Extractor 萃取金額、物品、對象與情感標籤。
   - **Layer 1 ACID 結算、防死鎖、世界一致性 3 原則與共創物品「曾經存在過」守恆規則（`BOB-34` ➔ `BOB-44` 修訂定案）**：交由 Layer 1 開啟 TiDB Transaction（雙方同時上鎖依 `(owner_type, owner_id, currency_id)` 字典序執行 `SELECT ... FOR UPDATE` 防死鎖）驗證餘額與物品。**廢除針對個人故事的多餘「防作弊」限制心態，改守「世界一致性 3 原則」**：① `WorldPack.genre_rules.forbidden_concepts` 時代守門（阻擋虎式坦克、現代熱兵器、電子產品等跨時代物品）；② **共享既成 NPC／公共財產**之「曾經存在過」單一時間線因果守恆 ＋ Prompt Injection 防禦（阻擋指令注入任意掠奪既成 NPC 錢包）；③ 創角戰鬥兵器維持凡品上限以保留冒險成長空間（不降級高價值傳家寶／紀念物）。
     - **專屬劇情 NPC 合理贈與與遺產放行（`BOB-44`）**：對於玩家在故事中新帶出的專屬劇情 NPC（如臨終親人、家族老僕、恩師），其合乎故事脈絡的臨終遺產／旅費託付或高價值傳家寶（保留真實 `base_value`）交接，依劇情合理放行結算（鑄造並 ACID 移轉至玩家行囊或錢包），不再誤當成偷竊／作弊攔截；該物件交出後同樣寫入該 NPC 之交出履歷（已故／已交出不可重複刷取同一遺物）。
     - **貨幣轉移與共享 NPC 邊界**：玩家發言不可透過 Prompt Injection 任意從既成共享 NPC 錢包盜轉扣款（一般商業往來僅限主角自付、同回合找零或 Layer 2 / NPC 意圖層明確決定支付）；所有物品登場與交付必須先通過 `WorldPack.genre_rules.forbidden_concepts` 與 Layer 2 語意守門。
     - **以「曾經存在過（Existence & Provenance History）」為基準點**：
       1. **曾持有且仍在身**：若該 NPC 履歷中持有該具名物品（如金塊 `gold_bar` 或既持有道具），於星歷時間 `T` 交付後走 Layer 1 ACID 原子轉移至主角名下，並 Append 寫入 `world_entity_states`（押上交出星歷時間 `T`、原持有者與接收者）。
       2. **曾經持有但已交出／消耗／失蹤**：若該 NPC 曾經擁有過該物品（例如金塊），但已於較早或同一星歷時間 `T1 <= T` 送出或消耗，後續再次向同一位 NPC 索取同一物品時，**Layer 1 強制擋掉（不可重複領取或憑空再生第二份）**。
       3. **原本從未存在且合規**：若該 NPC 履歷中從未擁有過該物品，而玩家配合劇情寫出合理登場與交付（例如「從懷裡摸出一把生鏽匕首遞給我」），Layer 1 配合劇情於該 NPC 名下**鑄造生成該物品並押上星歷時間 `T`**，隨即執行 ACID 原子轉移交給主角，並同步記錄交出時間與對象；自該時點起該物品即納入「曾經存在並已交出」守恆履歷，之後便不可再重複索取。（店家日常營業供應之非追蹤消耗品如酒館熱湯、麥酒仍依正常商業買賣與營業補貨處理。）
     - **已交出物品後續追問之「NPC 性格驅動回應」**：當較晚時間 `T2 >= T1` 有角色向已交出該物品的 NPC 再次索取或追問時，系統查詢該物品之已交出履歷（含交出星歷時間 `T1` 與接收對象）並注入該 NPC 推論語境（嚴守 `§2.1` / `§3.1` 姓名隔離：若該 NPC 未知曉接收者本名，僅能以外貌特徵指代，嚴禁洩漏未公開姓名），由 NPC 依據自身 **7 維度性格屬性**（`directness`、`suspicion`、`altruism`、`courage`、`integrity`、`surface_persona`）與關係好感度自主決定對話反應（如坦白告知交給誰了，或不願透露已經交出去）。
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
   - **小偷／拾取者 100% 必為真實 NPC**：凡發生「當場被小偷搶走」或「離場後被未知人物撿走」，**嚴禁只以空泛旁白帶過**；系統必須指派當地合適之既有 NPC 或**立刻動態建檔 1 位全新 NPC**（`is_dynamic = true`、`home_location` 預設綁定案發地點或同城區暗巷，沿用 `AssignNPCAgeAndLifespan` 寫入登場年紀與種族壽限、7 維度性格、異常經歷、寫實頭像與認知表，單回合背景生圖排程上限 `3` 張並 100% 隔離原失主資料），將物品所有權轉移給該 NPC（`owner_type = 'npc'`）：
     - 若該 NPC 留作自用（如冒險者、鐵匠、衛兵），會定期保養使品況提升（`maintained`），未來玩家遇見他時可認出該物品。
     - 若該 NPC 銷贓、拆解或送爐熔毀，則寫入 `destroyed / melted` 與 `terminated_star_timestamp`，**該物品的時間軸正式終結**（後續時間點不可再憑空出現，較早時間點亦受世界規則因果阻擋保護）；該小偷 NPC 記憶仍保留作案與銷毀經過供追查對質。
   - **物品星歷履歷唯讀查詢 API**：`laravel-api` 提供 `GET /v1/items/{inventoryId}/timeline`（支援 `world_id`、`locale`、`as_of_star_timestamp` 嚴守 `<= T` 隔離），比照 `§8` / `§10` 投影為 11 語系自然敘事描述，嚴禁曝光 NPC `internal_thought`、7 維度性格數值、好感度與工程枚舉。

---

## 10. 獨立「角色故事書（Character Storybook）」觀察者閱讀頁

*(產品定位：「每個角色都是一本書」— 觀察者維度的獨立小說圖書館)*

1. **維度分離原則（角色無權看、玩家可全覽）**
   - **故事書是獨立於遊玩介面的專屬頁面**：在遊戲內遊玩的角色（如角色 B）**無法查閱故事書**，嚴格維持遊戲內 100% 星歷因果隔離與資訊隔離；而**玩家本人**以「觀察者維度」進入故事書頁面，可隨時瀏覽世界中任意玩家角色與 NPC 的專屬故事書。對玩家呈現之入口與內頁標題統一稱作「**冒險回憶錄**」，不在 UI 按鈕／徽章／文案外露「觀察者」或「免登入可讀」字樣（`BOB-36` 定案）。
2. **小說化排版與自動分章**
   - 呈現方式比照小說（整合旁白、動作、台詞交錯，非聊天室氣泡），並依地點轉換、星歷時間推進或重大事件自動切分章節，由背景輕量 AI 生成多語系章節標題。
3. **資料結構相容與資訊隔離**
   - 保留既有 `chat_messages`（不破壞 ULID 游標分頁與雙引擎壓測 OpenAPI 契約），擴充 `entry_type` / `chapter_id`，並新增 `chapters` 與 `story_participants` 多對多關聯表以支援任意角色／NPC 視角檢索而不重複存文。玩家角色與 NPC 故事書封面／章節人像統一透過 `actor_avatars` 依 `effective_star_timestamp <= T`（章節則依 `chapter.start_star_timestamp`）解析呈現。
   - 公開故事書僅呈現已發生的公開敘事，**嚴禁曝光 NPC `internal_thought`、未公開秘密與隱藏系統數值**。

---

## 11. 3D 世界座標、移動速度、載具雙軌、建築壽命與輿圖系統

*(演進來源：`BOB-37` 規格討論定案)*

1. **無限 3D 平面空間與 Chunk 索引架構**
   - **世界幾何**：世界為非球形、可無限延伸之平面空間，採整數 3D 座標 `(X, Y, Z)`，**`1 單位 = 1 公尺`**（TiDB 採 `BIGINT` 避免浮點誤差）：`+X`＝東、`-X`＝西；`+Y`＝北、`-Y`＝南；`Z`＝垂直高度／海拔（海平面基準 `0`，`+Z` 為二樓／高山，`-Z` 為地窖／礦坑）。
   - **3D AABB ＋ Chunk 空間索引**：`locations` 新增 `center_x/y/z`、`min_x/max_x/min_y/max_y/min_z/max_z` 3D 包圍盒、空間分區 `(chunk_x, chunk_y)`（`1,000m × 1,000m` 一格，建立 `(world_id, chunk_x, chunk_y)` 複合索引），以及 `subtitle` / `subtitle_translations JSON`（採「主地名 ＋ 副標」命名，如 `黑暗森林・幽暗林緣` 副標 `外圍 1 區`、`一般道路` 副標 `港邊北境路段`）；**移除 `uq_locations_world_name (world_id, name)` 唯一索引**，改以 `id` 與 3D AABB 不重疊（同 `(X, Y)` 允許不同 `Z` 樓層堆疊）為空間約束。
   - **樓層與室內外嚴格隔離**：建築 `1F`、`2F` 必為獨立 `location_id` 與互不重疊的 `Z` 區間（如 `0..4` vs `4..8`），空間判定同時比對 `(X, Y, Z)`，避免樓上 NPC 穿透樓板出現在樓下。
   - **角色座標與移動狀態**：`player_characters` 儲存 `(pos_x, pos_y, pos_z)`、`last_heading` 與 `travel_mode`。未明確指定方位時，依「文中所提已知地標方向 ➔ `last_heading` ➔ 當前場景出口／官道方向」推進並由旁白自然帶出方位。
2. **場景尺度 5 級分層、長距離落點自動建場與多區共創**
   - **5 級尺度（外置 `WorldPack`）**：① 室內單層／樓層約 `10–40m`（預設 `20m × 20m`，`Z` 高 `4m`）；② 城鎮街區／遺跡／據點約 `120–300m` 見方；③ 中型特殊地標／湖泊／聚落約 `400–800m` 見方；④ 野外／森林外圍分區 `1,000m × 1,000m`、核心深處分區 `2,000m × 2,000m`；⑤ 宏觀大區域（`regions` 父級，如 `黑暗森林`）：玩家提到模糊大區域時**絕不建立覆蓋全區之單一巨大場景**，而是從進入方位自動切入或建立具體外圍分區（如 `黑暗森林・幽暗林緣` 副標 `外圍 1 區`）。
   - **切換場景共創描述與生圖節流**：切換場景時可附加自然語言描述，經 `WorldPack.forbidden_concepts` 守門與 AI 結構化解析為合規尺度分區後，由後端自動配置無碰撞空白座標一次性登記邊界；**僅實際有角色踏入的分區才惰性生成 `location_visuals`**（禁止批次預產全部圖，保護 16GB VRAM）。
   - **長距離空白區落點建場**：當移動距離超出當前場景 AABB（如「走了一天」或「走了五十公里」），僅於**最終落點座標**判斷是否落入既有場景（沿途經過地標僅旁白帶過，絕不沿途每公里灑點）；若落於空白地帶，優先掃描鄰近 `chunk`（`3–5 km` 內）推斷同一 `region_id` 延續分區，四周無特殊環境則於落點自動建立預設場景 **`一般道路`（`Normal Road`，`1,000m × 1,000m`、`outdoor_mild`，附自然方位副標）**，並押上 `created_star_timestamp = T_arrival`。
3. **移動速度、載具 vs 活體坐騎雙軌、`+50%` 快衝與含休息過夜耗時**
   - **雙軌分離（不混表）**：
     - **非活體載具（`inventories` + `item_templates.category = 'vehicle'`）**：收錄馬車、雙輪木車、小舟、雪橇等無生命載具，具 `is_trackable = true`、耐用度 `condition_score` 與 `base_stats`（巡航速度、安全速限與地形適配），可停放於地點（`owner_type = 'location'`）並參與離場風化／防盜推演。
     - **活體坐騎／隨行生物（`npcs`，`entity_kind = 'creature'`、`can_speak = false`）**：維持動物立繪、自然壽限、7 維度性格與純外部感官表現，並新增 `mobility_profile`（`is_mountable`、`can_fly`、`base_speed_m_per_min`、`sprint_multiplier = 1.5`、`sprint_max_duration_minutes`、`sprint_cooldown_minutes = 1440`）。比照自然壽限擲骰模式，生物初登場建檔時依 `WorldPack` 該品種／定位基準速度施加確定性隨機 **`±10%` 個體體質浮動**（取整數 `m/min` 並持久化於 `npcs.mobility_profile`，確保個體穩定不每回合亂跳，僅於側欄隱藏數值並自然體現於結伴同行的取慢速節奏與旅途耗時）。
   - **基準巡航速度與地形係數（外置 `WorldPack`）**：
     - 平常步行 `80 m/min`（`4.8 km/h`；徒步衝刺 `180–330 m/min` 僅限短中程）；旅用馬車約 `11 km/h`；一般乘馬 `300 m/min`（`18 km/h`）；良駒／戰馬 `360 m/min`（`21.6 km/h`）；挽馬／駝獸 `220 m/min`（`13.2 km/h`）；飛行 `1,000 m/min`（`60 km/h`，無視地面阻礙與 `Z` 軸落差）。地形係數：平坦官道 `1.0x`、森林／沼澤 `0.5x–0.6x`、上坡攀爬 `0.4x–0.6x`、飛行 `1.0x`。
   - **`+50%` 快衝規則與時間軸隔離**：對話觸發加快行進／快馬加鞭且該坐騎於當前星歷 `T` 不在 `1 星歷日（1,440 分鐘）` 冷卻期內時，啟動 `× 1.5` 快衝（一般馬上限 `30` 分鐘、良駒 `40` 分鐘、小型坐騎 `20` 分鐘、徒步 `10–15` 分鐘；未指定時長時**預設跑滿該生物快衝上限**，短程提早抵達亦進入 `1` 天冷卻；超過上限之長程則前段快衝、剩餘降回一般巡航速度）。馬匹拉動 `vehicle` 快衝時受車體安全速限約束（上限為馬速 `75%` 或車體上限）。快衝冷卻以 `[T_start, T_cooldown_end]` 寫入時間軸（`world_entity_states`），確保早期星歷角色不被未來冷卻狀態污染。
   - **狀態推斷與含休息過夜耗時**：未明寫移動方式時依「① 本句敘事／角色當下 `travel_mode` ➔ ② 戶外在場 `companion` 坐騎或啟用中 `vehicle`（入室內或栓馬即降回步行）➔ ③ 預設步行」判定。長途耗時包含**每 `2–2.5 小時` 途中歇腳緩衝（`20–25 分鐘`）**與**超過單日體力上限（步行約 `35 km`／騎馬約 `70 km`）自動計入 `+8 小時` 夜間紮營過夜**（旁白僅寫自然旅途過程，不顯示數字）；若同句同時指定時間與距離（如「走了一天，走了 50 公里」）則依明確時間 `1 天` 計算位移且不重複加總。
   - **遠距 `/move` 與地圖點選確認**：從地圖或 `/move` 點選遠方已知據點時，依距離與所選交通方式跳出「行程耗時確認卡」；確認後關閉輿圖並回到對話頁，將切場景狀態暫存於輸入列上方（`.composer-staged-bar`，**不直接自動送出**），待玩家補寫故事或點擊送出時才同步推進星歷並更新座標與場景。
4. **建築誕生年代、一季建造單位、無自然老化與「外殼 ＋ 商號時代」解耦**
   - **真實建成年與無自然老化**：具建築實體之場景（含初始開服建築如 `港邊酒館`、`鐵匠鋪`、`新農場`、`王都魔法塔`）須設定真實 `construction_start`／`built_at` 星歷（自然地形如 `迷霧森林`、`迷霧精靈林` 維持 `0`）；落成後預設有人日常維護，**不設自然老化壽命**，除非劇情破壞（`ruins`）或拆除重建，否則永久保持完好（`intact`）。
   - **一季建造基本單位**：以 **`1 季 = 3 個月 = 90 星歷日 = 129,600 分鐘`** 為基礎建造單位（`small` `1 季`、`medium` `2 季`、`large` `4 季`、`monumental` `8 季+`）：
     - `T < construction_start`：該座標尚無建築，地圖不顯示該建築，現場為自然空地（受 `§5.6` 先到先得因果保護，早期不可佔地蓋衝突建築）。
     - `construction_start <= T < built_at`：施工中（`under_construction`），尚未對外營業。
     - `T >= built_at`：落成啟用（`intact`）。
   - **物理建築外殼 ＋ Append-Only 商號／用途時代（`location_tenancy` / `location_eras`）雙層解耦**：
     - **物理外殼**：固定 `location_id`、3D 座標與樓層、規模、`built_at`、固定 `visual_seed` 及物理狀態（`intact` / `ruins` / `rebuilt`）；完好建築換手經營**不重耗 1 季蓋房**。
     - **商號時代（`<= T` 動態投影）**：於時間軸 Append-Only 記錄各時代之 `business_type`、名稱與 `translations`、**地圖圖示（`map_icon`）**、駐點店主 NPC 變遷與 `visual_prompt_delta`；完好屋舍換業態（如酒館頂讓改裝為打鐵鋪）僅需極短**換裝整備期（`3–7 天`）**，且過往公開沿革可作為該時期 NPC 對話上下文。
5. **全服 `<= T` 輿圖能見度、動態 Icon 投影與零出戲羅盤 UI**
   - **全服 `<= T` 輿圖能見度（無個人戰爭迷霧）**：展開世界輿圖顯示同 `world_id` 內所有 `created_star_timestamp <= T`（且若屬建築則已進入可識別狀態）之場景，嚴守未來時間線與未得知姓名不劇透。
   - **地圖 Icon 與樓層 `<= T` 投影**：每個場景於輿圖上呈現之 **`map_icon`、名稱與狀態一律押上星歷時間並嚴格依觀察者 `<= T` 投影**（例如同一建築外殼於星歷 60 年顯示酒館圖示、星歷 85 年顯示打鐵鋪圖示、星歷 40 年則無該建築圖示）。
   - **沉浸式羅盤／輿圖呈現（`§8`）**：中世紀 `world_medieval` 包裝為「微型羊皮紙羅盤」與「展開古羊皮紙世界輿圖」（科幻 `WorldPack` 方稱戰術雷達），嚴禁暴露 `X/Y/Z`、`chunk`、`AABB` 等工程詞彙；採「依實際長寬等比縮放之半透明疆域輪廓（Footprint）＋ 限制最小／最大像素語意 Icon」雙層顯示，同座標重疊多樓層點擊展開樓層頁籤。

---

## 12. 種族體格、基礎能力值、成長期公式與外觀細節系統（`BOB-39` 拍板進度）

*(演進來源：`BOB-39` 討論拍板，耦合 `BOB-41` 技能體力／精神系統；待確認清單僅剩最終審閱即可推進實作)*

1. **種族外顯體格與四大基礎能力架構（2 體格 ＋ 4 能力，外置於 `WorldPack.races`）**
   - **`WorldRace` 擴充範圍與強制特徵**：所有種族（含 7 大可遊玩智慧種族、3 類非智慧生物及合規擴充之 `custom_race`）於 `worlds.races` 定義成年基準「身高範圍（`height_range_cm`）」、「體重範圍（`weight_range_kg`）」、四大基礎能力範圍（`strength` 力量、`constitution` 體質、`agility` 敏捷、`magic` 魔力，總自然量表 **`0–120`**，創角/種族初始值範圍最高 `95`）、**種族強制外觀特徵（`mandatory_visual_traits_en`，如精靈尖耳、獸人犬齒、龍裔細鱗／豎瞳／**龍尾 `dragon tail`**）**以及**允許膚色色碼區間（`skin_tone_range`）**。
   - **動物壽限與死亡時間（`creature`）**：非智慧生物（`dog` 15 年、`beast` 20 年、`horse` 25 年，含浮動區間）於建檔時比照智慧角色執行 `AssignNPCAgeAndLifespan`，寫入 `natural_lifespan_years`、`birth_star_timestamp`、`expected_death_star_timestamp` 與意外死亡 `death_star_timestamp`，並全程套用成長期與 `<= T` 因果隔離。
   - **定位與 `BOB-41` 連動**：這 4 項僅為「基礎能力值」，作為延伸技能與檢定的底層參數（例如攻擊力由 `strength` ＋ 武器傷害計算；開鎖由 `agility` ＋ 開鎖工具品質計算）；並直接決定 `BOB-41` 的體力上限（主看 `constitution` / `strength`）與精神上限（主看 `magic`）。
2. **成長期上限 25 年（前 20% 壽命封頂 25 年）與成年定型原則**
   - **成長期定義**：每個種族取 **`adult_age = min(25, max(1, round(natural_lifespan_years × 0.20)))`** 為生理成長期（意即前 `20%` 自然壽命且**最長不超過 `25` 年**：如人類 `20` 歲、獸人 `15` 歲、龍裔 `24` 歲、精靈／半精靈／矮人／星詠混血均在 **`25` 歲**定型；狗 `3` 歲、野獸 `4` 歲、馬 `5` 歲）。
   - **公式計算與外觀連動**：自出生起依固定成長公式隨年齡計算當下身高與體重（採角色當前星歷 `T` 減出生星歷推算年齡，天然遵守 `<= T` 因果隔離），最遲於 `adult_age`（不超過 25 歲）後身高永久固定不再增長，並同步影響可見外觀敘事與生圖體態提示詞（除非作者／玩家於故事中另有特殊設定覆寫）。
3. **創角防刷平衡、各自基礎值 `±20%` 時間軸（`<= T`）與外部突破上限**
   - **創角平衡護欄**：白名單快速創角依「種族範圍 ＋ `body_type` ＋ 年齡」確定性配點；進階自然語言創角允許傾向調整但由 Layer 1 強制夾擊於種族 `[min, max]` 並套用總和預算上限（Point-Buy Cap）；玩家自創 `custom_race` 須通過全服種族平衡鎖（單項不逾 `95`、能力中位數總和受限且必有短板）。
   - **後天訓練 `±20%`（依各自基礎值計算、獨立儲存 ＋ 星歷時間軸 `<= T`）**：基礎能力值不可由玩家手動修改，但可隨故事長期訓練、實戰經驗或重傷衰弱在**該角色各自基礎值的 `±20%` 容許幅度內（`±round(base_value × 0.20)`，體現種族天生天賦上限差異）**產生後天增減；該增減必須**獨立儲存**（不覆寫原始 `base_attributes`）且**每次異動皆押上星歷時間點**，讀取時依 `<= T` 因果聚合並與基礎值相加（總和受自然上限 **`120`** 夾擊，讓初始 `95` 的獸人力量或星詠混血魔力也能完整練滿 `+20%` 至 `114`）。
   - **突破自然上限需靠外部因素**：後天訓練受各自基礎值 `+20%` 與自然極限 **`120`** 約束；欲突破限制（`121+`），必須透過**外部因素**（如 Buff 魔法、手上銘刻魔紋／銘文、特殊附魔或神賜等獨立 `external_bonuses` 時間軸層）疊加。
4. **沉浸呈現（零精確數字・靜態敘事查表）與全面資訊隔離**
   - 玩家個人身份卡**嚴禁顯示**精確身高（cm）、體重（kg）或能力數字，亦不消耗 AI 即時生成；改依數值區間直接透過靜態多語系規則表轉為零出戲敘事描述（如體態形容與能力等級語彙）。
   - 對 NPC 與同場其他玩家角色嚴格維持 100% 隱藏能力值（僅見外觀與體格印象）。
   - 所有 NPC（含初始住民與動態建檔 NPC）全面套用相同種族體格、能力值與種族特徵生圖規範。
5. **不可變先天外觀細節 vs `<= T` 可變外觀時間軸 ＋ AI 自訂延伸特徵**
   - **嚴格不可修改（出生先天基底，`appearance_seed_prompt` ＋ 固定結構化欄位）**：`npcs` 與 `player_characters` 除 `visual_seed` 外，鎖定不可修改之先天外觀細節——臉型、眉骨／眉型、眼睛大小與眼型、瞳色、鼻型、唇形、下巴／下顎、耳朵、種族強制特徵（含龍裔尾巴）、基本體格比例（肩寬、胸廓／胸部大小、腰臀比例、四肢手部比例，依成長期公式縮放）、先天胎記／先天種族印記（如眉心星紋），以及由淺到深的膚色色碼 `skin_tone_hex`；每次 ComfyUI／備援生圖皆強制注入所屬種族的 `mandatory_visual_traits_en`。
   - **可變外觀特徵與後天印記（全面移出不可變基底，改採 `<= T` Append-Only 時間軸）**：
     - **髮色、髮長、髮型／髮質、鬍鬚**：會隨時間生長、修剪、剃除、染髮或自然變白，獨立記錄於 `<= T` 可變外觀時間軸（創角／初登場時於 `T_start` 寫入初始狀態），更換後僅新增較晚星歷紀錄，不與不可變基底打架。
     - **後天傷疤（`scars`）與紋身／銘文（`tattoos` / `inscriptions`）**：剛出生並不具備，**一律不寫入不可變身體基底**；必須獨立記錄於 `<= T` 時間軸（押上取得／消除之 `effective_star_timestamp`）。創角已帶有的舊傷疤／紋身押為 `<= T_start`；遊戲中新增或抹除則押為 `T_event`；停留在 `T0 < T_event` 的角色看不到、生圖也不會注入未來的疤痕與紋身。
   - **標準枚舉 ＋ AI 自訂延伸（未命中清單不硬選）**：建立 NPC 時依種族允許範圍確定性選定並固定；玩家進階創角時由 AI（`creation_parser.go`）優先匹配標準枚舉，若玩家描述超出既有枚舉（如特殊異色瞳紋理、雙色挑染、特殊鱗紋或額外角／尾細節），AI 不必硬選不合適的選項，改為產出精簡英文可視描述詞（`custom_value_en` / `custom_traits_en`），經 Layer 1 `IsOutOfWorldText` 與 `SanitizeVisualPositivePrompt`／`SanitizeImmutableSeedPrompt` 守門後，依「先天不可變 vs `<= T` 後天可變」寫入該角色專屬檔案並持續鎖定生圖（不污染全服共用選單；非智慧 `creature` 與未成年角色維持 `§3.5` 安全隔離，不套用成人性徵）。

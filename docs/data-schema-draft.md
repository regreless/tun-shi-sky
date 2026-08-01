# 数据结构草案

## 1. 文档目标

本文档用于把第一章《桃园结义》的策划内容抽象为可配置的数据模型，作为后续代码实现的数据层依据。

目标不是一次性定义全作所有字段，而是优先定义支撑第一卷、尤其第一章所需的最小稳定结构。

## 2. 设计原则

- 所有配置使用稳定 ID
- 所有跨表引用只通过 ID 关联
- 策划显示名称与程序唯一键分离
- 静态配置与运行时状态分离
- 新章节应主要通过新增配置接入，而不是修改场景逻辑

## 3. 数据分层

### 3.1 静态配置

静态配置用于描述不会在运行中被直接改写的内容：

- `volumes`
- `chapters`
- `story_nodes`
- `maps`
- `npcs`
- `heroes`
- `enemies`
- `items`
- `equipment`
- `shops`
- `quests`
- `events`
- `battles`
- `dialogues`

### 3.2 运行时状态

运行时状态用于描述存档中的玩家进度：

- 当前卷与当前章节
- 当前地图与坐标
- 队伍成员状态
- 背包与装备状态
- 主线任务与支线任务状态
- 已完成剧情节点
- 已触发事件
- 已击败关键敌将

## 4. 关键表结构

### 4.1 `volumes`

用途：描述一整卷的叙事与玩法边界。

建议字段：

```json
{
  "id": "volume_01",
  "order": 1,
  "name": "黄巾风云",
  "chapterIds": [
    "chapter_001",
    "chapter_002",
    "chapter_003",
    "chapter_004",
    "chapter_005",
    "chapter_006",
    "chapter_007",
    "chapter_008"
  ],
  "theme": "乱世开端与义军成军",
  "summary": "完成三兄弟结义，并以黄巾篇建立全作基础循环。",
  "systemUnlocks": ["dialogue", "shop", "equipment", "battle_basic", "party_basic"]
}
```

### 4.2 `chapters`

用途：描述单章的范围、入口、出口与核心目标。

建议字段：

```json
{
  "id": "chapter_001",
  "volumeId": "volume_01",
  "order": 1,
  "name": "桃园结义",
  "startNodeId": "node_001_prologue",
  "endNodeId": "node_010_chapter_clear",
  "recommendedLevel": 1,
  "mapIds": [
    "map_lousang_village",
    "map_zhangfei_street",
    "map_village_gate_road",
    "map_peach_garden",
    "map_lousang_outskirts"
  ],
  "questIds": [
    "quest_001_find_elder",
    "quest_001_meet_heroes",
    "quest_001_handle_raiders",
    "quest_001_go_peach_garden",
    "quest_001_recruit_militia",
    "quest_001_defeat_scout_captain"
  ],
  "unlocksAfterClear": ["chapter_002", "area_lousang_outskirts_east"],
  "completionFlag": "chapter_001_cleared"
}
```

### 4.3 `story_nodes`

用途：描述可被回顾、统计与串联的关键剧情节点。

建议字段：

```json
{
  "id": "node_005_peach_oath",
  "chapterId": "chapter_001",
  "name": "桃园结义",
  "type": "major_cutscene",
  "triggerEventId": "event_enter_peach_garden_center",
  "nextNodeIds": ["node_006_recruit_militia"],
  "flagsOnComplete": ["peach_oath_complete"],
  "journalText": "刘备、关羽、张飞于桃园盟誓，决定同心讨贼。"
}
```

### 4.4 `maps`

用途：描述地图基础信息与地图用途。

建议字段：

```json
{
  "id": "map_lousang_village",
  "name": "楼桑村",
  "sceneKey": "MapScene",
  "mapAssetKey": "lousang-village",
  "category": "safe_zone",
  "entryPoints": [
    { "id": "spawn_default", "x": 112, "y": 120 }
  ],
  "eventZoneIds": [
    "zone_elder_house",
    "zone_market",
    "zone_village_gate"
  ],
  "shopIds": ["shop_lousang_general"],
  "npcIds": ["npc_elder_lousang", "npc_market_merchant"]
}
```

### 4.5 `npcs`

用途：统一描述 NPC 的展示、交互与剧情作用。

建议字段：

```json
{
  "id": "npc_elder_lousang",
  "name": "楼桑长者",
  "mapId": "map_lousang_village",
  "role": "guide",
  "spriteKey": "elder",
  "position": { "x": 160, "y": 104 },
  "interactionEventId": "event_talk_elder_first",
  "repeatEventId": "event_talk_elder_repeat"
}
```

### 4.6 `heroes`

用途：描述可入队角色的静态定义。

建议字段：

```json
{
  "id": "hero_liubei",
  "name": "刘备",
  "title": "中山靖王之后",
  "baseStats": {
    "hp": 100,
    "bp": 60,
    "attack": 16,
    "defense": 4,
    "intelligence": 12,
    "speed": 8
  },
  "growthProfile": "balanced_support",
  "defaultEquipmentIds": [
    "weapon_twin_swords",
    "body_training_robe",
    "head_cloth_headband",
    "shoes_cloth_shoes"
  ],
  "joinEventId": "event_chapter_start_liubei"
}
```

### 4.7 `enemies`

用途：描述敌人基础数值与行为标签。

建议字段：

```json
{
  "id": "enemy_yellow_turban_scout_captain",
  "name": "黄巾乡党头目",
  "group": "yellow_turban",
  "rank": "elite",
  "stats": {
    "hp": 90,
    "bp": 20,
    "attack": 14,
    "defense": 5,
    "speed": 7
  },
  "skillIds": ["skill_heavy_slash"],
  "dropTableId": "drop_chapter_001_boss",
  "portraitId": "yellow_turban_captain"
}
```

### 4.8 `items` 与 `equipment`

用途：区分消耗品与装备配置。

建议字段：

```json
{
  "id": "item_basic_herb",
  "name": "草药",
  "type": "consumable",
  "target": "single_ally",
  "effect": {
    "restoreHp": 30
  },
  "price": 12,
  "stackLimit": 99
}
```

```json
{
  "id": "weapon_twin_swords",
  "name": "雌雄双剑",
  "slot": "weapon",
  "statBonuses": {
    "attack": 4
  },
  "price": 80
}
```

### 4.9 `shops`

用途：描述商店出售内容与开启条件。

建议字段：

```json
{
  "id": "shop_lousang_general",
  "name": "楼桑杂货铺",
  "mapId": "map_lousang_village",
  "goods": [
    { "itemId": "item_basic_herb", "price": 12 },
    { "equipmentId": "body_training_robe", "price": 40 }
  ],
  "unlockConditions": []
}
```

### 4.10 `quests`

用途：统一描述主线与支线任务。

建议字段：

```json
{
  "id": "quest_001_find_elder",
  "chapterId": "chapter_001",
  "type": "main",
  "title": "拜访楼桑长者",
  "description": "黄巾乱讯传入乡里，先去向长者问明形势。",
  "acceptConditions": ["chapter_001_started"],
  "completionConditions": ["met_elder"],
  "nextQuestId": "quest_001_meet_heroes",
  "reward": {
    "gold": 0,
    "itemIds": []
  }
}
```

### 4.11 `events`

用途：描述可执行的剧情逻辑单元。

建议字段：

```json
{
  "id": "event_enter_peach_garden_center",
  "mapId": "map_peach_garden",
  "trigger": {
    "type": "zone_enter",
    "zoneId": "zone_oath_center"
  },
  "conditions": ["met_guanyu", "met_zhangfei"],
  "actions": [
    { "type": "play_dialogue", "dialogueId": "dialogue_peach_oath" },
    { "type": "add_party_member", "heroId": "hero_guanyu" },
    { "type": "add_party_member", "heroId": "hero_zhangfei" },
    { "type": "set_flag", "flag": "peach_oath_complete", "value": true },
    { "type": "advance_quest", "questId": "quest_001_recruit_militia" }
  ]
}
```

### 4.12 `battles`

用途：描述战斗入口、敌军编成、奖励与战后跳转。

建议字段：

```json
{
  "id": "battle_001_scout_captain",
  "chapterId": "chapter_001",
  "name": "楼桑村外迎敌",
  "battleType": "boss",
  "enemyIds": [
    "enemy_yellow_turban_scout_captain",
    "enemy_yellow_turban_raider",
    "enemy_yellow_turban_raider"
  ],
  "reward": {
    "experience": 80,
    "gold": 45,
    "itemIds": ["item_basic_herb"]
  },
  "onVictory": [
    { "type": "set_flag", "flag": "defeated_scout_captain", "value": true },
    { "type": "set_flag", "flag": "chapter_001_cleared", "value": true },
    { "type": "set_flag", "flag": "chapter_002_unlocked", "value": true }
  ],
  "onDefeat": [
    { "type": "warp", "mapId": "map_lousang_village", "entryPointId": "spawn_default" }
  ]
}
```

### 4.13 `dialogues`

用途：统一描述对话文本与分支。

建议字段：

```json
{
  "id": "dialogue_peach_oath",
  "speakerSequence": [
    { "speaker": "liubei", "text": "今汉室倾危，百姓流离，我等岂可坐视？" },
    { "speaker": "guanyu", "text": "愿从兄长，共扶社稷。" },
    { "speaker": "zhangfei", "text": "但求同心讨贼，死生不负！" }
  ],
  "endActions": []
}
```

## 5. 存档结构建议

### 5.1 顶层结构

```json
{
  "meta": {
    "saveVersion": 1,
    "updatedAt": "2026-07-26T16:00:00Z"
  },
  "progress": {
    "currentVolumeId": "volume_01",
    "currentChapterId": "chapter_001",
    "currentMapId": "map_lousang_village",
    "currentEntryPointId": "spawn_default"
  },
  "party": {
    "activeHeroIds": ["hero_liubei"],
    "reserveHeroIds": [],
    "heroStates": {}
  },
  "inventory": {
    "itemCounts": {},
    "equipmentIds": []
  },
  "quests": {
    "activeQuestIds": ["quest_001_find_elder"],
    "completedQuestIds": []
  },
  "story": {
    "flags": {
      "chapter_001_started": true,
      "met_elder": false,
      "met_zhangfei": false,
      "met_guanyu": false,
      "peach_oath_complete": false,
      "won_first_battle": false,
      "defeated_scout_captain": false,
      "chapter_001_cleared": false
    },
    "completedNodeIds": []
  }
}
```

### 5.2 兼容规则

- 旧存档缺失字段时必须补默认值
- 未识别字段允许保留，避免未来版本读档出错
- 所有布尔剧情标记默认值为 `false`
- 所有数组字段默认值为空数组

## 6. 与当前原型的对应关系

当前原型已有的 `GameState` 只覆盖：

- 单主角属性
- 少量旗标
- 简单装备与背包

后续需要逐步扩展为：

- `hero` -> `party.heroStates`
- `flags` -> `story.flags`
- 当前地图与章节进度单独入档
- 战斗奖励与任务推进通过事件系统统一落档

## 7. 首批必做字段

如果只做第一章垂直切片，首批必须优先稳定的字段包括：

- `currentVolumeId`
- `currentChapterId`
- `currentMapId`
- `activeHeroIds`
- `heroStates`
- `activeQuestIds`
- `completedQuestIds`
- `story.flags`
- `completedNodeIds`

## 8. 当前结论

第一章所需的数据结构已经足以抽象出整部作品的基本内容生产模型：卷、章、节点、地图、任务、事件、战斗、对话与存档九类核心数据。

后续实现应先以这些表为目标组织读取与校验逻辑，再逐步替换当前场景内的硬编码流程。

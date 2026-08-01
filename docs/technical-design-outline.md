# 技术设计拆分方案

## 1. 文档目标

本文档用于把第一章《桃园结义》的策划内容映射到当前 Phaser 3 + TypeScript + Vite 原型的技术结构中，明确哪些逻辑应继续留在场景层，哪些必须抽离为系统层与数据层。

本阶段仍然只做技术设计，不直接改代码。

## 2. 当前原型现状

当前项目已经具备一套可运行的 RPG 原型骨架，主要由以下模块构成：

- `src/game/scenes/BootScene.ts`
- `src/game/scenes/MapScene.ts`
- `src/game/scenes/BattleScene.ts`
- `src/game/state/GameState.ts`
- `src/game/data/dialogues.ts`
- `src/game/ui/*.ts`

现状特点如下：

- `MapScene.ts` 同时承担地图、NPC、交互、任务提示、出村触发与部分剧情流程
- `BattleScene.ts` 同时承担敌军数据、指令菜单、战斗结算与战后奖励
- `GameState.ts` 当前仍以单主角状态和少量旗标为主
- `dialogues.ts` 已经具备静态文本数据入口，但尚未形成完整事件驱动结构

结论：

- 原型可继续扩展，不需要推翻重写
- 但必须在进入第一章实现前完成职责拆分，否则后续 112 章扩展会迅速失控

## 3. 目标架构

建议采用三层结构：

### 3.1 场景层

职责：

- 显示地图、角色、摄像机与过场
- 接收输入
- 响应系统层发来的显示命令
- 管理本场景生命周期

禁止承担：

- 章节流程硬编码
- 任务推进规则硬编码
- 战斗奖励公式硬编码
- 存档结构拼装逻辑

### 3.2 系统层

职责：

- 章节推进管理
- 任务状态管理
- 事件执行与剧情标记写入
- 战斗发起、结算与奖励分发
- 地图切换与入口控制
- 队伍状态与存档同步

### 3.3 数据层

职责：

- 读取卷章、地图、任务、事件、战斗、对话等配置
- 提供基于 ID 的统一查询接口
- 提供基础校验与默认值补全

## 4. 推荐目录结构

建议在现有 `src/game` 下逐步扩展为：

```text
src/game/
  data/
    dialogues.ts
    volumes.ts
    chapters.ts
    maps.ts
    quests.ts
    events.ts
    battles.ts
    heroes.ts
    enemies.ts
    items.ts
    equipment.ts
  scenes/
    BootScene.ts
    MapScene.ts
    BattleScene.ts
  state/
    GameState.ts
    SaveStore.ts
  systems/
    ChapterSystem.ts
    QuestSystem.ts
    EventSystem.ts
    BattleSystem.ts
    PartySystem.ts
    MapFlowSystem.ts
  services/
    DataRepository.ts
    SaveMigration.ts
  types/
    chapter.ts
    event.ts
    quest.ts
    battle.ts
    save.ts
```

本阶段不要求一次性把所有目录建完，但技术设计必须先按这个目标组织。

## 5. 模块职责拆分

### 5.1 `BootScene`

保留职责：

- 资源预载
- 游戏启动
- 初始化默认配置读取

后续新增职责：

- 初始化数据仓库
- 初始化存档版本检查

### 5.2 `MapScene`

保留职责：

- 地图渲染
- 角色移动与碰撞
- 地图内 UI 挂载
- 接受来自事件系统的镜头移动、人物转向与对白播放请求

需要移出的职责：

- “第一次见长者后更新主线”
- “从村口出发就直接进入固定战斗”
- “不同阶段显示不同任务文案”的分支判断

这些逻辑应改为通过 `ChapterSystem + EventSystem + QuestSystem` 决定。

### 5.3 `BattleScene`

保留职责：

- 战斗画面展示
- 战斗输入交互
- 角色动作与表现

需要移出的职责：

- 敌军静态数据定义
- 奖励数值硬编码
- 战斗胜负后的剧情推进判断

这些逻辑应交给：

- `BattleSystem` 负责战斗编成与结算
- `EventSystem` 负责战后动作
- `QuestSystem` 负责任务推进

### 5.4 `GameState`

保留职责：

- 定义存档结构
- 读档与存档
- 默认值补全

需要扩展的方向：

- 从单主角结构扩展到队伍结构
- 从少量布尔旗标扩展到通用剧情标记
- 记录当前卷、当前章、当前地图与当前任务

## 6. 首批系统设计

### 6.1 `ChapterSystem`

职责：

- 根据 `currentChapterId` 提供章节信息
- 判断章节是否开始、完成、解锁
- 负责章节切换时设置进入状态

第一章应用场景：

- 开始第一章时写入 `chapter_001_started`
- 首领战胜利后写入 `chapter_001_cleared`
- 自动解锁 `chapter_002`

### 6.2 `QuestSystem`

职责：

- 接取任务
- 推进任务
- 完成任务
- 生成当前目标文本

第一章应用场景：

- 长者对话后推进到“结识豪杰”
- 桃园结义后推进到“招募乡勇”
- 首领战胜利后结束本章任务链

### 6.3 `EventSystem`

职责：

- 统一执行事件动作
- 根据条件决定事件能否触发
- 支持对白、加队友、写旗标、开关入口、发起战斗、发奖励

建议支持的首批动作：

- `play_dialogue`
- `set_flag`
- `advance_quest`
- `add_party_member`
- `start_battle`
- `warp`
- `grant_reward`
- `unlock_gate`

### 6.4 `BattleSystem`

职责：

- 根据 `battleId` 读取敌军编成
- 计算结算奖励
- 将战斗结果回写到存档
- 通知事件系统执行战后动作

第一章应用场景：

- `battle_001_gate_raiders`
- `battle_001_scout_captain`

### 6.5 `PartySystem`

职责：

- 管理出战成员
- 管理入队与离队
- 统一提供角色当前属性

第一章应用场景：

- 桃园结义后把关羽、张飞加入可出战队伍

### 6.6 `MapFlowSystem`

职责：

- 根据章节状态控制地图入口与出口
- 管理地图出生点
- 根据剧情阶段显示不同交互目标

第一章应用场景：

- 结义前封闭村外区域
- 结义后开放桃园回村和出村口
- 首领战前开放楼桑村外战区

## 7. 数据读取方案

### 7.1 `DataRepository`

建议建立统一数据访问层，负责：

- 通过 ID 查询卷、章、任务、地图、事件、战斗
- 提供基础缓存
- 在开发期执行配置校验

示例接口：

```ts
getChapter(id: string)
getQuest(id: string)
getEvent(id: string)
getBattle(id: string)
getMap(id: string)
```

### 7.2 校验目标

首批至少校验以下问题：

- ID 是否唯一
- 章节引用的任务是否存在
- 事件引用的对话与战斗是否存在
- 地图引用的 NPC 与商店是否存在
- 下一任务或下一节点是否形成死链

## 8. 第一章落地方案

### 8.1 第一阶段

目标：

- 不重构全部系统
- 只为第一章做最小拆分

建议动作：

- 把第一章剧情旗标统一收口到 `story.flags`
- 把任务定义抽到 `quests.ts`
- 把第一章两场战斗抽到 `battles.ts`
- 把长者、张飞、关羽与桃园结义流程抽到 `events.ts`

### 8.2 第二阶段

目标：

- 让 `MapScene` 只负责地图与表现
- 让第一章主线流程通过系统驱动

建议动作：

- 由 `MapScene` 触发某个 `eventId`
- 由 `EventSystem` 判断条件并执行动作
- 由 `QuestSystem` 生成 HUD 主线提示

### 8.3 第三阶段

目标：

- 让 `BattleScene` 与具体敌将解耦

建议动作：

- 进入战斗时只传 `battleId`
- 战斗编成、奖励与战后状态都从 `BattleSystem` 中读取与结算

## 9. 技术风险与控制

### 9.1 主要风险

- 第一章实现时仍把逻辑散落回 `MapScene`
- 数据结构尚未稳定就提前扩写第二章
- `GameState` 继续按单主角设计，导致后续返工
- 战斗配置继续写死在 `BattleScene`

### 9.2 控制方式

- 先跑通第一章样板，不同时扩写第二章内容
- 先定 `quest`、`event`、`battle` 三类配置
- 每次新增逻辑先判断是数据问题、系统问题还是场景问题

## 10. 当前结论

当前原型最需要的不是增加更多场景功能，而是把第一章会重复出现的通用逻辑，从 `MapScene`、`BattleScene` 和 `GameState` 中拆出来。

只要这一轮技术拆分能支撑第一章《桃园结义》以数据驱动方式落地，后续 112 章的扩展成本才会真正可控。

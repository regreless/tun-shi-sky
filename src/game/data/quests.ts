import type { GameState } from "../state/GameState";

/** 叙事层级：任务在故事中的角色 */
export type QuestCategory = "main" | "side" | "character" | "faction";

/** 玩法类型：玩家实际操作什么 */
export type QuestType =
  | "dialogue"
  | "battle"
  | "escort"
  | "fetch"
  | "puzzle"
  | "defense"
  | "management"
  | "choice"
  | "escape";

export type QuestTypeMeta = {
  label: string;
  badge: string;
};

/** 玩法类型元信息（任务面板徽章与 HUD 标签） */
export const questTypeMeta: Record<QuestType, QuestTypeMeta> = {
  dialogue: { label: "对话", badge: "访" },
  battle: { label: "讨伐", badge: "战" },
  escort: { label: "护送", badge: "护" },
  fetch: { label: "寻物", badge: "寻" },
  puzzle: { label: "智谋", badge: "谋" },
  defense: { label: "守城", badge: "守" },
  management: { label: "经营", badge: "募" },
  choice: { label: "抉择", badge: "择" },
  escape: { label: "追击", badge: "追" },
};

export const questCategoryMeta: Record<QuestCategory, { label: string }> = {
  main: { label: "主线" },
  side: { label: "支线" },
  character: { label: "人物事件" },
  faction: { label: "势力线" },
};

export type QuestDefinition = {
  id: string;
  title: string;
  objectiveText: string;
  /** 叙事层级 */
  category: QuestCategory;
  /** 玩法类型 */
  type: QuestType;
  /** 归属章节 */
  chapterId: string;
  /** 对应历史事件/名场面 */
  eventName?: string;
  /** 关联人物 */
  characterNames?: string[];
  /** 奖励提示（支线展示用） */
  rewardHint?: string;
  /** 主线链上的下一个任务 */
  nextQuestId?: string;
};

export const questCatalog: Record<string, QuestDefinition> = {
  quest_001_find_elder: {
    id: "quest_001_find_elder",
    title: "拜访楼桑长者",
    objectiveText: "在村中听乱讯，然后去长者居所问明形势",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_001",
    eventName: "乱讯传乡",
    characterNames: ["刘备"],
    nextQuestId: "quest_001_handle_raiders",
  },
  quest_001_scene_one_complete: {
    id: "quest_001_scene_one_complete",
    title: "长者告急",
    objectiveText: "再次拜访长者，进入第二场“长者告急”",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_001",
    eventName: "长者召议",
    characterNames: ["刘备", "楼桑长者"],
    nextQuestId: "quest_001_go_zhangfei_street",
  },
  quest_001_scene_two_complete: {
    id: "quest_001_scene_two_complete",
    title: "张飞邀约",
    objectiveText: "第二场已完成，等待下一场“庄前议义”",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_001",
  },
  quest_001_go_zhangfei_street: {
    id: "quest_001_go_zhangfei_street",
    title: "前往张飞庄前街",
    objectiveText: "前往右上方张飞庄前街",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_001",
    eventName: "张飞登场",
    characterNames: ["张飞"],
    nextQuestId: "quest_001_scene_three_complete",
  },
  quest_001_scene_three_complete: {
    id: "quest_001_scene_three_complete",
    title: "庄前议义",
    objectiveText: "第三场已完成，等待下一场“庄前议义”",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_001",
    eventName: "庄前议义",
    characterNames: ["刘备", "张飞"],
  },
  quest_001_handle_raiders: {
    id: "quest_001_handle_raiders",
    title: "前往村口查看骚乱",
    objectiveText: "前往右侧村口查看骚乱",
    category: "main",
    type: "battle",
    chapterId: "chapter_001",
    eventName: "村口骚乱",
    characterNames: ["刘备", "张飞"],
    nextQuestId: "quest_001_report_back",
  },
  quest_001_report_back: {
    id: "quest_001_report_back",
    title: "回村向长者复命",
    objectiveText: "回村向长者复命",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_001",
    eventName: "回村复命",
    characterNames: ["刘备", "楼桑长者"],
  },
  // ── 第一章后半：关羽登场 → 桃园结义 → 募兵 → 首领战 ──
  quest_001_go_peach_garden: {
    id: "quest_001_go_peach_garden",
    title: "前往桃园",
    objectiveText: "出村口，前往村后桃园",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_001",
    eventName: "桃园之约",
    characterNames: ["刘备", "关羽", "张飞"],
    nextQuestId: "quest_001_recruit_militia",
  },
  quest_001_recruit_militia: {
    id: "quest_001_recruit_militia",
    title: "招募乡勇",
    objectiveText: "到张飞庄前，召集乡勇共商出兵",
    category: "main",
    type: "management",
    chapterId: "chapter_001",
    eventName: "募义勇",
    characterNames: ["张飞", "刘备"],
    nextQuestId: "quest_001_defeat_scout_captain",
  },
  quest_001_defeat_scout_captain: {
    id: "quest_001_defeat_scout_captain",
    title: "村外迎敌",
    objectiveText: "出村口迎战黄巾乡党头目",
    category: "main",
    type: "battle",
    chapterId: "chapter_001",
    eventName: "楼桑村外迎敌",
    characterNames: ["刘备", "关羽", "张飞"],
  },
  // ── 支线（demo：任务面板展示用）──
  quest_001_apothecary_letter: {
    id: "quest_001_apothecary_letter",
    title: "为药铺送信",
    objectiveText: "把药铺的求药信送到张飞庄",
    category: "side",
    type: "fetch",
    chapterId: "chapter_001",
    rewardHint: "金币·草药",
  },
  quest_001_fetch_parcel: {
    id: "quest_001_fetch_parcel",
    title: "寻回丢失的包裹",
    objectiveText: "在村口道找回村民丢失的包裹",
    category: "side",
    type: "fetch",
    chapterId: "chapter_001",
    rewardHint: "金币·回复品",
  },
  // ── 人物事件（demo：任务面板展示用）──
  quest_001_zhangfei_militia: {
    id: "quest_001_zhangfei_militia",
    title: "替张飞招呼乡勇",
    objectiveText: "替张飞在村中招呼第一批乡勇",
    category: "character",
    type: "management",
    chapterId: "chapter_001",
    eventName: "募义勇",
    characterNames: ["张飞"],
    rewardHint: "张飞好感·乡勇入队",
  },
  // ── 第二章：乡勇初成（主线链 5 步）──
  quest_002_zhangfei_estate: {
    id: "quest_002_zhangfei_estate",
    title: "张飞庄前议事",
    objectiveText: "前往张飞庄前，与张飞共商募兵大计",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_002",
    eventName: "散家财聚义勇",
    characterNames: ["张飞", "刘备"],
    nextQuestId: "quest_002_merchant_funding",
  },
  quest_002_merchant_funding: {
    id: "quest_002_merchant_funding",
    title: "中山双商来助",
    objectiveText: "回长者处打听中山双商的资助消息",
    category: "main",
    type: "dialogue",
    chapterId: "chapter_002",
    eventName: "中山双商资助",
    characterNames: ["张世平", "苏双", "长者"],
    nextQuestId: "quest_002_recruit_militia",
  },
  quest_002_recruit_militia: {
    id: "quest_002_recruit_militia",
    title: "招募乡勇",
    objectiveText: "在村中招募青壮，聚成乡勇队伍",
    category: "main",
    type: "management",
    chapterId: "chapter_002",
    eventName: "聚乡勇五百",
    characterNames: ["张飞", "刘备"],
    nextQuestId: "quest_002_forge_arms",
  },
  quest_002_forge_arms: {
    id: "quest_002_forge_arms",
    title: "打造兵器",
    objectiveText: "寻乡民打听铁匠铺，把镔铁打成兵器",
    category: "main",
    type: "fetch",
    chapterId: "chapter_002",
    eventName: "镔铁铸兵",
    characterNames: ["关羽"],
    nextQuestId: "quest_002_ready_march",
  },
  quest_002_ready_march: {
    id: "quest_002_ready_march",
    title: "整装待发",
    objectiveText: "回长者处复命，响应应募文书整装出发",
    category: "main",
    type: "choice",
    chapterId: "chapter_002",
    eventName: "应募出征",
    characterNames: ["刘备", "关羽", "张飞"],
  },
  // ── 第二章支线（demo：任务面板展示用）──
  quest_002_fetch_iron: {
    id: "quest_002_fetch_iron",
    title: "收集镔铁",
    objectiveText: "在村中各处收集散落的镔铁",
    category: "side",
    type: "fetch",
    chapterId: "chapter_002",
    rewardHint: "金币·铁器",
  },
  quest_002_drill: {
    id: "quest_002_drill",
    title: "操练乡勇",
    objectiveText: "在村口道与乡勇教头过招，提振士气",
    category: "side",
    type: "management",
    chapterId: "chapter_002",
    rewardHint: "经验·士气",
  },
  // ── 第二章人物事件 ──
  quest_002_zhangfei_sells_estate: {
    id: "quest_002_zhangfei_sells_estate",
    title: "张飞变卖庄产",
    objectiveText: "见证张飞变卖庄产，倾尽家财购置马匹兵器",
    category: "character",
    type: "management",
    chapterId: "chapter_002",
    eventName: "散家财",
    characterNames: ["张飞"],
    rewardHint: "张飞事件线·乡勇军马",
  },
};

export function getQuest(id: string): QuestDefinition | undefined {
  return questCatalog[id];
}

/** 当前主线任务（任务队列最前一个） */
export function getPrimaryQuest(state: GameState): QuestDefinition | undefined {
  const currentQuestId = state.quests.activeQuestIds[0];
  return currentQuestId ? questCatalog[currentQuestId] : undefined;
}

/** HUD 目标文本：带玩法类型标签 */
export function getObjectiveText(state: GameState): string {
  const quest = getPrimaryQuest(state);
  if (!quest) {
    return "当前切片已完成，可继续扩展下一步";
  }
  const typeLabel = questTypeMeta[quest.type].label;
  return `【${typeLabel}】${quest.objectiveText}`;
}

/** 某一章节的全部任务（按 主线→人物事件→支线 排序） */
export function getChapterQuests(chapterId: string): QuestDefinition[] {
  return Object.values(questCatalog)
    .filter((quest) => quest.chapterId === chapterId)
    .sort((a, b) => categoryOrder(a.category) - categoryOrder(b.category));
}

function categoryOrder(category: QuestCategory): number {
  switch (category) {
    case "main":
      return 0;
    case "character":
      return 1;
    case "side":
      return 2;
    case "faction":
      return 3;
  }
}

// ─────────────────────────────────────────────
// 人物事件线：章节 × 人物历史事件 的内容蓝图
// ─────────────────────────────────────────────

export type CharacterEventEntry = {
  chapterId: string;
  eventName: string;
  type: QuestType;
};

export type CharacterEventLine = {
  characterId: string;
  characterName: string;
  events: CharacterEventEntry[];
};

/** 主要人物事件线（跨卷预览；chapterId 对应 story-chapter-roadmap 的章节号） */
export const characterEventLines: CharacterEventLine[] = [
  {
    characterId: "hero_liubei",
    characterName: "刘备",
    events: [
      { chapterId: "chapter_001", eventName: "桃园结义", type: "dialogue" },
      { chapterId: "chapter_025", eventName: "三让徐州", type: "choice" },
      { chapterId: "chapter_038", eventName: "煮酒论英雄", type: "dialogue" },
      { chapterId: "chapter_046", eventName: "三顾茅庐", type: "dialogue" },
      { chapterId: "chapter_052", eventName: "携民渡江", type: "escort" },
      { chapterId: "chapter_090", eventName: "白帝托孤", type: "dialogue" },
    ],
  },
  {
    characterId: "hero_guanyu",
    characterName: "关羽",
    events: [
      { chapterId: "chapter_018", eventName: "温酒斩华雄", type: "battle" },
      { chapterId: "chapter_036", eventName: "斩颜良诛文丑", type: "battle" },
      { chapterId: "chapter_040", eventName: "千里走单骑", type: "escort" },
      { chapterId: "chapter_057", eventName: "华容道义释曹操", type: "choice" },
      { chapterId: "chapter_080", eventName: "水淹七军", type: "battle" },
      { chapterId: "chapter_084", eventName: "败走麦城", type: "escape" },
    ],
  },
  {
    characterId: "hero_zhangfei",
    characterName: "张飞",
    events: [
      { chapterId: "chapter_020", eventName: "三英战吕布", type: "battle" },
      { chapterId: "chapter_053", eventName: "长坂桥退曹", type: "battle" },
      { chapterId: "chapter_068", eventName: "义释严颜", type: "choice" },
    ],
  },
  {
    characterId: "hero_zhuge_liang",
    characterName: "诸葛亮",
    events: [
      { chapterId: "chapter_048", eventName: "隆中对", type: "dialogue" },
      { chapterId: "chapter_049", eventName: "博望试火", type: "puzzle" },
      { chapterId: "chapter_056", eventName: "借东风", type: "puzzle" },
      { chapterId: "chapter_094", eventName: "七擒孟获", type: "battle" },
      { chapterId: "chapter_098", eventName: "空城计", type: "puzzle" },
      { chapterId: "chapter_101", eventName: "五丈原", type: "dialogue" },
    ],
  },
];

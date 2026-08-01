export type EquipmentSlot = "head" | "body" | "weapon" | "shoes";

export type EquipmentItem = {
  id: string;
  name: string;
  slot: EquipmentSlot;
  attack?: number;
  defense?: number;
  speed?: number;
};

export const equipmentCatalog: Record<string, EquipmentItem> = {
  clothHeadband: { id: "clothHeadband", name: "布巾", slot: "head", defense: 1 },
  ironHelmet: { id: "ironHelmet", name: "铁盔", slot: "head", defense: 3 },
  trainingRobe: { id: "trainingRobe", name: "练武服", slot: "body", defense: 2 },
  leatherArmor: { id: "leatherArmor", name: "皮甲", slot: "body", defense: 4 },
  twinSwords: { id: "twinSwords", name: "雌雄双剑", slot: "weapon", attack: 4 },
  ironSword: { id: "ironSword", name: "铁剑", slot: "weapon", attack: 2 },
  clothShoes: { id: "clothShoes", name: "青布履", slot: "shoes", speed: 1 },
  ridingBoots: { id: "ridingBoots", name: "轻骑靴", slot: "shoes", defense: 1, speed: 2 },
};

export type EquipmentState = Record<EquipmentSlot, string | null>;

export type HeroState = {
  name: string;
  level: number;
  experience: number;
  gold: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  intelligence: number;
  equipment: EquipmentState;
  inventory: string[];
};

export type GameFlags = {
  introSeen: boolean;
  sceneOneComplete: boolean;
  sceneTwoComplete: boolean;
  sceneThreeComplete: boolean;
  metElder: boolean;
  gateBattleAvailable: boolean;
  firstBattleWon: boolean;
  reportedBackToElder: boolean;
  battleWins: number;
  /** 第一章后半：关羽登场 → 桃园结义 → 募兵 → 首领战 → 收束 */
  metGuanyu: boolean;
  peachOathComplete: boolean;
  defeatedScoutCaptain: boolean;
  chapterOneCleared: boolean;
  chapterOneEpilogueShown: boolean;
  /** 第二章：乡勇初成 */
  chapterTwoStarted: boolean;
  chapterTwoCleared: boolean;
  sparringDone: boolean;
};

export type QuestState = {
  activeQuestIds: string[];
  completedQuestIds: string[];
};

export type ProgressState = {
  currentChapterId: string;
};

export type GameState = {
  hero: HeroState;
  flags: GameFlags;
  quests: QuestState;
  progress: ProgressState;
};

export type BattleRewards = {
  experience: number;
  gold: number;
  levelsGained: number;
};

const saveKey = "taoyuan-slice-state";

export const defaultState: GameState = {
  hero: {
    name: "刘备",
    level: 1,
    experience: 0,
    gold: 20,
    hp: 100,
    maxHp: 100,
    attack: 16,
    defense: 4,
    intelligence: 12,
    equipment: {
      head: "clothHeadband",
      body: "trainingRobe",
      weapon: "twinSwords",
      shoes: "clothShoes",
    },
    inventory: [],
  },
  flags: {
    introSeen: false,
    sceneOneComplete: false,
    sceneTwoComplete: false,
    sceneThreeComplete: false,
    metElder: false,
    gateBattleAvailable: false,
    firstBattleWon: false,
    reportedBackToElder: false,
    battleWins: 0,
    metGuanyu: false,
    peachOathComplete: false,
    defeatedScoutCaptain: false,
    chapterOneCleared: false,
    chapterOneEpilogueShown: false,
    chapterTwoStarted: false,
    chapterTwoCleared: false,
    sparringDone: false,
  },
  quests: {
    activeQuestIds: ["quest_001_find_elder"],
    completedQuestIds: [],
  },
  progress: {
    currentChapterId: "chapter_001",
  },
};

export function getEquipmentItem(id: string | null): EquipmentItem | undefined {
  return id ? equipmentCatalog[id] : undefined;
}

export function getExperienceToNextLevel(level: number): number {
  return Math.max(100, level * 100);
}

export function grantBattleRewards(
  hero: HeroState,
  experience: number,
  gold: number,
): BattleRewards {
  hero.experience += experience;
  hero.gold += gold;

  let levelsGained = 0;
  let requiredExperience = getExperienceToNextLevel(hero.level);

  while (hero.experience >= requiredExperience) {
    hero.experience -= requiredExperience;
    hero.level += 1;
    hero.maxHp += 18;
    hero.attack += 3;
    hero.defense += 2;
    hero.intelligence += 1;
    levelsGained += 1;
    requiredExperience = getExperienceToNextLevel(hero.level);
  }

  if (levelsGained > 0) {
    hero.hp = hero.maxHp;
  }

  return { experience, gold, levelsGained };
}

export function getHeroStats(hero: HeroState): {
  attack: number;
  defense: number;
  speed: number;
} {
  return Object.values(hero.equipment).reduce(
    (stats, itemId) => {
      const item = getEquipmentItem(itemId);
      stats.attack += item?.attack ?? 0;
      stats.defense += item?.defense ?? 0;
      stats.speed += item?.speed ?? 0;
      return stats;
    },
    { attack: hero.attack, defense: hero.defense, speed: 0 },
  );
}

export function describeEquipmentItem(item: EquipmentItem): string {
  const bonuses = [
    item.attack ? `攻击 +${item.attack}` : "",
    item.defense ? `防御 +${item.defense}` : "",
    item.speed ? `移动 +${item.speed}` : "",
  ].filter(Boolean);

  return bonuses.join(" · ") || "无属性";
}

export function hasActiveQuest(state: GameState, questId: string): boolean {
  return state.quests.activeQuestIds.includes(questId);
}

export function activateQuest(state: GameState, questId: string): void {
  if (hasActiveQuest(state, questId)) {
    return;
  }

  state.quests.activeQuestIds.unshift(questId);
}

export function completeQuest(state: GameState, questId: string): void {
  state.quests.activeQuestIds = state.quests.activeQuestIds.filter((id) => id !== questId);

  if (!state.quests.completedQuestIds.includes(questId)) {
    state.quests.completedQuestIds.push(questId);
  }
}

export function advanceQuest(state: GameState, completedQuestId: string, nextQuestId?: string): void {
  completeQuest(state, completedQuestId);

  if (nextQuestId) {
    activateQuest(state, nextQuestId);
  }
}

export function loadGameState(): GameState {
  const raw = localStorage.getItem(saveKey);

  if (!raw) {
    return structuredClone(defaultState);
  }

  try {
    const saved = JSON.parse(raw) as Partial<GameState>;
    const savedHero = saved.hero as Partial<HeroState> | undefined;
    const hasIdEquipment = Object.values(savedHero?.equipment ?? {}).every(
      (value) => value === null || typeof value === "string",
    );

    return {
      hero: {
        ...structuredClone(defaultState.hero),
        ...savedHero,
        equipment: hasIdEquipment
          ? { ...defaultState.hero.equipment, ...savedHero?.equipment }
          : structuredClone(defaultState.hero.equipment),
        inventory: Array.isArray(savedHero?.inventory)
          ? savedHero.inventory.filter((id) => typeof id === "string" && equipmentCatalog[id])
          : structuredClone(defaultState.hero.inventory),
      },
      flags: {
        ...structuredClone(defaultState.flags),
        ...saved.flags,
      },
      quests: {
        activeQuestIds: Array.isArray(saved.quests?.activeQuestIds)
          ? saved.quests.activeQuestIds.filter((id) => typeof id === "string")
          : structuredClone(defaultState.quests.activeQuestIds),
        completedQuestIds: Array.isArray(saved.quests?.completedQuestIds)
          ? saved.quests.completedQuestIds.filter((id) => typeof id === "string")
          : structuredClone(defaultState.quests.completedQuestIds),
      },
      progress: {
        ...structuredClone(defaultState.progress),
        ...saved.progress,
      },
    };
  } catch {
    return structuredClone(defaultState);
  }
}

export function saveGameState(state: GameState): void {
  localStorage.setItem(saveKey, JSON.stringify(state));
}

export function resetGameState(): GameState {
  const state = structuredClone(defaultState);
  localStorage.setItem(saveKey, JSON.stringify(state));
  return state;
}

import {
  advanceQuest,
  type GameState,
} from "../state/GameState";

export type BattleCharacterId =
  | "liubei"
  | "guanyu"
  | "zhangfei"
  | "zhugeliang"
  | "zhaoyun"
  | "zuoci"
  | "lubu"
  | "zhangjiao"
  | "zhangbao"
  | "zhangliang";

export type BattleEnemyConfig = {
  renderId: BattleCharacterId;
  name: string;
  title: string;
  hp: number;
  attack: number;
  defense: number;
  experience: number;
  gold: number;
};

export type BattleConfig = {
  id: string;
  title: string;
  locationName: string;
  enemySummary: string;
  openingText: string;
  enemyProfiles: BattleEnemyConfig[];
  onVictory?: (state: GameState) => void;
};

const battleConfigs: Record<string, BattleConfig> = {
  battle_001_gate_raiders: {
    id: "battle_001_gate_raiders",
    title: "楼桑村口遭遇战",
    locationName: "楼桑村口",
    enemySummary: "黄巾哨兵头目",
    openingText: "村口骚乱已起，先击退这股黄巾前哨再回村报信。",
    enemyProfiles: [
      {
        renderId: "zhangjiao",
        name: "黄巾哨兵头目",
        title: "黄巾前哨",
        hp: 88,
        attack: 15,
        defense: 5,
        experience: 35,
        gold: 18,
      },
    ],
    onVictory: (state) => {
      state.flags.firstBattleWon = true;
      state.flags.battleWins += 1;
      // 任务推进交给战后自动过场 scene_005（关羽登场）
    },
  },
  battle_001_scout_captain: {
    id: "battle_001_scout_captain",
    title: "楼桑村外迎敌",
    locationName: "楼桑村外",
    enemySummary: "黄巾乡党头目 及喽啰",
    openingText: "黄巾乡党头目率众逼近村外，三兄弟列阵迎敌。",
    enemyProfiles: [
      {
        renderId: "zhangjiao",
        name: "黄巾乡党头目",
        title: "黄巾头目",
        hp: 110,
        attack: 17,
        defense: 6,
        experience: 60,
        gold: 40,
      },
      {
        renderId: "zhangbao",
        name: "黄巾喽啰",
        title: "黄巾贼众",
        hp: 48,
        attack: 12,
        defense: 3,
        experience: 20,
        gold: 10,
      },
      {
        renderId: "zhangliang",
        name: "黄巾喽啰",
        title: "黄巾贼众",
        hp: 48,
        attack: 12,
        defense: 3,
        experience: 20,
        gold: 10,
      },
    ],
    onVictory: (state) => {
      state.flags.defeatedScoutCaptain = true;
      state.flags.chapterOneCleared = true;
      state.flags.battleWins += 1;
      advanceQuest(state, "quest_001_defeat_scout_captain");
    },
  },
  battle_002_sparring: {
    id: "battle_002_sparring",
    title: "村口比武教习",
    locationName: "楼桑村口道",
    enemySummary: "乡勇教头",
    openingText: "乡勇教头正于村口操练，见你来，执棍邀你过招。",
    enemyProfiles: [
      {
        renderId: "zhangfei",
        name: "乡勇教头",
        title: "乡勇操练",
        hp: 60,
        attack: 12,
        defense: 4,
        experience: 25,
        gold: 12,
      },
    ],
    onVictory: (state) => {
      state.flags.sparringDone = true;
      state.flags.battleWins += 1;
    },
  },
  battle_debug_boss: {
    id: "battle_debug_boss",
    title: "桃园村外迎战",
    locationName: "桃园村外",
    enemySummary: "黄巾三将 · 张角 张宝 张梁",
    openingText: "刘关张列阵迎战黄巾三将，胜负将决定桃园村的安危。",
    enemyProfiles: [
      {
        renderId: "zhangjiao",
        name: "张角",
        title: "天公将军",
        hp: 120,
        attack: 20,
        defense: 7,
        experience: 60,
        gold: 45,
      },
      {
        renderId: "zhangbao",
        name: "张宝",
        title: "地公将军",
        hp: 150,
        attack: 24,
        defense: 9,
        experience: 85,
        gold: 65,
      },
      {
        renderId: "zhangliang",
        name: "张梁",
        title: "人公将军",
        hp: 180,
        attack: 28,
        defense: 11,
        experience: 110,
        gold: 85,
      },
    ],
    onVictory: (state) => {
      state.flags.firstBattleWon = true;
      state.flags.battleWins += 1;
    },
  },
};

export function getBattleConfig(id: string): BattleConfig {
  return battleConfigs[id] ?? battleConfigs.battle_debug_boss;
}

import type { DialogueLine } from "./dialogueTypes";
import {
  advanceQuest,
  saveGameState,
  type GameState,
} from "../state/GameState";

export type StorySceneId =
  | "scene_001_lousang_rumor"
  | "scene_002_elder_alarm"
  | "scene_003_zhangfei_street"
  | "scene_004_chapter2_open"
  | "scene_005_guanyu_arrival"
  | "scene_006_peach_oath"
  | "scene_007_chapter1_epilogue";
export type StoryActorId =
  | "liubei"
  | "messenger"
  | "elder"
  | "northVillager"
  | "motherVillager"
  | "youthVillager"
  | "guest"
  | "zhangfei"
  | "retainer"
  | "guanyu";

export type StoryActorDefinition = {
  id: StoryActorId;
  spriteKey: string;
  x: number;
  y: number;
  tint?: number;
  scale?: number;
};

/** 过场演出指令：让角色在场景中走动、转向、行礼，与台词交错播放。 */
export type StoryFacing = "down" | "up" | "left" | "right";

export type StoryBeat =
  | { kind: "line"; index: number }
  | { kind: "wait"; ms: number }
  | {
      kind: "walk";
      actorId: StoryActorId;
      x: number;
      y: number;
      /** 走路朝向（刘备有 4 向动画，其余角色为单帧滑动） */
      facing?: StoryFacing;
      /** 像素/秒，默认 70 */
      speed?: number;
    }
  | { kind: "face"; actorId: StoryActorId; facing: StoryFacing }
  | { kind: "bow"; actorId: StoryActorId }
  | { kind: "rise"; actorId: StoryActorId }
  | { kind: "burn" };

export type StorySceneDefinition = {
  id: StorySceneId;
  title: string;
  subtitle: string;
  location: string;
  background: "lousangVillage" | "peachGarden";
  actors: readonly StoryActorDefinition[];
  lines: readonly DialogueLine[];
  /** 分幕演出序列。未定义时退化为纯台词翻页（旧行为）。 */
  beats?: readonly StoryBeat[];
  applyOnComplete: (state: GameState) => void;
  nextScene: "MapScene";
  nextSceneData?: {
    spawnPoint?: "villageStart" | "elderDoor" | "zhangfeiStreet";
  };
};

const line = (speaker: string, text: string, actorId?: StoryActorId): DialogueLine => ({
  speaker,
  text,
  actorId,
});

const storyScenes: Record<StorySceneId, StorySceneDefinition> = {
  scene_001_lousang_rumor: {
    id: "scene_001_lousang_rumor",
    title: "第一场",
    subtitle: "楼桑村乱讯",
    location: "楼桑村",
    background: "lousangVillage",
    actors: [
      { id: "liubei", spriteKey: "hero-right", x: 112, y: 120 },
      { id: "messenger", spriteKey: "soldier", x: 146, y: 106, tint: 0xd6c4a4, scale: 0.92 },
      { id: "elder", spriteKey: "elder", x: 160, y: 104 },
      { id: "northVillager", spriteKey: "soldier", x: 92, y: 80, tint: 0xe8d5a8 },
      { id: "motherVillager", spriteKey: "soldier", x: 222, y: 122, tint: 0xd5c1e7 },
      { id: "youthVillager", spriteKey: "soldier", x: 208, y: 72, tint: 0xb9ddb4 },
    ],
    lines: [
      line("旁白", "楼桑乡里人心惶惶，黄巾乱讯已经传到村中。"),
      line("旁白", "刘备自村外归来，只见行人匆匆，家家闭户。"),
      line("刘备", "不过数日未归，村中竟惊惶至此。莫非乱势已逼近幽州了么？", "liubei"),
      line("报信村民", "玄德，你回来了正好。长者正在屋中召人商议，你快去看看吧。", "messenger"),
      line("刘备", "百姓无依，正是多事之秋。我这便去见长者。", "liubei"),
    ],
    applyOnComplete: (state) => {
      state.flags.introSeen = true;
      state.flags.sceneOneComplete = true;
      advanceQuest(state, "quest_001_find_elder", "quest_001_scene_one_complete");
      saveGameState(state);
    },
    nextScene: "MapScene",
    nextSceneData: {
      spawnPoint: "villageStart",
    },
  },
  scene_002_elder_alarm: {
    id: "scene_002_elder_alarm",
    title: "第二场",
    subtitle: "长者告急",
    location: "楼桑村长者居所",
    background: "lousangVillage",
    actors: [
      { id: "liubei", spriteKey: "hero-up", x: 160, y: 118 },
      { id: "elder", spriteKey: "elder", x: 160, y: 104 },
      { id: "guest", spriteKey: "soldier", x: 130, y: 104, tint: 0xd2c19d, scale: 0.92 },
    ],
    lines: [
      line("长者", "玄德，你总算回来了。", "elder"),
      line("刘备", "适才在村中所见，人情汹汹，皆言黄巾已起。敢问长者，实情究竟如何？", "liubei"),
      line("长者", "不是谣传，是祸事当真到了。巨鹿张角假托妖言，聚众作乱，各州各郡皆受震动。", "elder"),
      line("长者", "近来乡野之间，已有成股贼众劫粮夺道，官府自顾不暇，哪里还顾得上楼桑这样的小乡里。", "elder"),
      line("乡里来客", "前两日北路已有逃难百姓经过，说有村寨被焚，哭声一路不绝。", "guest"),
      line("刘备", "朝廷失纲，流民失所，方有今日之乱。只是兵乱一起，受苦最深的，终究还是无辜百姓。", "liubei"),
      line("长者", "我正忧此事。村西张飞，素来豪勇，好结宾客，常说愿为乡里出力。", "elder"),
      line("长者", "此外还有一位外来义士，姓关名羽，近来暂留此地，也不像寻常行旅。", "elder"),
      line("长者", "玄德，你素得乡人敬重。若有人能把这些肯出头的人联在一起，楼桑或许还有一线自保之机。", "elder"),
      line("刘备", "百姓有难，我岂能独善其身？若张飞真有义胆，关羽真是豪杰，我愿亲自去访。", "liubei"),
      line("长者", "事不宜迟。你先去张飞庄前看看，若能稳住乡勇士气，村中便不至先自乱阵脚。", "elder"),
    ],
    applyOnComplete: (state) => {
      state.flags.sceneTwoComplete = true;
      state.flags.metElder = true;
      advanceQuest(state, "quest_001_scene_one_complete", "quest_001_go_zhangfei_street");
      saveGameState(state);
    },
    nextScene: "MapScene",
    nextSceneData: {
      spawnPoint: "elderDoor",
    },
  },
  scene_003_zhangfei_street: {
    id: "scene_003_zhangfei_street",
    title: "第三场",
    subtitle: "张飞庄前街",
    location: "楼桑村西 张飞庄前",
    background: "lousangVillage",
    actors: [
      { id: "liubei", spriteKey: "hero-right", x: 132, y: 118 },
      { id: "zhangfei", spriteKey: "zhangfei-overworld", x: 212, y: 110, scale: 1.08 },
      { id: "retainer", spriteKey: "soldier", x: 242, y: 114, tint: 0xc9b58d, scale: 0.92 },
      { id: "youthVillager", spriteKey: "soldier", x: 192, y: 124, tint: 0xb9ddb4, scale: 0.92 },
    ],
    lines: [
      line("旁白", "刘备循着长者所指，一路来到楼桑村西的张飞庄前。"),
      line("旁白", "只见庄前人声杂沓，几名乡勇正听一位黑面壮士高声分派。"),
      line("张飞", "黄巾若敢踏进楼桑半步，俺也去把他们一个个掀翻出去！", "zhangfei"),
      line("庄客", "张家郎君已经把庄里青壮都召来了，人人都等你发话。", "retainer"),
      line("刘备", "此人声若雷霆，举止间却有统众之势，想来便是长者口中的张飞。", "liubei"),
      line("张飞", "那边来的是谁？既到庄前，何不报个姓名？", "zhangfei"),
      line("刘备", "在下刘备，字玄德。闻黄巾将乱乡里，特来求见壮士。", "liubei"),
      line("张飞", "原来你就是刘玄德。既是为护乡里而来，便不是空口说话之人。", "zhangfei"),
      line("张飞", "进庄来坐，俺也去正愁少个能共议大事的人。", "zhangfei"),
    ],
    applyOnComplete: (state) => {
      state.flags.sceneThreeComplete = true;
      advanceQuest(state, "quest_001_go_zhangfei_street", "quest_001_scene_three_complete");
      saveGameState(state);
    },
    nextScene: "MapScene",
    nextSceneData: {
      spawnPoint: "zhangfeiStreet",
    },
  },
  scene_004_chapter2_open: {
    id: "scene_004_chapter2_open",
    title: "第二章",
    subtitle: "乡勇初成",
    location: "楼桑村 长者居所",
    background: "lousangVillage",
    actors: [
      { id: "liubei", spriteKey: "hero-right", x: 120, y: 118 },
      { id: "elder", spriteKey: "elder", x: 160, y: 104 },
      { id: "zhangfei", spriteKey: "zhangfei-overworld", x: 214, y: 112, scale: 1.08 },
      { id: "guest", spriteKey: "soldier", x: 128, y: 88, tint: 0xd2c19d, scale: 0.92 },
      { id: "retainer", spriteKey: "soldier", x: 196, y: 88, tint: 0xc9b58d, scale: 0.92 },
    ],
    lines: [
      line("旁白", "桃园结义已毕，三兄弟回村，与长者共议聚义起兵之事。"),
      line("张飞", "玄德！俺已把庄产变卖，购得马匹铁器，只等你说一句“起兵”。", "zhangfei"),
      line("长者", "巧了，中山大商张世平、苏双路经楼桑，愿赠良马五十匹、金银五百两、镔铁一千斤。", "elder"),
      line("旁白", "二商之言，恰似雪中送炭，三兄弟相视而笑。"),
      line("刘备", "得此资助，乡勇可聚，兵器可成。翼德，且先回庄前，把庄中青壮聚起来。", "liubei"),
      line("刘备", "此番成军，当为乡里讨贼，不负结义之誓。", "liubei"),
    ],
    applyOnComplete: (state) => {
      state.flags.chapterTwoStarted = true;
      state.progress.currentChapterId = "chapter_002";
      advanceQuest(state, "quest_001_report_back", "quest_002_zhangfei_estate");
      saveGameState(state);
    },
    nextScene: "MapScene",
    nextSceneData: {
      spawnPoint: "villageStart",
    },
  },
  scene_005_guanyu_arrival: {
    id: "scene_005_guanyu_arrival",
    title: "第四场",
    subtitle: "义士关羽",
    location: "楼桑村村口道",
    background: "lousangVillage",
    actors: [
      { id: "liubei", spriteKey: "hero-right", x: 108, y: 118 },
      { id: "zhangfei", spriteKey: "zhangfei-overworld", x: 160, y: 112, scale: 1.08 },
      { id: "guanyu", spriteKey: "soldier", x: 216, y: 112, tint: 0x8fd0c4, scale: 1.05 },
    ],
    lines: [
      line("旁白", "村口一战，黄巾哨兵溃散。忽见一长髯大汉仗刀而来。"),
      line("关羽", "在下关羽，字云长。途经楼桑，见贼人扰民，特来相助。", "guanyu"),
      line("刘备", "云长义士！此间黄巾作乱，正需豪杰。若蒙不弃，愿共商讨贼之策。", "liubei"),
      line("张飞", "好汉子！俺张飞生平最敬重仗义之人！", "zhangfei"),
      line("关羽", "我观二位皆有济世之志。既同心讨贼，何不结为兄弟，生死相托？", "guanyu"),
      line("刘备", "正合我意！村后桃园花开正盛，我们三人便到桃园盟誓。", "liubei"),
    ],
    applyOnComplete: (state) => {
      state.flags.metGuanyu = true;
      advanceQuest(state, "quest_001_handle_raiders", "quest_001_go_peach_garden");
      saveGameState(state);
    },
    nextScene: "MapScene",
    nextSceneData: {
      spawnPoint: "villageStart",
    },
  },
  scene_006_peach_oath: {
    id: "scene_006_peach_oath",
    title: "第五场",
    subtitle: "桃园结义",
    location: "楼桑村后桃园",
    background: "peachGarden",
    actors: [
      // 初始位置在画面边缘/外：beats 里再走入站位
      { id: "liubei", spriteKey: "hero-down", x: 96, y: 182 },
      { id: "guanyu", spriteKey: "soldier", x: 16, y: 148, tint: 0x8fd0c4, scale: 1.05 },
      { id: "zhangfei", spriteKey: "zhangfei-overworld", x: 304, y: 148, scale: 1.08 },
    ],
    lines: [
      line("旁白", "桃园之中，花开如锦。刘备、关羽、张飞三人，先后到来。"),
      line("刘备", "云长、翼德，此地桃林环绕，正宜盟誓。香案已设，我们这便焚香告天。", "liubei"),
      line("关羽", "正当如此。今日之誓，天地为证。", "guanyu"),
      line("张飞", "俺张飞粗人一个，只认大哥二哥！", "zhangfei"),
      line("旁白", "三人焚香下拜，齐声盟誓。"),
      line("刘备", "刘备、关羽、张飞，虽为异姓，既结为兄弟，则同心协力，救困扶危。", "liubei"),
      line("关羽", "上报国家，下安黎庶。不求同年同月同日生，但愿同年同月同日死！", "guanyu"),
      line("张飞", "皇天后土，实鉴此心！背义忘恩，天人共戮！", "zhangfei"),
      line("旁白", "誓毕，三人以刘备为兄，关羽次之，张飞为弟。"),
      line("张飞", "大哥！俺已传话庄中，乡勇青壮皆愿相随，只等一声号令！", "zhangfei"),
    ],
    beats: [
      // 一、三人先后入园
      { kind: "walk", actorId: "liubei", x: 96, y: 120, facing: "up", speed: 60 },
      { kind: "walk", actorId: "guanyu", x: 148, y: 120, facing: "up", speed: 60 },
      { kind: "walk", actorId: "zhangfei", x: 212, y: 120, facing: "up", speed: 60 },
      { kind: "wait", ms: 300 },
      // 二、转身面向中央香案
      { kind: "face", actorId: "liubei", facing: "right" },
      { kind: "face", actorId: "guanyu", facing: "up" },
      { kind: "face", actorId: "zhangfei", facing: "left" },
      { kind: "line", index: 0 },
      { kind: "line", index: 1 },
      { kind: "line", index: 2 },
      { kind: "line", index: 3 },
      // 三、焚香
      { kind: "burn" },
      { kind: "wait", ms: 700 },
      { kind: "line", index: 4 },
      // 四、依次跪拜
      { kind: "bow", actorId: "liubei" },
      { kind: "bow", actorId: "guanyu" },
      { kind: "bow", actorId: "zhangfei" },
      // 五、盟誓
      { kind: "line", index: 5 },
      { kind: "line", index: 6 },
      { kind: "line", index: 7 },
      { kind: "line", index: 8 },
      // 六、起身
      { kind: "rise", actorId: "liubei" },
      { kind: "rise", actorId: "guanyu" },
      { kind: "rise", actorId: "zhangfei" },
      { kind: "wait", ms: 200 },
      { kind: "line", index: 9 },
    ],
    applyOnComplete: (state) => {
      state.flags.peachOathComplete = true;
      advanceQuest(state, "quest_001_go_peach_garden", "quest_001_recruit_militia");
      saveGameState(state);
    },
    nextScene: "MapScene",
    nextSceneData: {
      spawnPoint: "villageStart",
    },
  },
  scene_007_chapter1_epilogue: {
    id: "scene_007_chapter1_epilogue",
    title: "第六场",
    subtitle: "乡勇成军",
    location: "楼桑村村口",
    background: "lousangVillage",
    actors: [
      { id: "liubei", spriteKey: "hero-right", x: 108, y: 118 },
      { id: "elder", spriteKey: "elder", x: 160, y: 104 },
      { id: "messenger", spriteKey: "soldier", x: 216, y: 112, tint: 0xd6c4a4, scale: 0.95 },
    ],
    lines: [
      line("旁白", "楼桑村外一战，黄巾乡党头目授首，三兄弟威名传遍乡里。"),
      line("报信村民", "三位义士大破黄巾，救了一乡百姓！", "messenger"),
      line("长者", "玄德、云长、翼德，你们为楼桑争了口气。", "elder"),
      line("长者", "涿郡太守已发募兵文书。黄巾势大，州郡正需义军相助。", "elder"),
      line("刘备", "讨贼安民，义不容辞。待整备乡勇，便往涿郡应募！", "liubei"),
      line("旁白", "第一章《桃园结义》完。第二章《乡勇初成》即将开始……"),
    ],
    applyOnComplete: (state) => {
      state.flags.chapterOneEpilogueShown = true;
      saveGameState(state);
    },
    nextScene: "MapScene",
    nextSceneData: {
      spawnPoint: "villageStart",
    },
  },
};

export function getStorySceneDefinition(id: StorySceneId): StorySceneDefinition {
  return storyScenes[id];
}

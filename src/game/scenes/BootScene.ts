import Phaser from "phaser";
import { loadGameState, resetGameState, saveGameState } from "../state/GameState";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload(): void {
    this.load.tilemapTiledJSON("taoyuan-map", "/assets/maps/taoyuan-village.json");
    this.load.svg("village-tiles", "/assets/tiles/village-tiles.svg", {
      width: 128,
      height: 16,
    });
    const overworldFrames = [
      "hero-down-walk-1",
      "hero-down",
      "hero-down-walk-2",
      "hero-up-walk-1",
      "hero-up",
      "hero-up-walk-2",
      "hero-left-walk-1",
      "hero-left",
      "hero-left-walk-2",
      "hero-right-walk-1",
      "hero-right",
      "hero-right-walk-2",
    ] as const;
    overworldFrames.forEach((key) => {
      this.load.svg(key, `/assets/sprites/${key}.svg`, { width: 24, height: 24 });
    });
    this.load.svg("elder", "/assets/sprites/elder.svg", { width: 24, height: 24 });
    this.load.svg("soldier", "/assets/sprites/soldier.svg", { width: 28, height: 28 });
    this.load.svg("zhangfei-overworld", "/assets/sprites/zhangfei-overworld.svg", {
      width: 24,
      height: 24,
    });
    const battleFrames = ["idle", "attack", "critical", "hurt", "death"] as const;
    battleFrames.forEach((state, index) => {
      const frame = String(index + 1).padStart(2, "0");
      for (const character of [
        "liubei",
        "guanyu",
        "zhangfei",
        "zhugeliang",
        "zhaoyun",
        "zuoci",
        "lubu",
        "zhangjiao",
        "zhangbao",
        "zhangliang",
      ]) {
        this.load.image(
          `${character}-${state}`,
          `/assets/sprites/battle/${character}/${
            character === "guanyu" && state === "idle" ? "02" : frame
          }.png`,
        );
      }
    });
  }

  create(): void {
    const params = new URLSearchParams(window.location.search);
    const previewScene = params.get("scene");
    const storyPreview = params.get("story");

    if (params.get("reset") === "1") {
      resetGameState();
    }

    if (storyPreview === "scene1") {
      resetGameState();
      this.scene.start("StoryScene", { storyId: "scene_001_lousang_rumor" });
      return;
    }

    if (storyPreview === "scene2") {
      const state = resetGameState();
      state.flags.introSeen = true;
      state.flags.sceneOneComplete = true;
      state.quests.activeQuestIds = ["quest_001_scene_one_complete"];
      state.quests.completedQuestIds = ["quest_001_find_elder"];
      saveGameState(state);
      this.scene.start("StoryScene", { storyId: "scene_002_elder_alarm" });
      return;
    }

    if (storyPreview === "scene3") {
      const state = resetGameState();
      state.flags.introSeen = true;
      state.flags.sceneOneComplete = true;
      state.flags.sceneTwoComplete = true;
      state.flags.metElder = true;
      state.quests.activeQuestIds = ["quest_001_go_zhangfei_street"];
      state.quests.completedQuestIds = [
        "quest_001_find_elder",
        "quest_001_scene_one_complete",
      ];
      saveGameState(state);
      this.scene.start("StoryScene", { storyId: "scene_003_zhangfei_street" });
      return;
    }

    if (storyPreview === "scene4") {
      const state = resetGameState();
      state.flags.introSeen = true;
      state.flags.sceneOneComplete = true;
      state.flags.sceneTwoComplete = true;
      state.flags.sceneThreeComplete = true;
      state.flags.metElder = true;
      state.flags.gateBattleAvailable = true;
      state.flags.firstBattleWon = true;
      state.flags.metGuanyu = true;
      state.flags.peachOathComplete = true;
      state.flags.defeatedScoutCaptain = true;
      state.flags.chapterOneCleared = true;
      state.flags.chapterOneEpilogueShown = true;
      state.flags.reportedBackToElder = true;
      state.flags.battleWins = 2;
      state.quests.activeQuestIds = [];
      state.quests.completedQuestIds = [
        "quest_001_find_elder",
        "quest_001_scene_one_complete",
        "quest_001_go_zhangfei_street",
        "quest_001_scene_three_complete",
        "quest_001_handle_raiders",
        "quest_001_go_peach_garden",
        "quest_001_recruit_militia",
        "quest_001_defeat_scout_captain",
      ];
      saveGameState(state);
      this.scene.start("StoryScene", { storyId: "scene_004_chapter2_open" });
      return;
    }

    if (storyPreview === "scene5") {
      const state = resetGameState();
      state.flags.introSeen = true;
      state.flags.sceneOneComplete = true;
      state.flags.sceneTwoComplete = true;
      state.flags.sceneThreeComplete = true;
      state.flags.metElder = true;
      state.flags.gateBattleAvailable = true;
      state.flags.firstBattleWon = true;
      state.flags.battleWins = 1;
      state.quests.activeQuestIds = ["quest_001_handle_raiders"];
      state.quests.completedQuestIds = [
        "quest_001_find_elder",
        "quest_001_scene_one_complete",
        "quest_001_go_zhangfei_street",
        "quest_001_scene_three_complete",
      ];
      saveGameState(state);
      this.scene.start("StoryScene", { storyId: "scene_005_guanyu_arrival" });
      return;
    }

    if (storyPreview === "scene6") {
      const state = resetGameState();
      state.flags.introSeen = true;
      state.flags.sceneOneComplete = true;
      state.flags.sceneTwoComplete = true;
      state.flags.sceneThreeComplete = true;
      state.flags.metElder = true;
      state.flags.gateBattleAvailable = true;
      state.flags.firstBattleWon = true;
      state.flags.metGuanyu = true;
      state.flags.battleWins = 1;
      state.quests.activeQuestIds = ["quest_001_go_peach_garden"];
      state.quests.completedQuestIds = [
        "quest_001_find_elder",
        "quest_001_scene_one_complete",
        "quest_001_go_zhangfei_street",
        "quest_001_scene_three_complete",
        "quest_001_handle_raiders",
      ];
      saveGameState(state);
      this.scene.start("StoryScene", { storyId: "scene_006_peach_oath" });
      return;
    }

    if (storyPreview === "scene7") {
      const state = resetGameState();
      state.flags.introSeen = true;
      state.flags.sceneOneComplete = true;
      state.flags.sceneTwoComplete = true;
      state.flags.sceneThreeComplete = true;
      state.flags.metElder = true;
      state.flags.gateBattleAvailable = true;
      state.flags.firstBattleWon = true;
      state.flags.metGuanyu = true;
      state.flags.peachOathComplete = true;
      state.flags.defeatedScoutCaptain = true;
      state.flags.chapterOneCleared = true;
      state.flags.battleWins = 2;
      state.quests.activeQuestIds = [];
      state.quests.completedQuestIds = [
        "quest_001_find_elder",
        "quest_001_scene_one_complete",
        "quest_001_go_zhangfei_street",
        "quest_001_scene_three_complete",
        "quest_001_handle_raiders",
        "quest_001_go_peach_garden",
        "quest_001_recruit_militia",
        "quest_001_defeat_scout_captain",
      ];
      saveGameState(state);
      this.scene.start("StoryScene", { storyId: "scene_007_chapter1_epilogue" });
      return;
    }

    if (previewScene === "battle") {
      this.scene.start("BattleScene");
    } else if (previewScene === "models") {
      this.scene.start("ModelPreviewScene");
    } else {
      const state = loadGameState();
      if (!state.flags.introSeen) {
        this.scene.start("StoryScene", { storyId: "scene_001_lousang_rumor" });
      } else {
        this.scene.start("MapScene");
      }
    }
  }
}

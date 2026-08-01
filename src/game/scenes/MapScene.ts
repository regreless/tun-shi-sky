import Phaser from "phaser";
import { dialogues } from "../data/dialogues";
import { getElderEvent } from "../data/events";
import type { DialogueLine } from "../data/dialogueTypes";
import { getObjectiveText } from "../data/quests";
import {
  advanceQuest,
  completeQuest,
  hasActiveQuest,
  loadGameState,
  resetGameState,
  saveGameState,
  type GameState,
} from "../state/GameState";
import { DialogueBox } from "../ui/DialogueBox";
import { EquipmentPanel } from "../ui/EquipmentPanel";
import { GeneralPanel } from "../ui/GeneralPanel";
import { createHtmlUiElement } from "../ui/HtmlUi";
import { InteractionMenu } from "../ui/InteractionMenu";
import { QuestLogPanel } from "../ui/QuestLogPanel";
import { ShopPanel } from "../ui/ShopPanel";

type SpawnData = {
  fromBattle?: boolean;
  spawnPoint?: "villageStart" | "elderDoor" | "zhangfeiStreet";
};

type PlayerDirection = "down" | "up" | "left" | "right";
type NpcId = "elder" | "villager_north" | "villager_mother" | "villager_youth";

type VillageNpc = {
  id: NpcId;
  label: string;
  sprite: Phaser.Physics.Arcade.Sprite;
  dialogue: readonly DialogueLine[];
};

export class MapScene extends Phaser.Scene {
  private state!: GameState;
  private player!: Phaser.Physics.Arcade.Sprite;
  private elder!: Phaser.Physics.Arcade.Sprite;
  private npcs: VillageNpc[] = [];
  private dialogue!: DialogueBox;
  private equipmentPanel!: EquipmentPanel;
  private generalPanel!: GeneralPanel;
  private shopPanel!: ShopPanel;
  private interactionMenu!: InteractionMenu;
  private questLogPanel!: QuestLogPanel;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<"up" | "down" | "left" | "right", Phaser.Input.Keyboard.Key>;
  private exitZone!: Phaser.GameObjects.Zone;
  private zhangfeiStreetZone!: Phaser.GameObjects.Zone;
  private blockedLayer?: Phaser.Tilemaps.TilemapLayer;
  private objectiveElement?: HTMLDivElement;
  private interactionLockedUntil = 0;
  private menuInputLockedUntil = 0;
  private exitZoneTriggeredWhileInside = false;
  private zhangfeiStreetTriggeredWhileInside = false;
  private playerDirection: PlayerDirection = "down";

  constructor() {
    super("MapScene");
  }

  create(data: SpawnData = {}): void {
    this.state = loadGameState();
    this.createMap();
    this.createActors(data);
    this.createPlayerAnimations();
    this.createQuestHud();
    this.createResetButton();
    this.dialogue = new DialogueBox(this);
    this.equipmentPanel = new EquipmentPanel(this, this.state, () => {
      saveGameState(this.state);
    });
    this.generalPanel = new GeneralPanel(this, this.state);
    this.shopPanel = new ShopPanel(this, this.state, () => {
      saveGameState(this.state);
    });
    this.interactionMenu = new InteractionMenu(this);
    this.questLogPanel = new QuestLogPanel(this, this.state);
    this.createInput();
    this.triggerPostBattleScenes();
  }

  /**
   * 战后自动过场：
   * - 村口战胜利 → 自动进入 scene_005（关羽登场）
   * - 首领战胜利 → 自动进入 scene_007（章节收束）
   */
  private triggerPostBattleScenes(): void {
    if (this.state.flags.firstBattleWon && !this.state.flags.metGuanyu) {
      this.scene.start("StoryScene", { storyId: "scene_005_guanyu_arrival" });
      return;
    }

    if (this.state.flags.defeatedScoutCaptain && !this.state.flags.chapterOneEpilogueShown) {
      this.scene.start("StoryScene", { storyId: "scene_007_chapter1_epilogue" });
    }
  }

  update(): void {
    this.updateExitZoneTriggerState();

    if (
      this.dialogue.active ||
      this.equipmentPanel.active ||
      this.generalPanel.active ||
      this.shopPanel.active ||
      this.interactionMenu.active ||
      this.questLogPanel.active
    ) {
      this.stopPlayerMovement();
      return;
    }

    this.updatePlayerMovement();
  }

  private updateExitZoneTriggerState(): void {
    if (!this.isPlayerInsideExitZone()) {
      this.exitZoneTriggeredWhileInside = false;
    }

    if (!this.isPlayerInsideZone(this.zhangfeiStreetZone)) {
      this.zhangfeiStreetTriggeredWhileInside = false;
    }
  }

  private createMap(): void {
    const map = this.make.tilemap({ key: "taoyuan-map" });
    const tileset = map.addTilesetImage("village-tiles", "village-tiles");

    if (!tileset) {
      throw new Error("Village tileset failed to load.");
    }

    map.createLayer("Ground", tileset, 0, 0);
    this.blockedLayer = map.createLayer("Blocked", tileset, 0, 0) ?? undefined;
    this.blockedLayer?.setCollision([5, 6, 7, 8]);

    if (this.blockedLayer) {
      this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    }

    this.exitZone = this.add.zone(288, 88, 24, 52);
    this.physics.add.existing(this.exitZone);
    const body = this.exitZone.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);

    this.zhangfeiStreetZone = this.add.zone(238, 48, 56, 34);
    this.physics.add.existing(this.zhangfeiStreetZone);
    const zhangfeiStreetBody = this.zhangfeiStreetZone.body as Phaser.Physics.Arcade.Body;
    zhangfeiStreetBody.setAllowGravity(false);
    zhangfeiStreetBody.setImmovable(true);

    createHtmlUiElement(this, {
      className: "game-nameplate",
      text: "张飞庄",
      x: 228,
      y: 24,
      width: 42,
      height: 16,
      fontSize: 11,
    });
  }

  private createActors(data: SpawnData): void {
    const spawn = data.spawnPoint === "elderDoor"
      ? { x: 160, y: 112 }
      : data.spawnPoint === "zhangfeiStreet"
        ? { x: 214, y: 72 }
        : data.fromBattle
        ? { x: 132, y: 120 }
        : { x: 112, y: 120 };

    this.player = this.physics.add.sprite(spawn.x, spawn.y, "hero-down");
    this.player.setCollideWorldBounds(true);
    this.player.body?.setSize(12, 7).setOffset(6, 16);

    if (this.blockedLayer) {
      this.physics.add.collider(this.player, this.blockedLayer);
    }

    this.elder = this.physics.add.sprite(160, 104, "elder").setImmovable(true);
    this.elder.body?.setSize(12, 12).setOffset(6, 12);
    this.physics.add.collider(this.player, this.elder);
    this.registerNpc("elder", this.elder, dialogues.elderSceneOneRepeat, {
      label: "长者",
      labelX: 144,
      labelY: 80,
    });

    const northVillager = this.physics.add.sprite(92, 80, "soldier").setImmovable(true);
    northVillager.setTint(0xe8d5a8);
    northVillager.body?.setSize(14, 14).setOffset(7, 12);
    // 村民不设碰撞体：避免堵住通往张飞庄等区域的窄路
    this.registerNpc("villager_north", northVillager, dialogues.villagerRumorNorth, {
      label: "乡民",
      labelX: 76,
      labelY: 56,
    });

    const motherVillager = this.physics.add.sprite(222, 122, "soldier").setImmovable(true);
    motherVillager.setTint(0xd5c1e7);
    motherVillager.body?.setSize(14, 14).setOffset(7, 12);
    this.registerNpc("villager_mother", motherVillager, dialogues.villagerFamilyWorry, {
      label: "村妇",
      labelX: 206,
      labelY: 98,
    });

    const youthVillager = this.physics.add.sprite(208, 72, "soldier").setImmovable(true);
    youthVillager.setTint(0xb9ddb4);
    youthVillager.body?.setSize(14, 14).setOffset(7, 12);
    this.registerNpc("villager_youth", youthVillager, dialogues.villagerYoungMan, {
      label: "乡勇",
      labelX: 192,
      labelY: 48,
    });

    this.physics.add.overlap(this.player, this.exitZone, () => this.tryStartFirstBattle());
    this.physics.add.overlap(this.player, this.zhangfeiStreetZone, () => this.tryStartSceneThree());
  }

  private registerNpc(
    id: NpcId,
    sprite: Phaser.Physics.Arcade.Sprite,
    npcDialogue: readonly DialogueLine[],
    labelConfig: {
      label: string;
      labelX: number;
      labelY: number;
    },
  ): void {
    this.npcs.push({
      id,
      label: labelConfig.label,
      sprite,
      dialogue: npcDialogue,
    });

    createHtmlUiElement(this, {
      className: "game-nameplate",
      text: labelConfig.label,
      x: labelConfig.labelX,
      y: labelConfig.labelY,
      width: 32,
      height: 16,
      fontSize: 11,
    });
  }

  private createInput(): void {
    if (!this.input.keyboard) {
      throw new Error("Keyboard input is unavailable.");
    }

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = {
      up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    this.input.keyboard.on("keydown-Z", () => {
      if (this.time.now < this.menuInputLockedUntil) {
        return;
      }

      this.menuInputLockedUntil = this.time.now + 150;

      if (this.equipmentPanel.active) {
        return;
      }

      if (this.generalPanel.active) {
        return;
      }

      if (this.shopPanel.active) {
        return;
      }

      if (this.dialogue.active) {
        return;
      }

      if (this.interactionMenu.active) {
        this.interactionMenu.hide();
        return;
      }

      this.interactionMenu.show();
    });

    this.input.keyboard.on("keydown-SPACE", () => {
      if (this.time.now < this.menuInputLockedUntil) {
        return;
      }

      this.menuInputLockedUntil = this.time.now + 120;

      if (this.dialogue.active) {
        this.dialogue.advance();
        this.lockInteractionIfDialogueClosed();
        return;
      }

      if (this.equipmentPanel.active) {
        this.equipmentPanel.confirm();
        return;
      }

      if (this.shopPanel.active) {
        this.shopPanel.buySelected();
        return;
      }

      if (!this.interactionMenu.active && this.getInteractableNpc()) {
        this.tryInteract();
        return;
      }

      if (this.interactionMenu.active) {
        const action = this.interactionMenu.confirm();

        if (action === "talk") {
          this.tryInteract();
        } else if (action === "general") {
          this.interactionMenu.hide();
          this.generalPanel.show();
          this.menuInputLockedUntil = this.time.now;
        } else if (action === "equipment") {
          this.interactionMenu.hide();
          this.equipmentPanel.show();
          this.menuInputLockedUntil = this.time.now;
        } else if (action === "shop") {
          this.interactionMenu.hide();
          this.shopPanel.show();
          this.menuInputLockedUntil = this.time.now;
        }
      }
    });

    const selectPrevious = (): void => {
      if (this.equipmentPanel.active) {
        this.equipmentPanel.moveVertical(-1);
      } else if (this.shopPanel.active) {
        this.shopPanel.moveSelection(-1);
      } else {
        this.interactionMenu.moveSelection(-1);
      }
    };
    const selectNext = (): void => {
      if (this.equipmentPanel.active) {
        this.equipmentPanel.moveVertical(1);
      } else if (this.shopPanel.active) {
        this.shopPanel.moveSelection(1);
      } else {
        this.interactionMenu.moveSelection(1);
      }
    };
    this.input.keyboard.on("keydown-UP", selectPrevious);
    this.input.keyboard.on("keydown-W", selectPrevious);
    this.input.keyboard.on("keydown-DOWN", selectNext);
    this.input.keyboard.on("keydown-S", selectNext);
    this.input.keyboard.on("keydown-ESC", () => {
      this.interactionMenu.hide();
      this.equipmentPanel.hide();
      this.generalPanel.hide();
      this.shopPanel.hide();
      this.questLogPanel.hide();
    });
    this.input.keyboard.on("keydown-J", () => {
      if (this.dialogue.active) {
        return;
      }
      this.questLogPanel.toggle();
    });
  }

  private createQuestHud(): void {
    this.objectiveElement = createHtmlUiElement(this, {
      className: "game-objective",
      text: getObjectiveText(this.state),
      x: 8,
      y: 8,
      width: 250,
      height: 20,
      fontSize: 10,
    }) as HTMLDivElement;
  }

  private updateQuestHud(): void {
    if (this.objectiveElement) {
      this.objectiveElement.textContent = getObjectiveText(this.state);
    }
  }

  private createResetButton(): void {
    const button = createHtmlUiElement(this, {
      className: "game-reset",
      text: "重置",
      tag: "button",
      x: 270,
      y: 8,
      width: 42,
      height: 18,
      fontSize: 11,
    });

    button.addEventListener("click", () => {
      resetGameState();
      // 走 BootScene 重新路由：introSeen=false 会自动重播开场过场 scene_001，
      // 直接 scene.restart() 会绕过开场，导致 quest_001_find_elder 无法推进。
      this.scene.start("BootScene");
    });
  }

  private updatePlayerMovement(): void {
    const speed = 54;
    const left = this.cursors.left.isDown || this.keys.left.isDown;
    const right = this.cursors.right.isDown || this.keys.right.isDown;
    const up = this.cursors.up.isDown || this.keys.up.isDown;
    const down = this.cursors.down.isDown || this.keys.down.isDown;
    const horizontalDirection = left === right ? undefined : left ? "left" : "right";
    const verticalDirection = up === down ? undefined : up ? "up" : "down";

    this.player.setVelocity(0);

    if (horizontalDirection && verticalDirection) {
      const horizontalPressedAt = Math.max(
        this.cursors[horizontalDirection].timeDown,
        this.keys[horizontalDirection].timeDown,
      );
      const verticalPressedAt = Math.max(
        this.cursors[verticalDirection].timeDown,
        this.keys[verticalDirection].timeDown,
      );

      if (verticalPressedAt > horizontalPressedAt) {
        this.movePlayer(verticalDirection, speed);
      } else {
        this.movePlayer(horizontalDirection, speed);
      }
    } else if (horizontalDirection) {
      this.movePlayer(horizontalDirection, speed);
    } else if (verticalDirection) {
      this.movePlayer(verticalDirection, speed);
    } else {
      this.stopPlayerMovement();
    }
  }

  private createPlayerAnimations(): void {
    const directions: PlayerDirection[] = ["down", "up", "left", "right"];

    for (const direction of directions) {
      const key = `hero-walk-${direction}`;

      if (this.anims.exists(key)) {
        continue;
      }

      this.anims.create({
        key,
        frames: [
          { key: `hero-${direction}-walk-1` },
          { key: `hero-${direction}` },
          { key: `hero-${direction}-walk-2` },
          { key: `hero-${direction}` },
        ],
        frameRate: 8,
        repeat: -1,
      });
    }
  }

  private movePlayer(direction: PlayerDirection, speed: number): void {
    this.playerDirection = direction;

    if (direction === "left" || direction === "right") {
      this.player.setVelocityX(direction === "left" ? -speed : speed);
    } else {
      this.player.setVelocityY(direction === "up" ? -speed : speed);
    }

    this.player.anims.play(`hero-walk-${direction}`, true);
  }

  private stopPlayerMovement(): void {
    this.player.setVelocity(0);
    this.player.anims.stop();
    this.player.setTexture(`hero-${this.playerDirection}`);
  }

  private tryInteract(): void {
    if (this.time.now < this.interactionLockedUntil) {
      return;
    }

    const npc = this.getInteractableNpc();

    if (!npc) {
      this.dialogue.show([{ speaker: "提示", text: "请靠近要交谈的人。" }]);
      return;
    }

    if (npc.id === "elder") {
      this.handleElderInteraction();
      return;
    }

    if (this.state.flags.chapterTwoStarted && !this.state.flags.chapterTwoCleared) {
      this.handleChapterTwoNpc(npc);
      return;
    }

    this.dialogue.show(npc.dialogue);
  }

  /** 第二章 NPC 分支：乡勇（招募）、乡民（铸兵）、村妇（送行） */
  private handleChapterTwoNpc(npc: VillageNpc): void {
    if (npc.id === "villager_youth") {
      if (hasActiveQuest(this.state, "quest_002_recruit_militia")) {
        advanceQuest(this.state, "quest_002_recruit_militia", "quest_002_forge_arms");
        saveGameState(this.state);
        this.updateQuestHud();
        this.dialogue.show(dialogues.recruitMilitia);
      } else {
        this.dialogue.show(dialogues.recruitMilitiaRepeat);
      }
      return;
    }

    if (npc.id === "villager_north") {
      if (hasActiveQuest(this.state, "quest_002_forge_arms")) {
        advanceQuest(this.state, "quest_002_forge_arms", "quest_002_ready_march");
        saveGameState(this.state);
        this.updateQuestHud();
        this.dialogue.show(dialogues.forgeArms);
      } else {
        this.dialogue.show(dialogues.forgeArmsRepeat);
      }
      return;
    }

    if (npc.id === "villager_mother") {
      this.dialogue.show(dialogues.villagerFarewell);
      return;
    }

    this.dialogue.show(npc.dialogue);
  }

  /** 第一章后半 长者分支：桃园/募兵/迎敌 提示 */
  private handleChapterOneElder(): void {
    if (hasActiveQuest(this.state, "quest_001_go_peach_garden")) {
      this.dialogue.show(dialogues.elderPeachHint);
      return;
    }

    if (hasActiveQuest(this.state, "quest_001_recruit_militia")) {
      this.dialogue.show(dialogues.elderRecruitHint);
      return;
    }

    if (hasActiveQuest(this.state, "quest_001_defeat_scout_captain")) {
      this.dialogue.show(dialogues.elderScoutHint);
      return;
    }

    this.dialogue.show(dialogues.elderAfterReport);
  }

  /** 第二章 长者分支：双商资助 → 章节收束 */
  private handleChapterTwoElder(): void {
    if (this.state.flags.chapterTwoCleared) {
      this.dialogue.show(dialogues.readyMarch);
      return;
    }

    if (hasActiveQuest(this.state, "quest_002_merchant_funding")) {
      advanceQuest(this.state, "quest_002_merchant_funding", "quest_002_recruit_militia");
      saveGameState(this.state);
      this.updateQuestHud();
      this.dialogue.show(dialogues.merchantFunding);
      return;
    }

    if (hasActiveQuest(this.state, "quest_002_ready_march")) {
      completeQuest(this.state, "quest_002_ready_march");
      this.state.flags.chapterTwoCleared = true;
      saveGameState(this.state);
      this.updateQuestHud();
      this.dialogue.show(dialogues.readyMarch);
      return;
    }

    this.dialogue.show(dialogues.chapterTwoIntro);
  }

  private handleElderInteraction(): void {
    if (!this.state.flags.sceneOneComplete) {
      this.dialogue.show([{ speaker: "长者", text: "你若准备好了，便进屋来听我细说。" }]);
      return;
    }

    if (
      (this.state.flags.chapterOneCleared || this.state.flags.reportedBackToElder) &&
      !this.state.flags.chapterTwoStarted
    ) {
      this.scene.start("StoryScene", { storyId: "scene_004_chapter2_open" });
      return;
    }

    if (this.state.flags.chapterTwoStarted) {
      this.handleChapterTwoElder();
      return;
    }

    if (!this.state.flags.metElder) {
      this.scene.start("StoryScene", { storyId: "scene_002_elder_alarm" });
      return;
    }

    if (this.state.flags.sceneThreeComplete && !this.state.flags.gateBattleAvailable) {
      this.state.flags.gateBattleAvailable = true;
      advanceQuest(this.state, "quest_001_scene_three_complete", "quest_001_handle_raiders");
      saveGameState(this.state);
      this.updateQuestHud();
      this.dialogue.show(dialogues.elderSceneThreeRepeat);
      return;
    }

    if (!this.state.flags.sceneTwoComplete || !this.state.flags.gateBattleAvailable) {
      this.dialogue.show(dialogues.elderSceneTwoRepeat);
      return;
    }

    if (this.state.flags.metGuanyu) {
      this.handleChapterOneElder();
      return;
    }

    const event = getElderEvent(this.state);
    event.applyToState?.(this.state);
    saveGameState(this.state);
    this.updateQuestHud();
    this.dialogue.show(event.dialogue);
  }

  private getInteractableNpc(): VillageNpc | undefined {
    return this.npcs.find((npc) => this.isPlayerTouchingSprite(npc.sprite));
  }

  private isPlayerTouchingSprite(target: Phaser.Physics.Arcade.Sprite): boolean {
    const playerBounds = this.player.getBounds();
    const targetBounds = target.getBounds();

    // 判定区 = NPC 显示包围盒向外膨胀 6px（允许玩家紧邻/微重叠即可交谈，
    // 避免旧版 1px 贴边判定导致“很难找到位置触发”）。
    const expanded = new Phaser.Geom.Rectangle(
      targetBounds.x - 6,
      targetBounds.y - 6,
      targetBounds.width + 12,
      targetBounds.height + 12,
    );

    return Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, expanded);
  }

  private lockInteractionIfDialogueClosed(): void {
    if (!this.dialogue.active) {
      this.interactionLockedUntil = this.time.now + 180;
    }
  }

  private isPlayerInsideExitZone(): boolean {
    return this.isPlayerInsideZone(this.exitZone);
  }

  private isPlayerInsideZone(zone: Phaser.GameObjects.Zone): boolean {
    const playerBounds = this.player.getBounds();
    const zoneBounds = zone.getBounds();
    return Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, zoneBounds);
  }

  private tryStartSceneThree(): void {
    if (
      this.dialogue.active ||
      this.equipmentPanel.active ||
      this.generalPanel.active ||
      this.shopPanel.active ||
      this.interactionMenu.active
    ) {
      return;
    }

    if (this.time.now < this.interactionLockedUntil || this.zhangfeiStreetTriggeredWhileInside) {
      return;
    }

    if (this.state.flags.chapterTwoStarted && !this.state.flags.chapterTwoCleared) {
      this.zhangfeiStreetTriggeredWhileInside = true;
      this.interactionLockedUntil = this.time.now + 600;

      if (hasActiveQuest(this.state, "quest_002_zhangfei_estate")) {
        advanceQuest(this.state, "quest_002_zhangfei_estate", "quest_002_merchant_funding");
        saveGameState(this.state);
        this.updateQuestHud();
        this.dialogue.show(dialogues.zhangfeiRecruitOpen);
      } else {
        this.dialogue.show(dialogues.zhangfeiRecruitRepeat);
      }
      return;
    }

    // 第一章：结义后到张飞庄招募乡勇
    if (hasActiveQuest(this.state, "quest_001_recruit_militia")) {
      this.zhangfeiStreetTriggeredWhileInside = true;
      this.interactionLockedUntil = this.time.now + 600;
      advanceQuest(this.state, "quest_001_recruit_militia", "quest_001_defeat_scout_captain");
      saveGameState(this.state);
      this.updateQuestHud();
      this.dialogue.show(dialogues.zhangfeiRecruitChapterOne);
      return;
    }

    if (!this.state.flags.sceneTwoComplete) {
      return;
    }

    this.zhangfeiStreetTriggeredWhileInside = true;
    this.interactionLockedUntil = this.time.now + 600;

    if (this.state.flags.sceneThreeComplete) {
      this.dialogue.show([
        { speaker: "提示", text: "张飞庄前街已看过，回长者处听下一步安排吧。" },
      ]);
      return;
    }

    if (!hasActiveQuest(this.state, "quest_001_go_zhangfei_street")) {
      return;
    }

    this.scene.start("StoryScene", { storyId: "scene_003_zhangfei_street" });
  }

  private tryStartFirstBattle(): void {
    if (
      this.dialogue.active ||
      this.equipmentPanel.active ||
      this.generalPanel.active ||
      this.shopPanel.active ||
      this.interactionMenu.active
    ) {
      return;
    }

    if (this.time.now < this.interactionLockedUntil) {
      return;
    }

    if (this.exitZoneTriggeredWhileInside) {
      return;
    }

    if (this.state.flags.chapterTwoStarted && !this.state.flags.chapterTwoCleared) {
      this.exitZoneTriggeredWhileInside = true;

      if (hasActiveQuest(this.state, "quest_002_forge_arms") && !this.state.flags.sparringDone) {
        this.scene.start("BattleScene", { battleId: "battle_002_sparring" });
      } else {
        this.interactionLockedUntil = this.time.now + 600;
        this.dialogue.show(dialogues.chapterTwoExitHint);
      }
      return;
    }

    if (!this.state.flags.sceneOneComplete) {
      this.exitZoneTriggeredWhileInside = true;
      this.interactionLockedUntil = this.time.now + 600;
      this.dialogue.show(dialogues.exitLocked);
      return;
    }

    if (!this.state.flags.sceneTwoComplete || !this.state.flags.gateBattleAvailable) {
      this.exitZoneTriggeredWhileInside = true;
      this.interactionLockedUntil = this.time.now + 600;
      this.dialogue.show([
        {
          speaker: "提示",
          text: this.state.flags.sceneThreeComplete
            ? "村外黄巾势大，先回村听长者安排。"
            : "村外已有黄巾哨兵，此时出村太危险。张飞庄就在村子右上方，先去那里议事。",
        },
      ]);
      return;
    }

    // 第一章：前往桃园结义（村口作为桃园入口）
    if (hasActiveQuest(this.state, "quest_001_go_peach_garden")) {
      this.exitZoneTriggeredWhileInside = true;
      this.scene.start("StoryScene", { storyId: "scene_006_peach_oath" });
      return;
    }

    // 第一章：村外首领战
    if (hasActiveQuest(this.state, "quest_001_defeat_scout_captain")) {
      this.exitZoneTriggeredWhileInside = true;
      this.scene.start("BattleScene", { battleId: "battle_001_scout_captain" });
      return;
    }

    const canStartBattle =
      this.state.flags.gateBattleAvailable &&
      !this.state.flags.firstBattleWon &&
      hasActiveQuest(this.state, "quest_001_handle_raiders");

    if (!canStartBattle) {
      return;
    }

    this.exitZoneTriggeredWhileInside = true;
    this.scene.start("BattleScene", { battleId: "battle_001_gate_raiders" });
  }
}

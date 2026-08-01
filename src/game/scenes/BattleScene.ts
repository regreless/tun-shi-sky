import Phaser from "phaser";
import { getBattleConfig, type BattleCharacterId, type BattleConfig } from "../data/battles";
import {
  grantBattleRewards,
  getHeroStats,
  loadGameState,
  resetGameState,
  saveGameState,
  type GameState,
} from "../state/GameState";
import { EnemyGeneralPanel } from "../ui/EnemyGeneralPanel";
import { createHtmlUiElement } from "../ui/HtmlUi";

type BattleAction = "fight" | "allout" | "magic" | "item" | "guard" | "retreat";
type SpellAction = "fire" | "heal" | "guard";
type MenuMode = "root" | "spells" | "targets";
type TargetedAction = "fight" | "fire";
type BattlePose = "idle" | "attack" | "critical" | "hurt" | "death";

const battleModelHeight = 27;
const battleDeathModelHeight = 17;
const battleFrameHeights: Record<BattleCharacterId, Record<BattlePose, number>> = {
  liubei: { idle: 77, attack: 74, critical: 77, hurt: 77, death: 33 },
  guanyu: { idle: 78, attack: 78, critical: 88, hurt: 77, death: 87 },
  zhangfei: { idle: 60, attack: 63, critical: 73, hurt: 74, death: 50 },
  zhugeliang: { idle: 63, attack: 80, critical: 88, hurt: 88, death: 45 },
  zhaoyun: { idle: 53, attack: 62, critical: 54, hurt: 59, death: 69 },
  zuoci: { idle: 63, attack: 72, critical: 88, hurt: 79, death: 29 },
  lubu: { idle: 62, attack: 76, critical: 85, hurt: 77, death: 37 },
  zhangjiao: { idle: 82, attack: 75, critical: 96, hurt: 84, death: 33 },
  zhangbao: { idle: 62, attack: 65, critical: 88, hurt: 80, death: 48 },
  zhangliang: { idle: 87, attack: 68, critical: 88, hurt: 81, death: 50 },
};

const battleFrameCenterY: Record<BattleCharacterId, Record<BattlePose, number>> = {
  liubei: { idle: 57, attack: 58.5, critical: 57, hurt: 57, death: 79 },
  guanyu: { idle: 52.5, attack: 52.5, critical: 47.5, hurt: 53, death: 48 },
  zhangfei: { idle: 33.5, attack: 60, critical: 55, hurt: 54.5, death: 66.5 },
  zhugeliang: { idle: 35.5, attack: 52, critical: 48, hurt: 48, death: 69.5 },
  zhaoyun: { idle: 30.5, attack: 61, critical: 65, hurt: 62.5, death: 57.5 },
  zuoci: { idle: 35.5, attack: 56, critical: 48, hurt: 52.5, death: 77.5 },
  lubu: { idle: 35, attack: 54, critical: 49.5, hurt: 53.5, death: 73.5 },
  zhangjiao: { idle: 54.5, attack: 58, critical: 47.5, hurt: 53.5, death: 79 },
  zhangbao: { idle: 34.5, attack: 59, critical: 47.5, hurt: 51.5, death: 67.5 },
  zhangliang: { idle: 48, attack: 57.5, critical: 47.5, hurt: 51, death: 66.5 },
};

const getBattleFrameScale = (id: BattleCharacterId, pose: BattlePose): number => {
  const targetHeight = pose === "death" ? battleDeathModelHeight : battleModelHeight;
  return targetHeight / battleFrameHeights[id][pose];
};

const battleModelWidthScale: Record<BattleCharacterId, number> = {
  liubei: 1,
  guanyu: 1,
  zhangfei: 1,
  zhugeliang: 1,
  zhaoyun: 1,
  zuoci: 1,
  lubu: 1,
  zhangjiao: 1,
  zhangbao: 1,
  zhangliang: 1,
};

const battleActions: Array<{ label: string; value: BattleAction }> = [
  { label: "攻击", value: "fight" },
  { label: "总攻", value: "allout" },
  { label: "谋略", value: "magic" },
  { label: "物品", value: "item" },
  { label: "防御", value: "guard" },
  { label: "撤退", value: "retreat" },
];

const spellActions: Array<{ label: string; value: SpellAction; cost: number }> = [
  { label: "火计", value: "fire", cost: 30 },
  { label: "治愈", value: "heal", cost: 25 },
  { label: "铁壁", value: "guard", cost: 20 },
];

type BattleSceneData = {
  battleId?: string;
};

type BattleUnit = {
  id: BattleCharacterId;
  name: string;
  hp: number;
  maxHp: number;
  bp: number;
  maxBp: number;
  attack: number;
  defense: number;
  sprite: Phaser.GameObjects.Sprite;
  idleTexture: string;
  attackTexture: string;
  criticalTexture: string;
  hurtTexture: string;
  deathTexture: string;
  frameScales: Record<BattlePose, number>;
  frameOriginY: Record<BattlePose, number>;
  homeX: number;
  homeY: number;
  baseScale: number;
  widthScale: number;
  side: "ally" | "enemy";
  title: string;
  rewardExperience: number;
  rewardGold: number;
};

export class BattleScene extends Phaser.Scene {
  private state!: GameState;
  private battleId = "battle_001_gate_raiders";
  private battleConfig: BattleConfig = getBattleConfig(this.battleId);
  private liuBei!: BattleUnit;
  private allies: BattleUnit[] = [];
  private enemies: BattleUnit[] = [];
  private zhangJiao!: BattleUnit;
  private logText!: HTMLDivElement;
  private unitStats = new Map<BattleUnit, HTMLDivElement>();
  private targetCursor!: Phaser.GameObjects.Text;
  private targetBrackets!: Phaser.GameObjects.Graphics;
  private activeAllyMarker!: Phaser.GameObjects.Text;
  private enemyGeneralPanel!: EnemyGeneralPanel;
  private menuText: HTMLDivElement[] = [];
  private selectedIndex = 0;
  private selectedEnemyIndex = 0;
  private pendingTargetedAction: TargetedAction | null = null;
  private targetReturnMode: Exclude<MenuMode, "targets"> = "root";
  private menuMode: MenuMode = "root";
  private busy = true;
  private activeAllyIndex = 0;
  private playerPhase = false;
  private guardedAllies = new Set<BattleUnit>();
  private round = 1;
  private rewardExperience = 255;
  private rewardGold = 195;
  constructor() {
    super("BattleScene");
  }

  create(data: BattleSceneData = {}): void {
    this.state = loadGameState();
    this.battleId = data.battleId ?? "battle_001_gate_raiders";
    this.battleConfig = getBattleConfig(this.battleId);
    this.createBackdrop();
    this.createCombatants();
    this.createUnitUi();
    this.createTargetCursor();
    this.createCommandPanel();
    this.enemyGeneralPanel = new EnemyGeneralPanel(this, () => ({
      name: this.zhangJiao.name,
      hp: this.zhangJiao.hp,
      maxHp: this.zhangJiao.maxHp,
      bp: this.zhangJiao.bp,
      maxBp: this.zhangJiao.maxBp,
      attack: this.zhangJiao.attack,
      defense: this.zhangJiao.defense,
      rewardExperience: this.zhangJiao.rewardExperience,
      rewardGold: this.zhangJiao.rewardGold,
      portraitUrl: `/assets/sprites/battle/${this.zhangJiao.id}/01.png`,
    }), () => {
      if (!this.busy) {
        this.updateMenu();
      }
    });
    this.createResetButton();
    this.createInput();
    void this.playOpening();
  }

  private createBackdrop(): void {
    // 纯黑战场背景（三国志式）
    this.add.rectangle(0, 0, 320, 200, 0x07090b).setOrigin(0);

    // 顶部标题
    this.add.text(10, 5, this.battleConfig.locationName, {
      fontFamily: "Microsoft YaHei",
      fontSize: "9px",
      color: "#cfd8dc",
      stroke: "#05070a",
      strokeThickness: 2,
    });
    this.add.text(310, 5, this.battleConfig.enemySummary, {
      fontFamily: "Microsoft YaHei",
      fontSize: "9px",
      color: "#ffe9a8",
      stroke: "#2b1b0f",
      strokeThickness: 2,
    }).setOrigin(1, 0);

    // 模型站立的地面带（深色）
    this.add.rectangle(0, 112, 320, 18, 0x10151a, 0.92).setOrigin(0);
    this.add.rectangle(0, 112, 320, 1, 0x2a353d, 0.8).setOrigin(0);

    // 底部风景带：草地 + 天空（截图最底一条）
    this.add.rectangle(0, 195, 320, 5, 0x223a20).setOrigin(0);
    this.add.rectangle(0, 197, 320, 3, 0x2e4f26).setOrigin(0);
    for (let x = 3; x < 320; x += 7) {
      this.add.rectangle(x, 195, 2, 2, 0x4a7a35, 0.9);
      this.add.rectangle(x + 3, 194, 2, 2, 0x55903c, 0.8);
    }
    // 天空细带
    this.add.rectangle(0, 193, 320, 2, 0x1c2f47).setOrigin(0);
    for (let x = 12; x < 320; x += 26) {
      this.add.rectangle(x, 193, 5, 1, 0x2c4a6b, 0.8);
    }
  }

  private createCombatants(): void {
    const heroStats = getHeroStats(this.state.hero);
    const heroLevel = this.state.hero.level;
    const repeatBonus = this.state.flags.battleWins;
    const allyX = 64;
    const enemyX = 240;
    const rows = [42, 72, 102];

    this.liuBei = this.createUnit({
      id: "liubei",
      name: "刘备",
      hp: this.state.hero.hp,
      maxHp: this.state.hero.maxHp,
      bp: 120,
      maxBp: 120,
      attack: heroStats.attack,
      defense: heroStats.defense,
      side: "ally",
      texture: "liubei-idle",
      attackTexture: "liubei-attack",
      criticalTexture: "liubei-critical",
      hurtTexture: "liubei-hurt",
      deathTexture: "liubei-death",
      x: allyX,
      y: rows[0],
    });
    const guanYu = this.createUnit({
      id: "guanyu",
      name: "关羽",
      hp: 115 + heroLevel * 12,
      maxHp: 115 + heroLevel * 12,
      bp: 80,
      maxBp: 80,
      attack: heroStats.attack + 5,
      defense: heroStats.defense + 3,
      side: "ally",
      texture: "guanyu-idle",
      attackTexture: "guanyu-attack",
      criticalTexture: "guanyu-critical",
      hurtTexture: "guanyu-hurt",
      deathTexture: "guanyu-death",
      x: allyX,
      y: rows[1],
    });
    const zhangFei = this.createUnit({
      id: "zhangfei",
      name: "张飞",
      hp: 130 + heroLevel * 14,
      maxHp: 130 + heroLevel * 14,
      bp: 60,
      maxBp: 60,
      attack: heroStats.attack + 7,
      defense: heroStats.defense + 1,
      side: "ally",
      texture: "zhangfei-idle",
      attackTexture: "zhangfei-attack",
      criticalTexture: "zhangfei-critical",
      hurtTexture: "zhangfei-hurt",
      deathTexture: "zhangfei-death",
      x: allyX,
      y: rows[2],
    });
    this.allies = [this.liuBei, guanYu, zhangFei];

    this.enemies = this.battleConfig.enemyProfiles.map((enemyProfile, index) => {
      const enemyMaxHp = enemyProfile.hp + repeatBonus * 18;
      return this.createUnit({
        id: enemyProfile.renderId,
        name: enemyProfile.name,
        title: enemyProfile.title,
        rewardExperience: enemyProfile.experience,
        rewardGold: enemyProfile.gold,
        hp: enemyMaxHp,
        maxHp: enemyMaxHp,
        bp: 180 + index * 30,
        maxBp: 180 + index * 30,
        attack: enemyProfile.attack + repeatBonus * 2,
        defense: enemyProfile.defense + repeatBonus,
        side: "enemy",
        texture: `${enemyProfile.renderId}-idle`,
        attackTexture: `${enemyProfile.renderId}-attack`,
        criticalTexture: `${enemyProfile.renderId}-critical`,
        hurtTexture: `${enemyProfile.renderId}-hurt`,
        deathTexture: `${enemyProfile.renderId}-death`,
        x: enemyX,
        y: rows[index],
      });
    });
    this.rewardExperience = this.enemies.reduce((sum, enemy) => sum + enemy.rewardExperience, 0);
    this.rewardGold = this.enemies.reduce((sum, enemy) => sum + enemy.rewardGold, 0);
    this.zhangJiao = this.enemies[0];
  }

  private createUnit(options: {
    id: BattleCharacterId;
    name: string;
    hp: number;
    maxHp: number;
    bp: number;
    maxBp: number;
    attack: number;
    defense: number;
    side: "ally" | "enemy";
    texture: string;
    attackTexture: string;
    criticalTexture: string;
    hurtTexture: string;
    deathTexture: string;
    x: number;
    y: number;
    title?: string;
    rewardExperience?: number;
    rewardGold?: number;
  }): BattleUnit {
    const frameScales: Record<BattlePose, number> = {
      idle: getBattleFrameScale(options.id, "idle"),
      attack: getBattleFrameScale(options.id, "attack"),
      critical: getBattleFrameScale(options.id, "critical"),
      hurt: getBattleFrameScale(options.id, "hurt"),
      death: getBattleFrameScale(options.id, "death"),
    };
    const frameOriginY: Record<BattlePose, number> = {
      idle: battleFrameCenterY[options.id].idle / 96,
      attack: battleFrameCenterY[options.id].attack / 96,
      critical: battleFrameCenterY[options.id].critical / 96,
      hurt: battleFrameCenterY[options.id].hurt / 96,
      death: battleFrameCenterY[options.id].death / 96,
    };
    const baseScale = frameScales.idle;
    const widthScale = battleModelWidthScale[options.id];
    const sprite = this.add.sprite(options.x, options.y, options.texture)
      .setOrigin(0.5, frameOriginY.idle)
      .setScale(baseScale * widthScale, baseScale)
      .setDepth(80);

    return {
      id: options.id,
      name: options.name,
      hp: options.hp,
      maxHp: options.maxHp,
      bp: options.bp,
      maxBp: options.maxBp,
      attack: options.attack,
      defense: options.defense,
      side: options.side,
      sprite,
      idleTexture: options.texture,
      attackTexture: options.attackTexture,
      criticalTexture: options.criticalTexture,
      hurtTexture: options.hurtTexture,
      deathTexture: options.deathTexture,
      frameScales,
      frameOriginY,
      homeX: options.x,
      homeY: options.y,
      baseScale,
      widthScale,
      title: options.title ?? "",
      rewardExperience: options.rewardExperience ?? 0,
      rewardGold: options.rewardGold ?? 0,
    };
  }

  private createUnitUi(): void {
    const panel = createHtmlUiElement(this, {
      className: "battle-status-panel",
      x: 8,
      y: 126,
      width: 304,
      height: 40,
      fontSize: 5,
    }) as HTMLDivElement;

    const allyColumn = document.createElement("div");
    allyColumn.className = "battle-status-column";
    const enemyColumn = document.createElement("div");
    enemyColumn.className = "battle-status-column";
    panel.append(allyColumn, enemyColumn);

    [...this.allies, ...this.enemies].forEach((unit) => {
      const row = document.createElement("div");
      row.className = `battle-status-row battle-status-row--${unit.side}`;

      const face = document.createElement("img");
      face.className = "battle-status-row__face";
      face.src = this.portraitUrl(unit.id);
      face.alt = unit.name;

      const name = document.createElement("div");
      name.className = "battle-status-row__name";
      name.textContent = unit.name;

      const troops = document.createElement("div");
      troops.className = "battle-status-row__troops";

      const hpMeter = this.createStatusMeter();
      row.append(face, name, troops, hpMeter);
      (unit.side === "ally" ? allyColumn : enemyColumn).append(row);
      this.unitStats.set(unit, row);
    });

    this.updateUnitUi();
  }

  private createStatusMeter(): HTMLDivElement {
    const meter = document.createElement("div");
    meter.className = "battle-status-meter battle-status-meter--hp";
    const track = document.createElement("span");
    track.className = "battle-status-meter__track";
    const fill = document.createElement("span");
    fill.className = "battle-status-meter__fill";
    track.append(fill);
    meter.append(track);
    return meter;
  }

  private portraitUrl(id: BattleCharacterId): string {
    // 关羽的 idle 帧在资源里是 02.png（BootScene 同款规则）
    const frame = id === "guanyu" ? "02" : "01";
    return `/assets/sprites/battle/${id}/${frame}.png`;
  }

  private createTargetCursor(): void {
    this.targetCursor = this.add.text(200, 43, "☞", {
      fontFamily: "Arial",
      fontSize: "10px",
      color: "#ffffff",
      stroke: "#17130e",
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(150);

    this.targetBrackets = this.add.graphics().setDepth(145);
    this.activeAllyMarker = this.add.text(0, 0, "◆", {
      fontFamily: "Arial",
      fontSize: "8px",
      color: "#ffe18b",
      stroke: "#17130e",
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(150).setVisible(false);
    this.drawTargetBrackets();
    this.setTargetVisible(false);
  }

  private drawTargetBrackets(): void {
    const x = this.zhangJiao.homeX;
    const y = this.zhangJiao.homeY + 18;
    this.targetCursor.setPosition(x - 29, this.zhangJiao.homeY);
    this.targetBrackets.clear();
    this.targetBrackets.lineStyle(2, 0xffdc55, 1);
    this.targetBrackets.beginPath();
    this.targetBrackets.moveTo(x - 12, y - 4);
    this.targetBrackets.lineTo(x - 12, y);
    this.targetBrackets.lineTo(x - 7, y);
    this.targetBrackets.moveTo(x + 12, y - 4);
    this.targetBrackets.lineTo(x + 12, y);
    this.targetBrackets.lineTo(x + 7, y);
    this.targetBrackets.strokePath();
  }

  private createCommandPanel(): void {
    // 底部中央白色命令框（截图样式）
    this.add.rectangle(112, 169, 96, 23, 0xf4f0e6)
      .setOrigin(0)
      .setStrokeStyle(2, 0x20242a)
      .setDepth(60);

    this.logText = createHtmlUiElement(this, {
      className: "battle-log",
      x: 8,
      y: 112,
      width: 304,
      height: 12,
      fontSize: 6,
    }) as HTMLDivElement;

    const panel = createHtmlUiElement(this, {
      className: "battle-command-panel",
      x: 112,
      y: 169,
      width: 96,
      height: 23,
      fontSize: 6,
    }) as HTMLDivElement;

    battleActions.forEach((action) => {
      const item = document.createElement("div");
      item.className = "battle-command-item";
      item.textContent = action.label;
      panel.append(item);
      this.menuText.push(item);
    });

    this.updateMenu();
  }

  private createResetButton(): void {
    const button = createHtmlUiElement(this, {
      className: "game-reset",
      text: "重置",
      tag: "button",
      x: 139,
      y: 5,
      width: 42,
      height: 18,
      fontSize: 10,
    });

    button.addEventListener("click", () => {
      resetGameState();
      // 走 BootScene 重新路由：introSeen=false 会自动重播开场过场 scene_001
      this.scene.start("BootScene");
    });
  }

  private createInput(): void {
    if (!this.input.keyboard) {
      throw new Error("Keyboard input is unavailable.");
    }

    this.input.keyboard.on("keydown-UP", () => this.selectAction(-1, 0));
    this.input.keyboard.on("keydown-DOWN", () => this.selectAction(1, 0));
    this.input.keyboard.on("keydown-LEFT", () => this.selectAction(0, -1));
    this.input.keyboard.on("keydown-RIGHT", () => this.selectAction(0, 1));
    this.input.keyboard.on("keydown-W", () => this.selectAction(-1, 0));
    this.input.keyboard.on("keydown-S", () => this.selectAction(1, 0));
    this.input.keyboard.on("keydown-A", () => this.selectAction(0, -1));
    this.input.keyboard.on("keydown-D", () => this.selectAction(0, 1));
    this.input.keyboard.on("keydown-SPACE", () => this.confirmAction());
    this.input.keyboard.on("keydown-ENTER", () => this.confirmAction());
    this.input.keyboard.on("keydown-ESC", () => this.cancelMenu());
    // 截图菜单无"武将"项，敌将情报移入快捷键 G
    this.input.keyboard.on("keydown-G", () => {
      if (!this.busy) {
        this.enemyGeneralPanel.show();
        this.setTargetVisible(false);
      }
    });
  }

  private async playOpening(): Promise<void> {
    const title = this.add.text(
      160,
      38,
      this.battleConfig.title,
      {
        fontFamily: "Microsoft YaHei",
        fontSize: "15px",
        color: "#fff0a8",
        stroke: "#24170e",
        strokeThickness: 4,
      },
    ).setOrigin(0.5).setDepth(300).setAlpha(0);

    this.writeLog(
      `${this.battleConfig.openingText} 胜利可获得 ${this.rewardExperience} 经验和 ${this.rewardGold} 金币。`,
    );
    this.cameras.main.fadeIn(260, 0, 0, 0);
    await this.tweenPromise({ targets: title, alpha: 1, y: 35, duration: 220 });
    await this.wait(520);
    await this.tweenPromise({ targets: title, alpha: 0, y: 31, duration: 180 });
    title.destroy();
    this.busy = false;
    this.beginAllyCommand();
  }

  private selectAction(rowDelta: number, colDelta: number): void {
    if (this.busy || this.enemyGeneralPanel.active) {
      return;
    }

    if (this.menuMode === "targets") {
      this.selectEnemy(rowDelta);
      return;
    }

    const actionCount = this.menuMode === "root" ? battleActions.length : spellActions.length;
    const columns = 2;
    const row = Math.floor(this.selectedIndex / columns);
    const col = this.selectedIndex % columns;
    const rowCount = Math.ceil(actionCount / columns);
    const nextRow = Phaser.Math.Wrap(row + rowDelta, 0, rowCount);
    const nextCol = Phaser.Math.Wrap(col + colDelta, 0, columns);
    const nextIndex = nextRow * columns + nextCol;
    this.selectedIndex = nextIndex < actionCount ? nextIndex : this.selectedIndex;
    this.updateMenu();
  }

  private confirmAction(): void {
    if (this.busy || this.enemyGeneralPanel.active) {
      return;
    }

    if (this.menuMode === "targets") {
      const action = this.pendingTargetedAction;
      const target = this.zhangJiao;
      const actor = this.activeAlly;
      this.pendingTargetedAction = null;
      if (action === "fight") {
        void this.runAllyAttack(actor, target);
      } else if (action === "fire") {
        void this.runAllySpell(actor, "fire", spellActions[0].cost, target);
      }
      return;
    }

    if (this.menuMode === "spells") {
      const spell = spellActions[this.selectedIndex];
      const actor = this.activeAlly;

      if (actor.bp < spell.cost) {
        this.writeLog(`${actor.name}的 BP 不足，${spell.label}需要 ${spell.cost} BP。`);
        return;
      }

      if (spell.value === "heal" && actor.hp >= actor.maxHp) {
        this.writeLog(`${actor.name}当前体力已满，无需施展治愈。`);
        return;
      }

      if (spell.value === "fire") {
        this.enterTargetSelection("fire", "spells");
      } else {
        void this.runAllySpell(actor, spell.value, spell.cost);
      }
      return;
    }

    const action = battleActions[this.selectedIndex].value;

    if (action === "fight") {
      this.enterTargetSelection("fight", "root");
    } else if (action === "allout") {
      void this.runAllOutAttack();
    } else if (action === "magic") {
      this.menuMode = "spells";
      this.selectedIndex = 0;
      this.writeLog("选择要施放的谋略。Esc 返回上一层。");
      this.updateMenu();
    } else if (action === "item") {
      this.writeLog("暂无可用的物品。");
    } else if (action === "guard") {
      void this.runAllyDefend();
    } else {
      void this.retreatBattle();
    }
  }

  private cancelMenu(): void {
    if (this.busy || this.enemyGeneralPanel.active || this.menuMode === "root") {
      return;
    }

    if (this.menuMode === "targets") {
      this.menuMode = this.targetReturnMode;
      this.pendingTargetedAction = null;
      this.setTargetVisible(false);
      this.writeLog("已取消选择目标。");
    } else {
      this.menuMode = "root";
    }
    this.selectedIndex = 0;
    this.updateMenu();
  }

  private enterTargetSelection(action: TargetedAction, returnMode: Exclude<MenuMode, "targets">): void {
    this.pendingTargetedAction = action;
    this.targetReturnMode = returnMode;
    this.menuMode = "targets";
    const livingIndex = this.enemies.findIndex((enemy) => enemy.hp > 0);
    this.selectedEnemyIndex = livingIndex >= 0 ? livingIndex : 0;
    this.setSelectedEnemy(this.selectedEnemyIndex);
    this.writeLog("选择攻击对象：按上/下切换，空格确认，Esc 返回。");
    this.updateMenu();
  }

  private selectEnemy(direction: number): void {
    const livingIndices = this.enemies
      .map((enemy, index) => ({ enemy, index }))
      .filter(({ enemy }) => enemy.hp > 0)
      .map(({ index }) => index);
    if (livingIndices.length === 0) {
      return;
    }
    const currentPosition = Math.max(0, livingIndices.indexOf(this.selectedEnemyIndex));
    const nextPosition = Phaser.Math.Wrap(currentPosition + direction, 0, livingIndices.length);
    this.setSelectedEnemy(livingIndices[nextPosition]);
  }

  private setSelectedEnemy(index: number): void {
    this.selectedEnemyIndex = index;
    this.zhangJiao = this.enemies[index];
    this.drawTargetBrackets();
    this.updateUnitUi();
    this.setTargetVisible(this.menuMode === "targets");
  }

  private get activeAlly(): BattleUnit {
    return this.allies[this.activeAllyIndex];
  }

  private beginAllyCommand(): void {
    this.playerPhase = true;
    this.menuMode = "root";
    this.pendingTargetedAction = null;
    this.selectedIndex = 0;
    this.setTargetVisible(false);
    this.updateActiveAllyMarker();
    this.updateUnitUi();
    this.updateMenu();
    this.writeLog(
      `第 ${this.round} 回合：请为${this.activeAlly.name}选择战斗、法术或其他操作。`,
    );
  }

  private async runAllOutAttack(): Promise<void> {
    this.busy = true;
    this.setTargetVisible(false);
    const livingAllies = this.allies.filter((ally) => ally.hp > 0);
    this.writeLog("全军出击！所有武将依次进攻。");
    for (const ally of livingAllies) {
      const livingEnemies = this.enemies.filter((enemy) => enemy.hp > 0);
      if (livingEnemies.length === 0) {
        break;
      }
      await this.performAttack(ally, livingEnemies[0], true);
      await this.wait(90);
    }
    // 总攻 = 全体友军本轮行动完毕，直接进入敌方回合
    if (this.enemies.every((enemy) => enemy.hp <= 0)) {
      await this.winBattle();
      return;
    }
    this.activeAllyIndex = this.allies.length - 1;
    await this.runEnemyTurn();
  }

  private async runAllyDefend(): Promise<void> {
    this.busy = true;
    this.setTargetVisible(false);
    const actor = this.activeAlly;
    this.guardedAllies.add(actor);
    this.writeLog(`${actor.name}摆出防御架势，本回合受到的伤害大幅降低。`);
    await this.performGuard(actor);
    await this.finishAllyAction();
  }

  private async runAllyAttack(actor: BattleUnit, target: BattleUnit): Promise<void> {
    this.busy = true;
    this.setTargetVisible(false);
    await this.performAttack(actor, target, true);
    await this.finishAllyAction();
  }

  private async runAllySpell(
    actor: BattleUnit,
    spell: SpellAction,
    cost: number,
    target: BattleUnit = this.zhangJiao,
  ): Promise<void> {
    this.busy = true;
    this.setTargetVisible(false);
    actor.bp -= cost;
    this.updateUnitUi();

    if (spell === "fire") {
      await this.performFireSpell(actor, target);
    } else if (spell === "heal") {
      await this.performHealSpell(actor);
    } else {
      this.guardedAllies.add(actor);
      this.writeLog(`${actor.name}施展铁壁，本回合受到的伤害大幅降低。`);
      await this.performGuard(actor);
    }

    await this.finishAllyAction();
  }

  private async finishAllyAction(): Promise<void> {
    if (this.enemies.every((enemy) => enemy.hp <= 0)) {
      await this.winBattle();
      return;
    }

    const nextAllyIndex = this.allies.findIndex(
      (ally, index) => index > this.activeAllyIndex && ally.hp > 0,
    );
    if (nextAllyIndex >= 0) {
      this.activeAllyIndex = nextAllyIndex;
      this.busy = false;
      this.beginAllyCommand();
      return;
    }

    await this.runEnemyTurn();
  }

  private async runEnemyTurn(): Promise<void> {
    this.playerPhase = false;
    this.activeAllyMarker.setVisible(false);
    this.updateUnitUi();
    await this.wait(330);
    const livingEnemies = this.enemies.filter((enemy) => enemy.hp > 0);
    for (let index = 0; index < livingEnemies.length; index += 1) {
      const livingAllies = this.allies.filter((ally) => ally.hp > 0);
      if (livingAllies.length === 0) {
        break;
      }
      const target = livingAllies[(this.round + index - 1) % livingAllies.length];
      await this.performAttack(
        livingEnemies[index],
        target,
        false,
        this.guardedAllies.has(target) ? 7 : 0,
      );
      await this.wait(100);
    }
    this.syncHeroHp();

    if (this.allies.every((ally) => ally.hp <= 0)) {
      await this.loseBattle();
      return;
    }

    this.round += 1;
    this.guardedAllies.clear();
    this.activeAllyIndex = this.allies.findIndex((ally) => ally.hp > 0);
    this.busy = false;
    this.beginAllyCommand();
  }

  private async performAttack(
    attacker: BattleUnit,
    target: BattleUnit,
    canCritical: boolean,
    defenseBonus = 0,
  ): Promise<void> {
    const direction = attacker.side === "ally" ? 1 : -1;
    const critical = canCritical && Phaser.Math.Between(1, 100) <= 30;
    const baseDamage = this.rollDamage(attacker.attack, target.defense + defenseBonus);
    const damage = Math.min(target.hp, critical ? Math.round(baseDamage * 1.8) : baseDamage);

    const attackPose: BattlePose = critical ? "critical" : "attack";
    const attackScale = this.setUnitPose(attacker, attackPose);
    await this.tweenPromise({
      targets: attacker.sprite,
      x: attacker.homeX + direction * 3,
      scaleX: attackScale * attacker.widthScale * 1.08,
      scaleY: attackScale * 0.95,
      duration: 85,
      yoyo: true,
    });

    this.createSlash(target.sprite.x, target.sprite.y, direction, critical);
    target.hp = Math.max(0, target.hp - damage);
    this.showDamage(target, damage, critical);
    this.hitTarget(target, direction);
    this.updateUnitUi();

    const actionName = critical ? "会心一击" : "普通攻击";
    this.writeLog(`${actionName}！${attacker.name}对${target.name}造成 ${damage} 点伤害。`);
    await this.wait(430);

    this.setUnitPose(attacker, "idle");
    attacker.sprite.setPosition(attacker.homeX, attacker.homeY);
    if (target.hp <= 0) {
      await this.defeatUnit(target);
    }
  }

  private async performGuard(unit: BattleUnit): Promise<void> {
    unit.sprite.setTint(0x91d9ff);
    await this.tweenPromise({
      targets: unit.sprite,
      scaleX: unit.baseScale * unit.widthScale * 1.09,
      scaleY: unit.baseScale * 1.09,
      duration: 130,
      yoyo: true,
    });
    unit.sprite.clearTint().setScale(unit.baseScale * unit.widthScale, unit.baseScale);
  }

  private setUnitPose(unit: BattleUnit, pose: BattlePose): number {
    const textures: Record<BattlePose, string> = {
      idle: unit.idleTexture,
      attack: unit.attackTexture,
      critical: unit.criticalTexture,
      hurt: unit.hurtTexture,
      death: unit.deathTexture,
    };
    const scale = unit.frameScales[pose];
    unit.sprite
      .setTexture(textures[pose])
      .setOrigin(0.5, unit.frameOriginY[pose])
      .setScale(scale * unit.widthScale, scale);
    return scale;
  }

  private async performFireSpell(caster: BattleUnit, target: BattleUnit): Promise<void> {
    const hero = this.state.hero;
    const damage = Math.min(
      target.hp,
      Math.max(
        12,
        hero.intelligence * 2 + hero.level * 4 - Math.floor(target.defense / 2),
      ),
    );

    this.writeLog(`${caster.name}施展火计，对${target.name}造成 ${damage} 点法术伤害。`);
    caster.sprite.setTint(0xffd36a);

    for (let index = 0; index < 7; index += 1) {
      const flame = this.add.circle(
        target.sprite.x + Phaser.Math.Between(-11, 11),
        target.sprite.y + Phaser.Math.Between(2, 18),
        Phaser.Math.Between(2, 4),
        index % 2 === 0 ? 0xff5b24 : 0xffc43d,
        0.95,
      ).setDepth(230);
      this.tweens.add({
        targets: flame,
        y: flame.y - Phaser.Math.Between(14, 24),
        alpha: 0,
        scale: 0.4,
        duration: 420 + index * 30,
        onComplete: () => flame.destroy(),
      });
    }

    target.hp = Math.max(0, target.hp - damage);
    this.showDamage(target, damage, false);
    this.hitTarget(target, 1);
    this.updateUnitUi();
    await this.wait(560);
    caster.sprite.clearTint();

    if (target.hp <= 0) {
      await this.defeatUnit(target);
    }
  }

  private async performHealSpell(caster: BattleUnit): Promise<void> {
    const healAmount = Math.min(
      caster.maxHp - caster.hp,
      20 + this.state.hero.intelligence * 2,
    );

    caster.hp += healAmount;
    caster.sprite.setTint(0x8effb0);
    const glow = this.add.circle(
      caster.sprite.x,
      caster.sprite.y,
      9,
      0x8effb0,
      0.45,
    ).setDepth(70);
    this.tweens.add({
      targets: glow,
      alpha: 0,
      scale: 2,
      duration: 480,
      onComplete: () => glow.destroy(),
    });
    this.writeLog(`${caster.name}施展治愈，恢复 ${healAmount} 点体力。`);
    this.updateUnitUi();
    await this.wait(500);
    caster.sprite.clearTint();
  }

  private async retreatBattle(): Promise<void> {
    this.busy = true;
    this.setTargetVisible(false);
    this.syncHeroHp();
    this.state.hero.hp = Math.max(1, this.state.hero.hp);
    saveGameState(this.state);
    this.writeLog("刘备率军撤退，未获得经验和金币。");
    this.cameras.main.fadeOut(420, 12, 18, 24);
    await this.wait(650);
    this.scene.start("MapScene", { fromBattle: true });
  }

  private hitTarget(target: BattleUnit, direction: number): void {
    this.setUnitPose(target, "hurt");
    target.sprite.setTintFill(0xffffff);
    this.cameras.main.shake(80, 0.004);
    this.tweens.add({
      targets: target.sprite,
      x: target.homeX + direction * 5,
      alpha: 0.45,
      yoyo: true,
      repeat: 2,
      duration: 45,
      onComplete: () => {
        target.sprite.setPosition(target.homeX, target.homeY).setAlpha(1);
        if (target.hp > 0) {
          target.sprite.clearTint();
          this.setUnitPose(target, "idle");
        }
      },
    });
  }

  private createSlash(x: number, y: number, direction: number, critical: boolean): void {
    const color = critical ? 0xffef82 : 0xfff5cf;
    const length = critical ? 25 : 18;

    for (const rotation of critical ? [-0.72, 0.72] : [-0.72]) {
      const slash = this.add.rectangle(x, y - 2, length, 3, color)
        .setRotation(direction * rotation)
        .setDepth(220);
      this.tweens.add({
        targets: slash,
        alpha: 0,
        scaleX: 1.35,
        duration: 150,
        onComplete: () => slash.destroy(),
      });
    }

    const flash = this.add.circle(x, y - 2, critical ? 8 : 5, 0xffffff, 0.85).setDepth(215);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 1.7,
      duration: 120,
      onComplete: () => flash.destroy(),
    });
  }

  private showDamage(target: BattleUnit, damage: number, critical: boolean): void {
    const popup = this.add.text(target.sprite.x, target.sprite.y - 19, `-${damage}`, {
      fontFamily: "Arial",
      fontStyle: "bold",
      fontSize: critical ? "13px" : "11px",
      color: critical ? "#ffd052" : "#fff2a0",
      stroke: "#7d1f18",
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(260);

    this.tweens.add({
      targets: popup,
      y: popup.y - 16,
      alpha: 0,
      duration: 560,
      ease: "Quad.easeOut",
      onComplete: () => popup.destroy(),
    });
  }

  private async defeatUnit(unit: BattleUnit): Promise<void> {
    this.writeLog(`${unit.name}被击败！`);
    unit.sprite
      .clearTint()
      .setPosition(unit.homeX, unit.homeY);
    this.setUnitPose(unit, "death");
    await this.wait(260);
    await this.tweenPromise({
      targets: unit.sprite,
      alpha: 0.35,
      duration: 420,
      ease: "Quad.easeOut",
    });
  }

  private async winBattle(): Promise<void> {
    this.battleConfig.onVictory?.(this.state);
    this.syncHeroHp();
    this.state.hero.hp = Math.min(this.state.hero.maxHp, this.state.hero.hp + 24);
    const rewards = grantBattleRewards(
      this.state.hero,
      this.rewardExperience,
      this.rewardGold,
    );
    saveGameState(this.state);
    const levelText =
      rewards.levelsGained > 0
        ? ` 升到 Lv.${this.state.hero.level}，生命已恢复！`
        : "";
    this.writeLog(
      `胜利！获得 ${rewards.experience} 经验、${rewards.gold} 金币。${levelText}`,
    );
    this.cameras.main.flash(300, 255, 239, 164);
    await this.wait(1800);
    this.scene.start("MapScene", { fromBattle: true });
  }

  private async loseBattle(): Promise<void> {
    this.state.hero.hp = this.state.hero.maxHp;
    saveGameState(this.state);
    this.writeLog("刘备暂时败退，返回村口重整旗鼓。");
    this.cameras.main.fadeOut(450, 36, 12, 8);
    await this.wait(1000);
    this.scene.start("MapScene", { fromBattle: true });
  }

  private syncHeroHp(): void {
    this.state.hero.hp = Math.max(0, this.liuBei.hp);
  }

  private rollDamage(attack: number, defense: number): number {
    return Math.max(5, attack - defense + Phaser.Math.Between(-2, 4));
  }

  private updateUnitUi(): void {
    this.unitStats.forEach((stats, unit) => {
      const troopsValue = stats.querySelector(".battle-status-row__troops");
      const hpFill = stats.querySelector<HTMLElement>(
        ".battle-status-meter--hp .battle-status-meter__fill",
      );

      if (troopsValue) {
        troopsValue.textContent = `兵力 ${unit.hp}`;
      }
      if (hpFill) {
        hpFill.style.width = `${Phaser.Math.Clamp(unit.hp / unit.maxHp, 0, 1) * 100}%`;
      }
      stats.classList.toggle("is-defeated", unit.hp <= 0);
      stats.classList.toggle(
        "is-active",
        this.playerPhase && unit === this.activeAlly && unit.hp > 0,
      );
    });
  }

  private updateMenu(): void {
    this.menuText.forEach((item, index) => {
      if (this.menuMode === "targets") {
        item.hidden = true;
        return;
      }

      const action = this.menuMode === "root" ? battleActions[index] : spellActions[index];
      item.hidden = !action;

      if (!action) {
        return;
      }

      const cost = "cost" in action ? action.cost : "";
      item.textContent =
        this.menuMode === "spells" ? `${action.label}${cost}` : action.label;
      item.classList.toggle("is-selected", index === this.selectedIndex);
    });

    if (this.targetCursor) {
      this.setTargetVisible(
        !this.busy && this.menuMode === "targets" && !this.enemyGeneralPanel.active,
      );
    }
  }

  private setTargetVisible(visible: boolean): void {
    this.targetCursor?.setVisible(visible);
    this.targetBrackets?.setVisible(visible);
  }

  private updateActiveAllyMarker(): void {
    const actor = this.activeAlly;
    this.activeAllyMarker
      .setPosition(actor.homeX - 18, actor.homeY)
      .setVisible(this.playerPhase && actor.hp > 0);
  }

  private writeLog(message: string): void {
    this.logText.textContent = message;
  }

  private wait(delay: number): Promise<void> {
    return new Promise((resolve) => {
      this.time.delayedCall(delay, resolve);
    });
  }

  private tweenPromise(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({
        ...config,
        onComplete: () => resolve(),
      });
    });
  }
}

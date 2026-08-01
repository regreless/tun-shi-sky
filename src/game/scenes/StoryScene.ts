import Phaser from "phaser";
import {
  getStorySceneDefinition,
  type StoryActorId,
  type StoryBeat,
  type StorySceneId,
} from "../data/storyScenes";
import { loadGameState } from "../state/GameState";
import { createHtmlUiElement } from "../ui/HtmlUi";

type StorySceneData = {
  storyId: StorySceneId;
};

export class StoryScene extends Phaser.Scene {
  private storyId!: StorySceneId;
  private speakerElement?: HTMLDivElement;
  private textElement?: HTMLDivElement;
  private hintElement?: HTMLDivElement;
  private actorSprites = new Map<StoryActorId, Phaser.GameObjects.Sprite>();
  private actorBaseScales = new Map<StoryActorId, number>();
  private actorBaseY = new Map<StoryActorId, number>();
  private actorFocusMarker?: Phaser.GameObjects.Text;
  private lineIndex = 0;
  private inputLockedUntil = 0;
  /** 分幕演出（beats）游标 */
  private beatIndex = 0;
  /** 自动演出进行中（walk/bow/rise/wait 尚未完成） */
  private beatBusy = false;
  /** 无走路动画角色的行进起伏 tween */
  private walkBobs = new Map<StoryActorId, Phaser.Tweens.Tween>();
  /** 处于下拜状态的角色（对话聚焦时保持跪姿） */
  private bowedActors = new Set<StoryActorId>();
  /** 香炉青烟 */
  private smokePuffs: Phaser.GameObjects.Arc[] = [];
  /** 三炷香的火星 */
  private incenseEmbers: Phaser.GameObjects.Arc[] = [];

  constructor() {
    super("StoryScene");
  }

  create(data: StorySceneData): void {
    this.storyId = data.storyId;
    const definition = getStorySceneDefinition(this.storyId);

    this.createBackground(definition.background);
    this.createActors();
    this.actorFocusMarker = this.add.text(0, 0, "▼", {
      fontFamily: "Microsoft YaHei",
      fontSize: "10px",
      color: "#ffe39b",
      stroke: "#18130d",
      strokeThickness: 3,
    }).setOrigin(0.5, 1);
    this.actorFocusMarker.setVisible(false);

    this.add.rectangle(8, 128, 304, 64, 0x111821, 0.94).setOrigin(0);
    this.add.rectangle(8, 128, 304, 64).setOrigin(0).setStrokeStyle(2, 0xd6c18a, 1);
    this.add.rectangle(14, 10, 292, 18, 0x111821, 0.88).setOrigin(0);
    this.add.rectangle(14, 10, 292, 18).setOrigin(0).setStrokeStyle(1, 0xd6c18a, 0.9);

    createHtmlUiElement(this, {
      className: "story-scene__title",
      text: `${definition.title} ${definition.subtitle}`,
      x: 22,
      y: 13,
      width: 188,
      height: 10,
      fontSize: 11,
    });

    createHtmlUiElement(this, {
      className: "story-scene__location",
      text: definition.location,
      x: 212,
      y: 13,
      width: 86,
      height: 10,
      fontSize: 9,
    });

    this.speakerElement = createHtmlUiElement(this, {
      className: "story-scene__speaker",
      x: 16,
      y: 136,
      width: 74,
      height: 14,
      fontSize: 11,
    }) as HTMLDivElement;

    this.textElement = createHtmlUiElement(this, {
      className: "story-scene__text",
      x: 18,
      y: 154,
      width: 284,
      height: 28,
      fontSize: 11,
    }) as HTMLDivElement;

    this.hintElement = createHtmlUiElement(this, {
      className: "story-scene__hint",
      text: "Space 继续",
      x: 232,
      y: 182,
      width: 62,
      height: 10,
      fontSize: 9,
    }) as HTMLDivElement;

    this.createPlayerAnimations();

    if (definition.beats) {
      this.pumpBeats();
    } else {
      this.renderLine();
    }

    if (!this.input.keyboard) {
      throw new Error("Keyboard input is unavailable.");
    }

    this.input.keyboard.on("keydown-SPACE", () => this.advance());
    this.input.keyboard.on("keydown-ENTER", () => this.advance());
  }

  private createBackground(background: "lousangVillage" | "peachGarden"): void {
    if (background === "lousangVillage") {
      const map = this.make.tilemap({ key: "taoyuan-map" });
      const tileset = map.addTilesetImage("village-tiles", "village-tiles");

      if (!tileset) {
        throw new Error("Village tileset failed to load.");
      }

      map.createLayer("Ground", tileset, 0, 0);
      map.createLayer("Blocked", tileset, 0, 0)?.setAlpha(1);
      this.add.rectangle(0, 0, 320, 124, 0x000000, 0.18).setOrigin(0);
    } else if (background === "peachGarden") {
      // 桃园：暮色 + 草地 + 桃树 + 中央香案 + 落花
      this.add.rectangle(0, 0, 320, 200, 0x24141f).setOrigin(0);
      this.add.rectangle(0, 140, 320, 60, 0x14241a).setOrigin(0);
      this.add.rectangle(0, 138, 320, 2, 0x3a2c20).setOrigin(0);

      const buildTree = (x: number, y: number, scale: number, alpha: number): void => {
        this.add
          .rectangle(x, y, 8 * scale, 34 * scale, 0x4a3420)
          .setOrigin(0.5, 1)
          .setAlpha(alpha);
        const blossomOffset: Array<[number, number]> = [
          [-15, -16],
          [-7, -22],
          [7, -22],
          [15, -16],
          [0, -26],
          [-11, -10],
          [11, -10],
          [0, -14],
        ];
        for (const [dx, dy] of blossomOffset) {
          this.add.circle(x + dx * scale, y + dy * scale, 7 * scale, 0xd96a8a).setAlpha(0.85 * alpha);
          this.add.circle(x + dx * scale, y + dy * scale, 3.5 * scale, 0xf0a0b8).setAlpha(0.9 * alpha);
        }
      };

      // 后景小树（纵深）+ 前景两棵大树
      buildTree(96, 96, 0.65, 0.5);
      buildTree(226, 92, 0.65, 0.5);
      buildTree(44, 124, 1, 1);
      buildTree(278, 124, 1, 1);

      // 中央香案：桌布 + 桌身 + 桌腿
      this.add.rectangle(160, 88, 46, 9, 0x8c2f2f).setOrigin(0.5);
      this.add.rectangle(160, 93, 46, 6, 0x4a2e1c).setOrigin(0.5);
      this.add.rectangle(146, 102, 5, 8, 0x3a2314).setOrigin(0.5);
      this.add.rectangle(174, 102, 5, 8, 0x3a2314).setOrigin(0.5);

      // 香炉 + 三炷香 + 火星
      this.add.rectangle(160, 80, 16, 7, 0x6b5a3e).setOrigin(0.5);
      this.add.rectangle(160, 77, 18, 3, 0x7a684a).setOrigin(0.5);
      const incenseXs = [154, 160, 166];
      for (const ix of incenseXs) {
        this.add.rectangle(ix, 68, 1.6, 12, 0xd9c9a8).setOrigin(0.5, 1);
        this.incenseEmbers.push(this.add.circle(ix, 68, 1.8, 0xe8a04a));
      }

      // 袅袅青烟：循环上飘渐隐
      for (let i = 0; i < 3; i += 1) {
        const puff = this.add.circle(160 + (i - 1) * 4, 66, 3.5, 0xcfc4b8).setAlpha(0.5);
        this.smokePuffs.push(puff);
        this.tweens.add({
          targets: puff,
          y: puff.y - 20,
          alpha: 0,
          duration: 1500,
          delay: i * 420,
          repeat: -1,
          ease: "Quad.easeOut",
        });
      }

      const petals: Array<[number, number]> = [
        [40, 40],
        [90, 22],
        [150, 46],
        [210, 26],
        [270, 40],
        [120, 72],
        [240, 66],
      ];
      for (const [x, y] of petals) {
        this.add.circle(x, y, 2.2, 0xf2a6bc).setAlpha(0.7);
      }

      this.add.text(160, 46, "桃 花 灼 灼", {
        fontFamily: "Microsoft YaHei",
        fontSize: "10px",
        color: "#f2b8c8",
      }).setOrigin(0.5);
    }
  }

  private createActors(): void {
    const definition = getStorySceneDefinition(this.storyId);

    for (const actor of definition.actors) {
      const sprite = this.add.sprite(actor.x, actor.y, actor.spriteKey);
      sprite.setOrigin(0.5, 1);
      sprite.setScale(actor.scale ?? 1);

      if (actor.tint !== undefined) {
        sprite.setTint(actor.tint);
      }

      this.actorSprites.set(actor.id, sprite);
      this.actorBaseScales.set(actor.id, actor.scale ?? 1);
      this.actorBaseY.set(actor.id, actor.y);
    }
  }

  private createPlayerAnimations(): void {
    const directions: Array<"down" | "up" | "left" | "right"> = ["down", "up", "left", "right"];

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

  private renderLine(index?: number): void {
    const definition = getStorySceneDefinition(this.storyId);
    const line = definition.lines[index ?? this.lineIndex];

    if (!line || !this.speakerElement || !this.textElement) {
      return;
    }

    this.speakerElement.textContent = line.speaker;
    this.textElement.textContent = line.text;
    this.updateActorFocus(line.actorId);
  }

  private updateActorFocus(actorId?: string): void {
    for (const [id, sprite] of this.actorSprites) {
      const baseScale = this.actorBaseScales.get(id) ?? 1;
      const bowed = this.bowedActors.has(id);
      // 下拜期间聚焦缩放不覆盖跪姿：以 0.5 倍为基准
      const focusScale = bowed ? baseScale * 0.56 : baseScale * 1.08;
      const idleScale = bowed ? baseScale * 0.5 : baseScale;

      if (actorId && id === actorId) {
        sprite.setAlpha(1);
        sprite.setScale(focusScale);
      } else {
        sprite.setAlpha(actorId ? 0.58 : 0.88);
        sprite.setScale(idleScale);
      }
    }

    if (!this.actorFocusMarker) {
      return;
    }

    if (!actorId) {
      this.actorFocusMarker.setVisible(false);
      return;
    }

    const activeSprite = this.actorSprites.get(actorId as StoryActorId);
    if (!activeSprite) {
      this.actorFocusMarker.setVisible(false);
      return;
    }

    this.actorFocusMarker.setPosition(activeSprite.x, activeSprite.y - 28);
    this.actorFocusMarker.setVisible(true);
  }

  private advance(): void {
    if (this.time.now < this.inputLockedUntil) {
      return;
    }

    this.inputLockedUntil = this.time.now + 120;
    const definition = getStorySceneDefinition(this.storyId);

    if (definition.beats) {
      // 分幕演出：Space 只在台词幕（line）停下等待，自动幕由完成回调推进
      if (this.beatBusy) {
        return;
      }
      this.pumpBeats();
      return;
    }

    this.lineIndex += 1;

    if (this.lineIndex >= definition.lines.length) {
      this.finishScene();
      return;
    }

    this.renderLine();
  }

  private finishScene(): void {
    const state = loadGameState();
    const definition = getStorySceneDefinition(this.storyId);
    definition.applyOnComplete(state);
    this.scene.start(definition.nextScene, definition.nextSceneData ?? {});
  }

  /** 顺序泵出演出指令：自动幕连续执行，台词幕等待 Space。 */
  private pumpBeats(): void {
    if (this.beatBusy) {
      return;
    }

    const definition = getStorySceneDefinition(this.storyId);
    const beats = definition.beats;

    if (!beats) {
      return;
    }

    while (this.beatIndex < beats.length) {
      const beat = beats[this.beatIndex];
      this.beatIndex += 1;

      if (beat.kind === "line") {
        this.renderLine(beat.index);
        this.updateHint("Space 继续");
        return;
      }

      this.updateHint("");
      if (this.runAutoBeat(beat)) {
        return; // 异步演出中：完成回调会再次 pumpBeats
      }
    }

    this.updateHint("");
    this.finishScene();
  }

  /** 执行自动演出指令，返回 true 表示异步（完成后回调继续泵）。 */
  private runAutoBeat(beat: StoryBeat): boolean {
    switch (beat.kind) {
      case "face": {
        const sprite = this.actorSprites.get(beat.actorId);
        if (sprite && sprite.texture.key.startsWith("hero")) {
          sprite.setTexture(`hero-${beat.facing}`);
        }
        return false;
      }

      case "wait": {
        this.beatBusy = true;
        this.time.delayedCall(beat.ms, () => {
          this.beatBusy = false;
          this.pumpBeats();
        });
        return true;
      }

      case "walk": {
        const sprite = this.actorSprites.get(beat.actorId);

        if (!sprite) {
          return false;
        }

        const baseScale = this.actorBaseScales.get(beat.actorId) ?? 1;
        const isHero = sprite.texture.key.startsWith("hero");
        const facing = beat.facing ?? "down";
        const distance = Math.abs(sprite.x - beat.x) + Math.abs(sprite.y - beat.y);
        const duration = Math.max(300, (distance / (beat.speed ?? 70)) * 1000);

        if (isHero) {
          sprite.anims.play(`hero-walk-${facing}`, true);
        } else {
          // 单帧精灵：行进起伏模拟脚步
          this.walkBobs.get(beat.actorId)?.stop();
          const bob = this.tweens.add({
            targets: sprite,
            scaleY: baseScale * 0.93,
            yoyo: true,
            repeat: -1,
            duration: 170,
            ease: "Quad.easeInOut",
          });
          this.walkBobs.set(beat.actorId, bob);
        }

        this.beatBusy = true;
        this.tweens.add({
          targets: sprite,
          x: beat.x,
          y: beat.y,
          duration,
          ease: "Linear",
          onComplete: () => {
            // 走动后站位更新：供 bow/rise 以正确位置为基准
            this.actorBaseY.set(beat.actorId, beat.y);
            if (isHero) {
              sprite.anims.stop();
              sprite.setTexture(`hero-${facing}`);
            } else {
              this.walkBobs.get(beat.actorId)?.stop();
              this.walkBobs.delete(beat.actorId);
              sprite.setScale(baseScale);
            }
            this.beatBusy = false;
            this.pumpBeats();
          },
        });
        return true;
      }

      case "bow": {
        const sprite = this.actorSprites.get(beat.actorId);

        if (!sprite) {
          return false;
        }

        const baseScale = this.actorBaseScales.get(beat.actorId) ?? 1;
        const baseY = this.actorBaseY.get(beat.actorId) ?? sprite.y;
        this.bowedActors.add(beat.actorId);
        this.beatBusy = true;
        this.tweens.add({
          targets: sprite,
          scaleY: baseScale * 0.5,
          y: baseY + 6,
          duration: 380,
          ease: "Quad.easeIn",
          onComplete: () => {
            this.beatBusy = false;
            this.pumpBeats();
          },
        });
        return true;
      }

      case "rise": {
        const sprite = this.actorSprites.get(beat.actorId);

        if (!sprite) {
          return false;
        }

        const baseScale = this.actorBaseScales.get(beat.actorId) ?? 1;
        const baseY = this.actorBaseY.get(beat.actorId) ?? sprite.y;
        this.bowedActors.delete(beat.actorId);
        this.beatBusy = true;
        this.tweens.add({
          targets: sprite,
          scaleY: baseScale,
          y: baseY,
          duration: 320,
          ease: "Quad.easeOut",
          onComplete: () => {
            this.beatBusy = false;
            this.pumpBeats();
          },
        });
        return true;
      }

      case "burn": {
        // 焚香：香火火星闪亮 + 青烟转浓
        for (const ember of this.incenseEmbers) {
          this.tweens.add({
            targets: ember,
            scale: { from: 1, to: 2.4 },
            duration: 150,
            yoyo: true,
            repeat: 2,
            onComplete: () => ember.setScale(1),
          });
        }
        for (const puff of this.smokePuffs) {
          puff.setAlpha(0.75);
        }
        this.time.delayedCall(1000, () => {
          for (const puff of this.smokePuffs) {
            puff.setAlpha(0.5);
          }
        });
        return false;
      }

      default:
        return false;
    }
  }

  private updateHint(text: string): void {
    if (this.hintElement) {
      this.hintElement.textContent = text;
    }
  }
}

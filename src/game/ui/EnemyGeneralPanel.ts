import Phaser from "phaser";
import { createHtmlUiElement } from "./HtmlUi";

type EnemyGeneralData = {
  name: string;
  hp: number;
  maxHp: number;
  bp: number;
  maxBp: number;
  attack: number;
  defense: number;
  rewardExperience: number;
  rewardGold: number;
  portraitUrl: string;
};

export class EnemyGeneralPanel {
  private readonly element: HTMLDivElement;
  private readonly details: HTMLDivElement;
  private readonly name: HTMLDivElement;

  constructor(
    scene: Phaser.Scene,
    private readonly getData: () => EnemyGeneralData,
    private readonly onClose?: () => void,
  ) {
    this.element = createHtmlUiElement(scene, {
      className: "enemy-general-panel",
      x: 34,
      y: 22,
      width: 252,
      height: 156,
    }) as HTMLDivElement;

    const title = document.createElement("div");
    title.className = "enemy-general-panel__title";
    title.textContent = "敌将情报";

    const content = document.createElement("div");
    content.className = "enemy-general-panel__content";
    const portraitBox = document.createElement("section");
    portraitBox.className = "enemy-general-panel__portrait-box";
    const portrait = document.createElement("img");
    portrait.className = "enemy-general-panel__portrait";
    portrait.alt = "敌方武将画像";
    this.name = document.createElement("div");
    this.name.className = "enemy-general-panel__name";
    portraitBox.append(portrait, this.name);

    this.details = document.createElement("div");
    this.details.className = "enemy-general-panel__details";
    content.append(portraitBox, this.details);
    this.element.dataset.portraitReady = "true";
    portrait.dataset.role = "enemy-portrait";

    const help = document.createElement("div");
    help.className = "enemy-general-panel__help";
    help.textContent = "Esc 返回战斗";
    this.element.append(title, content, help);

    const handleKey = (event: KeyboardEvent): void => {
      if (!this.active || event.code !== "Escape") {
        return;
      }

      this.hide();
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    window.addEventListener("keydown", handleKey, true);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("keydown", handleKey, true);
    });

    this.hide();
  }

  get active(): boolean {
    return !this.element.hidden;
  }

  show(): void {
    this.element.hidden = false;
    this.render();
  }

  hide(): void {
    this.element.hidden = true;
    this.onClose?.();
  }

  private render(): void {
    const data = this.getData();
    this.name.textContent = data.name;
    const portrait = this.element.querySelector<HTMLImageElement>('[data-role="enemy-portrait"]');
    if (portrait) {
      portrait.src = data.portraitUrl;
    }
    const rows = [
      ["体力", `${data.hp} / ${data.maxHp}`],
      ["BP", `${data.bp} / ${data.maxBp}`],
      ["攻击", String(data.attack)],
      ["防御", String(data.defense)],
      ["击败经验", String(data.rewardExperience)],
      ["击败金币", String(data.rewardGold)],
    ];

    this.details.replaceChildren(
      ...rows.map(([label, value]) => {
        const row = document.createElement("div");
        row.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
        return row;
      }),
    );
  }
}

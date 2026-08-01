import Phaser from "phaser";
import {
  getEquipmentItem,
  getExperienceToNextLevel,
  getHeroStats,
  type EquipmentSlot,
  type GameState,
} from "../state/GameState";
import { createHtmlUiElement } from "./HtmlUi";

const equipmentRows: Array<{ label: string; slot: EquipmentSlot }> = [
  { label: "头部", slot: "head" },
  { label: "身体", slot: "body" },
  { label: "武器", slot: "weapon" },
  { label: "鞋子", slot: "shoes" },
];

export class GeneralPanel {
  private readonly element: HTMLDivElement;
  private readonly details: HTMLDivElement;

  constructor(
    scene: Phaser.Scene,
    private readonly state: GameState,
    private readonly onClose?: () => void,
  ) {
    this.element = createHtmlUiElement(scene, {
      className: "general-panel",
      x: 18,
      y: 16,
      width: 284,
      height: 168,
    }) as HTMLDivElement;

    const title = document.createElement("div");
    title.className = "general-panel__title";
    title.textContent = "武将";

    const content = document.createElement("div");
    content.className = "general-panel__content";

    const roster = document.createElement("section");
    roster.className = "general-panel__roster";
    const portrait = document.createElement("img");
    portrait.className = "general-panel__portrait";
    portrait.src = "/assets/sprites/battle/liubei/01.png";
    portrait.alt = "刘备画像";
    const name = document.createElement("strong");
    name.className = "general-panel__name";
    name.textContent = state.hero.name;
    const level = document.createElement("span");
    level.className = "general-panel__level";
    level.textContent = `等级 ${state.hero.level}`;
    roster.append(portrait, name, level);

    this.details = document.createElement("div");
    this.details.className = "general-panel__details";
    content.append(roster, this.details);

    const help = document.createElement("div");
    help.className = "general-panel__help";
    help.textContent = "Esc 返回";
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

    this.render();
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
    const hero = this.state.hero;
    const stats = getHeroStats(hero);
    const statGrid = document.createElement("div");
    statGrid.className = "general-panel__stats";

    const statsToShow = [
      ["体力", `${hero.hp} / ${hero.maxHp}`],
      ["智力", String(hero.intelligence)],
      ["攻击", String(stats.attack)],
      ["防御", String(stats.defense)],
      ["当前经验", String(hero.experience)],
      ["升级经验", String(getExperienceToNextLevel(hero.level))],
      ["金币", String(hero.gold)],
    ];

    for (const [label, value] of statsToShow) {
      const item = document.createElement("div");
      item.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
      statGrid.appendChild(item);
    }

    const equipmentTitle = document.createElement("div");
    equipmentTitle.className = "general-panel__section-title";
    equipmentTitle.textContent = "佩戴装备";
    const equipment = document.createElement("div");
    equipment.className = "general-panel__equipment";

    for (const row of equipmentRows) {
      const item = getEquipmentItem(hero.equipment[row.slot]);
      const element = document.createElement("div");
      element.innerHTML = `<span>${row.label}</span><strong>${item?.name ?? "未装备"}</strong>`;
      equipment.appendChild(element);
    }

    this.details.replaceChildren(statGrid, equipmentTitle, equipment);
  }
}

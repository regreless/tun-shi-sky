import Phaser from "phaser";
import {
  describeEquipmentItem,
  getEquipmentItem,
  getHeroStats,
  type EquipmentSlot,
  type GameState,
} from "../state/GameState";
import { createHtmlUiElement } from "./HtmlUi";

const slots: Array<{ label: string; value: EquipmentSlot }> = [
  { label: "头部", value: "head" },
  { label: "身体", value: "body" },
  { label: "武器", value: "weapon" },
  { label: "鞋子", value: "shoes" },
];

type PanelMode = "slots" | "items";

export class EquipmentPanel {
  private readonly element: HTMLDivElement;
  private readonly stats: HTMLDivElement;
  private readonly equipmentList: HTMLDivElement;
  private readonly inventoryList: HTMLDivElement;
  private readonly inventoryTitle: HTMLDivElement;
  private mode: PanelMode = "slots";
  private equipmentIndex = 0;
  private itemIndex = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly state: GameState,
    private readonly onChange: () => void,
  ) {
    this.element = createHtmlUiElement(scene, {
      className: "equipment-panel",
      x: 20,
      y: 20,
      width: 280,
      height: 160,
    }) as HTMLDivElement;

    const title = document.createElement("div");
    title.className = "equipment-panel__title";
    title.textContent = `${state.hero.name} · 装备与物品栏`;

    this.stats = document.createElement("div");
    this.stats.className = "equipment-panel__stats";

    const columns = document.createElement("div");
    columns.className = "equipment-panel__columns";

    this.equipmentList = this.createColumn("已装备");
    this.inventoryList = this.createColumn("可装备物品");
    this.inventoryTitle = this.inventoryList
      .parentElement!
      .querySelector(".equipment-panel__column-title") as HTMLDivElement;
    columns.append(this.equipmentList.parentElement!, this.inventoryList.parentElement!);

    const help = document.createElement("div");
    help.className = "equipment-panel__help";
    help.textContent = "↑ ↓ 选择部位 · 空格进入装备选择 · Esc 返回";

    this.element.append(title, this.stats, columns, help);

    const handlePanelKey = (event: KeyboardEvent): void => {
      if (!this.active) {
        return;
      }

      switch (event.code) {
        case "ArrowUp":
        case "KeyW":
          this.moveVertical(-1);
          break;
        case "ArrowDown":
        case "KeyS":
          this.moveVertical(1);
          break;
        case "Space":
          this.confirm();
          break;
        case "Escape":
          if (this.mode === "items") {
            this.mode = "slots";
            this.itemIndex = 0;
            this.render();
          } else {
            this.hide();
          }
          break;
        default:
          return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
    };

    window.addEventListener("keydown", handlePanelKey, true);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("keydown", handlePanelKey, true);
    });

    this.render();
    this.hide();
  }

  get active(): boolean {
    return !this.element.hidden;
  }

  show(): void {
    this.mode = "slots";
    this.itemIndex = 0;
    this.element.hidden = false;
    this.render();
  }

  hide(): void {
    this.element.hidden = true;
  }

  moveVertical(direction: number): void {
    if (!this.active) {
      return;
    }

    if (this.mode === "slots") {
      this.equipmentIndex = Phaser.Math.Wrap(this.equipmentIndex + direction, 0, slots.length);
    } else {
      const candidates = this.getCandidates();
      this.itemIndex = Phaser.Math.Wrap(this.itemIndex + direction, 0, candidates.length);
    }

    this.render();
  }

  confirm(): void {
    if (!this.active) {
      return;
    }

    if (this.mode === "slots") {
      this.mode = "items";
      this.itemIndex = 0;
      this.render();
      return;
    }

    const candidate = this.getCandidates()[this.itemIndex];

    if (candidate === null) {
      this.unequipSelected();
    } else {
      this.equipItem(candidate);
    }

    this.onChange();
    this.mode = "slots";
    this.itemIndex = 0;
    this.render();
  }

  private createColumn(titleText: string): HTMLDivElement {
    const column = document.createElement("section");
    column.className = "equipment-panel__column";
    const title = document.createElement("div");
    title.className = "equipment-panel__column-title";
    title.textContent = titleText;
    const list = document.createElement("div");
    list.className = "equipment-panel__list";
    column.append(title, list);
    return list;
  }

  private unequipSelected(): void {
    const slot = slots[this.equipmentIndex].value;
    const itemId = this.state.hero.equipment[slot];

    if (!itemId) {
      return;
    }

    this.state.hero.equipment[slot] = null;
    this.state.hero.inventory.push(itemId);
  }

  private equipItem(itemId: string): void {
    const item = getEquipmentItem(itemId);

    if (!item) {
      return;
    }

    const inventoryIndex = this.state.hero.inventory.indexOf(itemId);

    if (inventoryIndex < 0) {
      return;
    }

    const previousItemId = this.state.hero.equipment[item.slot];
    this.state.hero.inventory.splice(inventoryIndex, 1);
    this.state.hero.equipment[item.slot] = itemId;

    if (previousItemId) {
      this.state.hero.inventory.push(previousItemId);
    }
  }

  private getCandidates(): Array<string | null> {
    const selectedSlot = slots[this.equipmentIndex].value;
    const candidates: Array<string | null> = this.state.hero.inventory.filter(
      (itemId) => getEquipmentItem(itemId)?.slot === selectedSlot,
    );

    if (this.state.hero.equipment[selectedSlot]) {
      candidates.push(null);
    }

    return candidates.length > 0 ? candidates : [null];
  }

  private render(): void {
    const stats = getHeroStats(this.state.hero);
    this.stats.innerHTML =
      `<span>攻击 ${stats.attack}</span><span>防御 ${stats.defense}</span>` +
      `<span>移动 +${stats.speed}</span><span>HP ${this.state.hero.hp}/${this.state.hero.maxHp}</span>`;

    this.equipmentList.replaceChildren(
      ...slots.map(({ label, value }, index) => {
        const item = getEquipmentItem(this.state.hero.equipment[value]);
        return this.createRow(
          `${label} · ${item?.name ?? "未装备"}`,
          item ? describeEquipmentItem(item) : "空",
          this.mode === "slots" && index === this.equipmentIndex,
        );
      }),
    );

    const selectedSlot = slots[this.equipmentIndex];
    const candidates = this.getCandidates();
    this.inventoryTitle.textContent = `${selectedSlot.label}可装备`;

    const inventoryRows = candidates.map((itemId, index) => {
      if (itemId === null) {
        const hasEquippedItem = Boolean(this.state.hero.equipment[selectedSlot.value]);
        return this.createRow(
          hasEquippedItem ? "卸下当前装备" : "没有可装备物品",
          "",
          this.mode === "items" && index === this.itemIndex,
          !hasEquippedItem,
        );
      }

      const item = getEquipmentItem(itemId);
      return this.createRow(
        item?.name ?? "未知物品",
        item ? describeEquipmentItem(item) : "",
        this.mode === "items" && index === this.itemIndex,
      );
    });

    this.inventoryList.replaceChildren(...inventoryRows);
    this.equipmentList.parentElement?.classList.toggle(
      "is-active",
      this.mode === "slots",
    );
    this.inventoryList.parentElement?.classList.toggle(
      "is-active",
      this.mode === "items",
    );

    const help = this.element.querySelector(".equipment-panel__help");

    if (help) {
      help.textContent =
        this.mode === "slots"
          ? "↑ ↓ 选择部位 · 空格进入装备选择 · Esc 返回"
          : "↑ ↓ 选择装备 · 空格确认 · Esc 返回部位选择";
    }

    requestAnimationFrame(() => {
      const activeList = this.mode === "slots" ? this.equipmentList : this.inventoryList;
      activeList.querySelector(".is-selected")?.scrollIntoView({
        block: "nearest",
      });
    });
  }

  private createRow(
    name: string,
    bonus: string,
    selected: boolean,
    muted = false,
  ): HTMLDivElement {
    const row = document.createElement("div");
    row.className = "equipment-panel__row";
    row.classList.toggle("is-selected", selected);
    row.classList.toggle("is-muted", muted);

    const nameElement = document.createElement("strong");
    nameElement.textContent = `${selected ? ">" : " "} ${name}`;
    const bonusElement = document.createElement("span");
    bonusElement.textContent = bonus;
    row.append(nameElement, bonusElement);
    return row;
  }
}

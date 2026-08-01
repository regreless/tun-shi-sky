import Phaser from "phaser";
import { createHtmlUiElement } from "./HtmlUi";

export type InteractionAction = "general" | "talk" | "equipment" | "shop";

const actions: Array<{ label: string; value: InteractionAction }> = [
  { label: "武将", value: "general" },
  { label: "谈话", value: "talk" },
  { label: "装备", value: "equipment" },
  { label: "商店", value: "shop" },
];

export class InteractionMenu {
  private readonly element: HTMLDivElement;
  private readonly options: HTMLDivElement[] = [];
  private selectedIndex = 0;

  constructor(scene: Phaser.Scene) {
    this.element = createHtmlUiElement(scene, {
      className: "interaction-menu",
      x: 220,
      y: 96,
      width: 84,
      height: 92,
    }) as HTMLDivElement;

    const title = document.createElement("div");
    title.className = "interaction-menu__title";
    title.textContent = "选择";
    this.element.appendChild(title);

    for (const action of actions) {
      const option = document.createElement("div");
      option.className = "interaction-menu__option";
      option.dataset.action = action.value;
      option.textContent = action.label;
      this.options.push(option);
      this.element.appendChild(option);
    }

    const help = document.createElement("div");
    help.className = "interaction-menu__help";
    help.textContent = "空格确定";
    this.element.appendChild(help);
    this.hide();
  }

  get active(): boolean {
    return !this.element.hidden;
  }

  show(): void {
    this.selectedIndex = 0;
    this.element.hidden = false;
    this.render();
  }

  hide(): void {
    this.element.hidden = true;
  }

  moveSelection(direction: number): void {
    if (!this.active) {
      return;
    }

    this.selectedIndex = Phaser.Math.Wrap(this.selectedIndex + direction, 0, actions.length);
    this.render();
  }

  confirm(): InteractionAction | undefined {
    if (!this.active) {
      return undefined;
    }

    const action = actions[this.selectedIndex].value;
    this.hide();
    return action;
  }

  private render(): void {
    this.options.forEach((option, index) => {
      const action = actions[index];
      option.textContent = `${index === this.selectedIndex ? ">" : " "} ${action.label}`;
      option.classList.toggle("is-selected", index === this.selectedIndex);
    });
  }
}

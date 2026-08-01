import Phaser from "phaser";
import {
  describeEquipmentItem,
  equipmentCatalog,
  type GameState,
} from "../state/GameState";
import { createHtmlUiElement } from "./HtmlUi";

type ShopItem = {
  name: string;
  description: string;
  price: number;
  equipmentId?: string;
  heal?: number;
};

const shopItems: ShopItem[] = [
  { name: "金疮药", description: "恢复 40 HP", price: 18, heal: 40 },
  {
    name: equipmentCatalog.ironSword.name,
    description: describeEquipmentItem(equipmentCatalog.ironSword),
    price: 55,
    equipmentId: "ironSword",
  },
  {
    name: equipmentCatalog.ironHelmet.name,
    description: describeEquipmentItem(equipmentCatalog.ironHelmet),
    price: 65,
    equipmentId: "ironHelmet",
  },
  {
    name: equipmentCatalog.leatherArmor.name,
    description: describeEquipmentItem(equipmentCatalog.leatherArmor),
    price: 90,
    equipmentId: "leatherArmor",
  },
  {
    name: equipmentCatalog.ridingBoots.name,
    description: describeEquipmentItem(equipmentCatalog.ridingBoots),
    price: 75,
    equipmentId: "ridingBoots",
  },
];

export class ShopPanel {
  private readonly element: HTMLDivElement;
  private readonly gold: HTMLDivElement;
  private readonly list: HTMLDivElement;
  private readonly message: HTMLDivElement;
  private selectedIndex = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly state: GameState,
    private readonly onChange: () => void,
  ) {
    this.element = createHtmlUiElement(scene, {
      className: "shop-panel",
      x: 42,
      y: 24,
      width: 236,
      height: 152,
    }) as HTMLDivElement;

    const title = document.createElement("div");
    title.className = "shop-panel__title";
    title.textContent = "桃园杂货铺";
    this.gold = document.createElement("div");
    this.gold.className = "shop-panel__gold";
    this.list = document.createElement("div");
    this.list.className = "shop-panel__list";
    this.message = document.createElement("div");
    this.message.className = "shop-panel__message";
    const help = document.createElement("div");
    help.className = "shop-panel__help";
    help.textContent = "↑↓ 选择 · 空格购买 · Esc 返回";
    this.element.append(title, this.gold, this.list, this.message, help);

    const handleKey = (event: KeyboardEvent): void => {
      if (!this.active) {
        return;
      }

      if (event.code === "ArrowUp" || event.code === "KeyW") {
        this.moveSelection(-1);
      } else if (event.code === "ArrowDown" || event.code === "KeyS") {
        this.moveSelection(1);
      } else if (event.code === "Space" || event.code === "Enter") {
        this.buySelected();
      } else if (event.code === "Escape") {
        this.hide();
      } else {
        return;
      }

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
    this.selectedIndex = 0;
    this.message.textContent = "欢迎光临，挑点出村要用的东西吧。";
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

    this.selectedIndex = Phaser.Math.Wrap(
      this.selectedIndex + direction,
      0,
      shopItems.length,
    );
    this.render();
  }

  buySelected(): void {
    if (!this.active) {
      return;
    }

    const item = shopItems[this.selectedIndex];

    if (this.state.hero.gold < item.price) {
      this.message.textContent = `金币不足，还差 ${item.price - this.state.hero.gold}。`;
      return;
    }

    if (item.heal && this.state.hero.hp >= this.state.hero.maxHp) {
      this.message.textContent = "当前生命已满，不需要使用金疮药。";
      return;
    }

    this.state.hero.gold -= item.price;

    if (item.heal) {
      const previousHp = this.state.hero.hp;
      this.state.hero.hp = Math.min(this.state.hero.maxHp, previousHp + item.heal);
      this.message.textContent = `恢复 ${this.state.hero.hp - previousHp} HP。`;
    } else if (item.equipmentId) {
      this.state.hero.inventory.push(item.equipmentId);
      this.message.textContent = `${item.name} 已放入物品栏。`;
    }

    this.onChange();
    this.render();
  }

  private render(): void {
    this.gold.textContent = `持有金币：${this.state.hero.gold}`;
    this.list.replaceChildren(
      ...shopItems.map((item, index) => {
        const row = document.createElement("div");
        row.className = "shop-panel__row";
        row.classList.toggle("is-selected", index === this.selectedIndex);
        const name = document.createElement("strong");
        name.textContent = `${index === this.selectedIndex ? ">" : " "} ${item.name}`;
        const description = document.createElement("span");
        description.textContent = item.description;
        const price = document.createElement("em");
        price.textContent = `${item.price} 金`;
        row.append(name, description, price);
        return row;
      }),
    );
  }
}

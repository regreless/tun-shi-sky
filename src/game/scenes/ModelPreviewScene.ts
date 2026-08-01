import Phaser from "phaser";

const characters = [
  { id: "liubei", name: "刘备", height: 77 },
  { id: "guanyu", name: "关羽", height: 78, frame: "02" },
  { id: "zhangfei", name: "张飞", height: 60 },
  { id: "zhugeliang", name: "诸葛亮", height: 63 },
  { id: "zhaoyun", name: "赵云", height: 53 },
  { id: "zuoci", name: "左慈", height: 63 },
  { id: "lubu", name: "吕布", height: 62 },
] as const;

export class ModelPreviewScene extends Phaser.Scene {
  constructor() {
    super("ModelPreviewScene");
  }

  create(): void {
    this.add.rectangle(0, 0, 320, 200, 0x17231b).setOrigin(0);
    this.add.text(160, 12, "七武将模型尺寸预览", {
      fontFamily: "Microsoft YaHei",
      fontSize: "12px",
      color: "#ffe7a0",
      stroke: "#24170e",
      strokeThickness: 3,
    }).setOrigin(0.5);

    const positions = [
      { x: 48, y: 76 },
      { x: 123, y: 76 },
      { x: 198, y: 76 },
      { x: 273, y: 76 },
      { x: 85, y: 157 },
      { x: 160, y: 157 },
      { x: 235, y: 157 },
    ];

    characters.forEach((character, index) => {
      const position = positions[index];
      const texture = `${character.id}-idle`;
      const scale = 27 / character.height;
      const sprite = this.add.image(position.x, position.y, texture)
        .setOrigin(0.5, 1)
        .setScale(scale);

      this.add.text(position.x, position.y + 7, character.name, {
        fontFamily: "Microsoft YaHei",
        fontSize: "9px",
        color: "#f4ead0",
        stroke: "#172018",
        strokeThickness: 2,
      }).setOrigin(0.5, 0);

      this.add.line(
        position.x,
        position.y + 2,
        -19,
        0,
        19,
        0,
        0x6f9a68,
        0.7,
      ).setOrigin(0.5);

      sprite.setDepth(2);
    });
  }
}

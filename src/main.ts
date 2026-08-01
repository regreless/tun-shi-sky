import Phaser from "phaser";
import "./style.css";
import { BattleScene } from "./game/scenes/BattleScene";
import { BootScene } from "./game/scenes/BootScene";
import { MapScene } from "./game/scenes/MapScene";
import { ModelPreviewScene } from "./game/scenes/ModelPreviewScene";
import { StoryScene } from "./game/scenes/StoryScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  width: 320,
  height: 200,
  backgroundColor: "#1c211c",
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
    },
  },
  scene: [BootScene, StoryScene, MapScene, BattleScene, ModelPreviewScene],
};

const game = new Phaser.Game(config);

// 调试用：暴露游戏实例，便于控制台脚本化测试（如 __game.scene.getScene("MapScene").player.setPosition(x, y)）
(window as unknown as { __game?: Phaser.Game }).__game = game;

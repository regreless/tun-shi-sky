import Phaser from "phaser";

const GAME_WIDTH = 320;
const GAME_HEIGHT = 200;

type HtmlUiOptions = {
  className?: string;
  text?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  fontSize?: number;
  tag?: "div" | "button";
};

export function createHtmlUiElement(
  scene: Phaser.Scene,
  options: HtmlUiOptions,
): HTMLDivElement | HTMLButtonElement {
  const game = document.getElementById("game");

  if (!game) {
    throw new Error("Game container is unavailable.");
  }

  const element = document.createElement(options.tag ?? "div");
  element.className = `game-ui ${options.className ?? ""}`.trim();
  element.textContent = options.text ?? "";
  element.style.left = `${(options.x / GAME_WIDTH) * 100}%`;
  element.style.top = `${(options.y / GAME_HEIGHT) * 100}%`;

  if (options.width !== undefined) {
    element.style.width = `${(options.width / GAME_WIDTH) * 100}%`;
  }

  if (options.height !== undefined) {
    element.style.height = `${(options.height / GAME_HEIGHT) * 100}%`;
  }

  if (options.fontSize !== undefined) {
    element.style.fontSize = `${(options.fontSize / GAME_WIDTH) * 100}cqw`;
  }

  game.appendChild(element);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => element.remove());

  return element;
}

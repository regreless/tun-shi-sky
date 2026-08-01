import Phaser from "phaser";
import type { DialogueLine } from "../data/dialogueTypes";
import { createHtmlUiElement } from "./HtmlUi";

export class DialogueBox {
  private readonly panel: HTMLDivElement;
  private readonly speaker: HTMLDivElement;
  private readonly text: HTMLDivElement;
  private lines: DialogueLine[] = [];
  private index = 0;
  private onDone?: () => void;

  constructor(scene: Phaser.Scene) {
    this.panel = createHtmlUiElement(scene, {
      className: "game-dialogue",
      x: 8,
      y: 142,
      width: 304,
      height: 50,
    }) as HTMLDivElement;
    this.speaker = document.createElement("div");
    this.speaker.className = "game-dialogue__speaker";
    this.text = document.createElement("div");
    this.text.className = "game-dialogue__text";
    this.panel.appendChild(this.speaker);
    this.panel.appendChild(this.text);
    this.hide();
  }

  get active(): boolean {
    return !this.panel.hidden;
  }

  show(lines: readonly DialogueLine[], onDone?: () => void): void {
    this.lines = [...lines];
    this.index = 0;
    this.onDone = onDone;
    this.panel.hidden = false;
    this.renderLine();
  }

  advance(): void {
    if (!this.active) {
      return;
    }

    this.index += 1;

    if (this.index >= this.lines.length) {
      this.hide();
      this.onDone?.();
      this.onDone = undefined;
      return;
    }

    this.renderLine();
  }

  hide(): void {
    this.panel.hidden = true;
  }

  private renderLine(): void {
    const line = this.lines[this.index];
    this.speaker.textContent = line?.speaker ?? "";
    this.text.textContent = line?.text ?? "";
  }
}

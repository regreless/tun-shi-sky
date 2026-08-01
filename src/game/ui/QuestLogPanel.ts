import Phaser from "phaser";
import {
  characterEventLines,
  getChapterQuests,
  questCategoryMeta,
  questTypeMeta,
  type CharacterEventLine,
  type QuestDefinition,
} from "../data/quests";
import type { GameState } from "../state/GameState";
import { createHtmlUiElement } from "./HtmlUi";

const chapterNameById: Record<string, string> = {
  chapter_001: "桃园结义",
  chapter_002: "乡勇初成",
};

const volumeNameById: Record<string, string> = {
  chapter_001: "第一卷 · 黄巾风云",
  chapter_002: "第一卷 · 黄巾风云",
};

function chapterLabel(chapterId: string): string {
  const name = chapterNameById[chapterId];
  const volume = volumeNameById[chapterId];
  return `${volume ?? "未知卷"} · ${name ?? chapterId}`;
}

function badgeFor(quest: QuestDefinition): string {
  return questTypeMeta[quest.type].badge;
}

function attributionText(quest: QuestDefinition): string {
  const parts: string[] = [];
  if (quest.eventName) {
    parts.push(quest.eventName);
  }
  if (quest.characterNames && quest.characterNames.length > 0) {
    parts.push(quest.characterNames.join("、"));
  }
  return parts.join(" · ");
}

export class QuestLogPanel {
  private readonly element: HTMLDivElement;
  private readonly state: GameState;

  constructor(scene: Phaser.Scene, state: GameState) {
    this.state = state;
    this.element = createHtmlUiElement(scene, {
      className: "quest-log",
      x: 18,
      y: 6,
      width: 284,
      height: 188,
    }) as HTMLDivElement;
    this.hide();
  }

  get active(): boolean {
    return !this.element.hidden;
  }

  show(): void {
    this.render();
    this.element.hidden = false;
  }

  hide(): void {
    this.element.hidden = true;
  }

  toggle(): void {
    if (this.active) {
      this.hide();
    } else {
      this.show();
    }
  }

  private render(): void {
    this.element.replaceChildren();

    const header = this.makeRow("quest-log__header");
    header.textContent = "任务记录 · 章节 × 人物事件";
    this.element.appendChild(header);

    const chapterLine = this.makeRow("quest-log__chapter");
    chapterLine.textContent = chapterLabel(this.state.progress.currentChapterId);
    this.element.appendChild(chapterLine);

    this.appendSection("quest-log__section", `▸ ${questCategoryMeta.main.label}（本章）`);
    this.appendMainQuests();

    this.appendSection("quest-log__section", `▸ ${questCategoryMeta.side.label}（本章可接）`);
    this.appendSideQuests();

    this.appendSection("quest-log__section", `▸ ${questCategoryMeta.character.label}（跨卷预览）`);
    this.appendCharacterLines();

    const footer = this.makeRow("quest-log__footer");
    footer.textContent = "按 J 或 ESC 关闭";
    this.element.appendChild(footer);
  }

  private appendSection(className: string, text: string): void {
    const section = this.makeRow(className);
    section.textContent = text;
    this.element.appendChild(section);
  }

  private appendMainQuests(): void {
    const chapterId = this.state.progress.currentChapterId;
    const quests = getChapterQuests(chapterId).filter((q) => q.category === "main");
    const activeIds = this.state.quests.activeQuestIds;
    const completedIds = this.state.quests.completedQuestIds;

    quests.forEach((quest) => {
      const isActive = activeIds.includes(quest.id);
      const isCompleted = completedIds.includes(quest.id);
      const row = this.makeRow(
        `quest-log__row${isActive ? " is-active" : ""}${isCompleted ? " is-done" : ""}`,
      );
      row.appendChild(this.makeBadge(badgeFor(quest), isActive ? "is-active" : ""));

      const body = document.createElement("div");
      body.className = "quest-log__body";
      const attribution = attributionText(quest);
      body.textContent = `${isActive ? "▶ " : ""}${quest.title}${
        attribution ? ` · ${attribution}` : ""
      }`;

      row.appendChild(body);
      this.element.appendChild(row);
    });
  }

  private appendSideQuests(): void {
    const chapterId = this.state.progress.currentChapterId;
    const quests = getChapterQuests(chapterId).filter((q) => q.category === "side");
    const completedIds = this.state.quests.completedQuestIds;

    quests.forEach((quest) => {
      const isCompleted = completedIds.includes(quest.id);
      const row = this.makeRow(`quest-log__row${isCompleted ? " is-done" : ""}`);
      row.appendChild(this.makeBadge(badgeFor(quest), "is-side"));

      const body = document.createElement("div");
      body.className = "quest-log__body";
      body.textContent = `${isCompleted ? "✓ " : "○ "}${quest.title}${
        quest.rewardHint ? ` · ${quest.rewardHint}` : ""
      }`;

      row.appendChild(body);
      this.element.appendChild(row);
    });
  }

  private appendCharacterLines(): void {
    const chapterId = this.state.progress.currentChapterId;
    const characterQuests = getChapterQuests(chapterId).filter(
      (q) => q.category === "character",
    );

    characterQuests.forEach((quest) => {
      const row = this.makeRow("quest-log__row");
      row.appendChild(this.makeBadge(badgeFor(quest), "is-character"));
      const body = document.createElement("div");
      body.className = "quest-log__body";
      body.textContent = `本章人物事件：${quest.title} · ${attributionText(quest)}`;
      row.appendChild(body);
      this.element.appendChild(row);
    });

    characterEventLines.forEach((line: CharacterEventLine) => {
      const row = this.makeRow("quest-log__row is-line");
      const name = document.createElement("span");
      name.className = "quest-log__char-name";
      name.textContent = line.characterName;
      row.appendChild(name);

      const chain = document.createElement("span");
      chain.className = "quest-log__chain";
      chain.textContent = line.events
        .map((event) => {
          const inCurrentChapter = event.chapterId === chapterId;
          const mark = inCurrentChapter ? "▸" : "·";
          return `${mark}${event.eventName}${questTypeMeta[event.type].badge}`;
        })
        .join(" ");
      row.appendChild(chain);
      this.element.appendChild(row);
    });
  }

  private makeRow(className: string): HTMLDivElement {
    const row = document.createElement("div");
    row.className = `quest-log__line ${className}`.trim();
    return row;
  }

  private makeBadge(text: string, modifier: string): HTMLSpanElement {
    const badge = document.createElement("span");
    badge.className = `quest-log__badge ${modifier}`.trim();
    badge.textContent = text;
    return badge;
  }
}

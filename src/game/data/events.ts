import { dialogues } from "./dialogues";
import type { DialogueLine } from "./dialogueTypes";
import {
  advanceQuest,
  type GameState,
} from "../state/GameState";

export type StoryEvent = {
  id: string;
  dialogue: readonly DialogueLine[];
  applyToState?: (state: GameState) => void;
};

const elderFirstMeetingEvent: StoryEvent = {
  id: "event_elder_first_meeting",
  dialogue: dialogues.elderFirstMeeting,
  applyToState: (state) => {
    state.flags.metElder = true;
    state.flags.gateBattleAvailable = true;
    advanceQuest(state, "quest_001_find_elder", "quest_001_handle_raiders");
  },
};

const elderRepeatBeforeBattleEvent: StoryEvent = {
  id: "event_elder_repeat_before_battle",
  dialogue: dialogues.elderRepeatBeforeBattle,
};

const elderAfterBattleEvent: StoryEvent = {
  id: "event_elder_after_battle",
  dialogue: dialogues.elderAfterBattle,
  applyToState: (state) => {
    state.flags.reportedBackToElder = true;
    advanceQuest(state, "quest_001_report_back");
  },
};

const elderAfterReportEvent: StoryEvent = {
  id: "event_elder_after_report",
  dialogue: dialogues.elderAfterReport,
};

export function getElderEvent(state: GameState): StoryEvent {
  // 新流程中村口战胜利后会直接进入 scene_005（关羽登场），
  // 因此仅当尚未见过关羽时保留旧版“战后复命”分支（兼容旧存档）。
  if (!state.flags.metGuanyu && state.flags.firstBattleWon && !state.flags.reportedBackToElder) {
    return elderAfterBattleEvent;
  }

  if (!state.flags.metElder) {
    return elderFirstMeetingEvent;
  }

  if (!state.flags.firstBattleWon) {
    return elderRepeatBeforeBattleEvent;
  }

  return elderAfterReportEvent;
}

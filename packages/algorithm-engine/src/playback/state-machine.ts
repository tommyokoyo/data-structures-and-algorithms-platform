import { AlgorithmDomainError } from "../errors/domain-error";

export type PlaybackStatus = "idle" | "ready" | "playing" | "paused" | "completed";

export type PlaybackState = {
  status: PlaybackStatus;
  currentStep: number;
  totalSteps: number;
  speed: number;
};

export type PlaybackCommand =
  | { type: "LOAD_TRACE"; totalSteps: number }
  | { type: "PLAY" }
  | { type: "PAUSE" }
  | { type: "NEXT" }
  | { type: "PREVIOUS" }
  | { type: "SEEK"; step: number }
  | { type: "RESTART" }
  | { type: "COMPLETE" }
  | { type: "SET_SPEED"; speed: number };

export const initialPlaybackState: PlaybackState = {
  status: "idle",
  currentStep: 0,
  totalSteps: 0,
  speed: 1,
};

function ensureTrace(state: PlaybackState): void {
  if (state.status === "idle" || state.totalSteps < 1) {
    throw new AlgorithmDomainError("NO_TRACE_LOADED", "Load a trace before controlling playback.");
  }
}

function statusForStep(step: number, totalSteps: number, preferred: PlaybackStatus): PlaybackStatus {
  if (totalSteps > 0 && step >= totalSteps) {
    return "completed";
  }
  return preferred === "completed" ? "ready" : preferred;
}

export function transitionPlayback(
  state: Readonly<PlaybackState>,
  command: PlaybackCommand,
): PlaybackState {
  switch (command.type) {
    case "LOAD_TRACE": {
      if (!Number.isInteger(command.totalSteps) || command.totalSteps < 0) {
        throw new AlgorithmDomainError("INVALID_PLAYBACK_TRANSITION", "Trace step count cannot be negative.");
      }
      return {
        status: command.totalSteps === 0 ? "completed" : "ready",
        currentStep: 0,
        totalSteps: command.totalSteps,
        speed: state.speed,
      };
    }
    case "PLAY":
      ensureTrace(state);
      return state.currentStep >= state.totalSteps
        ? { ...state, status: "completed" }
        : { ...state, status: "playing" };
    case "PAUSE":
      ensureTrace(state);
      return { ...state, status: "paused" };
    case "NEXT": {
      ensureTrace(state);
      const currentStep = Math.min(state.currentStep + 1, state.totalSteps);
      return { ...state, currentStep, status: statusForStep(currentStep, state.totalSteps, state.status) };
    }
    case "PREVIOUS": {
      ensureTrace(state);
      const currentStep = Math.max(state.currentStep - 1, 0);
      const status = state.status === "playing" ? "playing" : currentStep === 0 ? "ready" : "paused";
      return { ...state, currentStep, status };
    }
    case "SEEK": {
      ensureTrace(state);
      if (!Number.isInteger(command.step) || command.step < 0 || command.step > state.totalSteps) {
        throw new AlgorithmDomainError("INVALID_PLAYBACK_TRANSITION", "Seek step is outside the trace.");
      }
      return {
        ...state,
        currentStep: command.step,
        status: statusForStep(command.step, state.totalSteps, state.status === "playing" ? "playing" : "paused"),
      };
    }
    case "RESTART":
      ensureTrace(state);
      return { ...state, currentStep: 0, status: "ready" };
    case "COMPLETE":
      ensureTrace(state);
      return { ...state, currentStep: state.totalSteps, status: "completed" };
    case "SET_SPEED":
      if (!Number.isFinite(command.speed) || command.speed <= 0) {
        throw new AlgorithmDomainError("INVALID_SPEED", "Playback speed must be greater than zero.");
      }
      return { ...state, speed: command.speed };
    default: {
      const neverCommand: never = command;
      return neverCommand;
    }
  }
}

"use client";

import {
  initialPlaybackState,
  produceSnapshots,
  transitionPlayback,
  type AlgorithmEvent,
  type AlgorithmExecutionTrace,
  type ArrayAlgorithmSnapshot,
  type PlaybackState,
  type SnapshotReducer,
} from "@alp/algorithm-engine";
import {
  createBubbleSortExecutionTrace,
  defaultSortingInput,
  deterministicSortingExamples,
  generatePredictionQuestions,
  parseNumericArrayInput,
  sortingAlgorithmRegistry,
  type NumericArrayInput,
  type PredictionQuestion,
  type MergeSortSnapshot,
  type QuickSortSnapshot,
} from "@alp/algorithms";
import { create } from "zustand";

export type PlaybackSessionState = {
  algorithmId: string;
  inputText: string;
  validationMessage: string | null;
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot | MergeSortSnapshot | QuickSortSnapshot>;
  snapshots: readonly (ArrayAlgorithmSnapshot | MergeSortSnapshot | QuickSortSnapshot)[];
  predictionQuestions: readonly PredictionQuestion[];
  guidedMode: boolean;
  activeGuidedQuestion: PredictionQuestion | null;
  selectedGuidedOptionId: string | null;
  submittedGuidedOptionId: string | null;
  answeredGuidedQuestionIds: readonly string[];
  playback: PlaybackState;
  currentSnapshot: ArrayAlgorithmSnapshot | MergeSortSnapshot | QuickSortSnapshot;
  currentEvent: AlgorithmEvent | null;
  setAlgorithmId: (algorithmId: string) => void;
  regenerate: () => void;
  setInputText: (inputText: string) => void;
  resetInput: () => void;
  useExample: () => void;
  usePreset: (input: NumericArrayInput) => void;
  setGuidedMode: (enabled: boolean) => void;
  selectGuidedOption: (optionId: string) => void;
  submitGuidedAnswer: () => void;
  skipGuidedQuestion: () => void;
  continueAfterGuidedQuestion: () => void;
  play: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
  restart: () => void;
  setSpeed: (speed: number) => void;
};

function inputToText(input: NumericArrayInput): string {
  return input.values.join(", ");
}

function executeSortingTrace(algorithmId: string, input: NumericArrayInput) {
  return sortingAlgorithmRegistry.getById(algorithmId)?.execute(input) ?? createBubbleSortExecutionTrace(input);
}

function reducerForAlgorithm(algorithmId: string) {
  return sortingAlgorithmRegistry.getById(algorithmId)?.reducer ?? sortingAlgorithmRegistry.requireById("bubble-sort").reducer;
}

function createSession(algorithmId: string, input: NumericArrayInput) {
  const trace = executeSortingTrace(algorithmId, input);
  const reducer = reducerForAlgorithm(algorithmId) as SnapshotReducer<
    ArrayAlgorithmSnapshot | MergeSortSnapshot | QuickSortSnapshot,
    AlgorithmEvent
  >;
  const snapshots = produceSnapshots(
    trace.initialSnapshot as ArrayAlgorithmSnapshot | MergeSortSnapshot | QuickSortSnapshot,
    trace.events as readonly AlgorithmEvent[],
    reducer,
  );
  const predictionQuestions = generatePredictionQuestions(trace as AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot>);
  const playback = transitionPlayback(initialPlaybackState, {
    type: "LOAD_TRACE",
    totalSteps: trace.events.length,
  });
  return { trace, snapshots, predictionQuestions, playback };
}

function deriveFrame(
  trace: AlgorithmExecutionTrace<NumericArrayInput, readonly number[], ArrayAlgorithmSnapshot | MergeSortSnapshot | QuickSortSnapshot>,
  snapshots: readonly (ArrayAlgorithmSnapshot | MergeSortSnapshot | QuickSortSnapshot)[],
  playback: PlaybackState,
) {
  const currentSnapshot = snapshots[playback.currentStep] ?? trace.finalSnapshot;
  const currentEvent = playback.currentStep === 0 ? null : trace.events[playback.currentStep - 1] ?? null;
  return { currentSnapshot, currentEvent };
}

const defaultAlgorithmId = "bubble-sort";
const initialSession = createSession(defaultAlgorithmId, defaultSortingInput);
const initialFrame = deriveFrame(initialSession.trace, initialSession.snapshots, initialSession.playback);

function resetPredictionState() {
  return {
    activeGuidedQuestion: null,
    selectedGuidedOptionId: null,
    submittedGuidedOptionId: null,
    answeredGuidedQuestionIds: [],
  };
}

function pendingGuidedQuestion(state: PlaybackSessionState): PredictionQuestion | null {
  if (!state.guidedMode || state.activeGuidedQuestion) {
    return null;
  }
  return (
    state.predictionQuestions.find(
      (question) =>
        question.triggerSequence === state.playback.currentStep &&
        !state.answeredGuidedQuestionIds.includes(question.id),
    ) ?? null
  );
}

function advanceOneStep(state: PlaybackSessionState) {
  const guidedQuestion = pendingGuidedQuestion(state);
  if (guidedQuestion) {
    const playback = state.playback.status === "playing"
      ? transitionPlayback(state.playback, { type: "PAUSE" })
      : state.playback;
    return { activeGuidedQuestion: guidedQuestion, playback };
  }
  const playback = transitionPlayback(state.playback, { type: "NEXT" });
  return { playback, ...deriveFrame(state.trace, state.snapshots, playback) };
}

export const usePlaybackStore = create<PlaybackSessionState>((set) => ({
  algorithmId: defaultAlgorithmId,
  inputText: inputToText(defaultSortingInput),
  validationMessage: null,
  guidedMode: false,
  ...resetPredictionState(),
  ...initialSession,
  ...initialFrame,
  setAlgorithmId: (algorithmId) =>
    set((state) => {
      if (state.algorithmId === algorithmId) {
        return {};
      }
      const session = createSession(algorithmId, defaultSortingInput);
      return {
        algorithmId,
        inputText: inputToText(defaultSortingInput),
        validationMessage: null,
        guidedMode: false,
        ...resetPredictionState(),
        ...session,
        ...deriveFrame(session.trace, session.snapshots, session.playback),
      };
    }),
  regenerate: () => {
    set((state) => {
      const parsed = parseNumericArrayInput(state.inputText);
      if (!parsed.ok) {
        return { validationMessage: parsed.issues[0]?.message ?? "Invalid input." };
      }
      const session = createSession(state.algorithmId, parsed.input);
      return {
        validationMessage: null,
        ...resetPredictionState(),
        ...session,
        ...deriveFrame(session.trace, session.snapshots, session.playback),
      };
    });
  },
  setInputText: (inputText) => set({ inputText }),
  resetInput: () => {
    set((state) => {
      const session = createSession(state.algorithmId, defaultSortingInput);
      return {
        inputText: inputToText(defaultSortingInput),
        validationMessage: null,
        ...resetPredictionState(),
        ...session,
        ...deriveFrame(session.trace, session.snapshots, session.playback),
      };
    });
  },
  useExample: () => {
    set((state) => {
      const currentIndex = deterministicSortingExamples.findIndex(
        (example) => inputToText(example) === state.inputText,
      );
      const nextExample =
        deterministicSortingExamples[(currentIndex + 1) % deterministicSortingExamples.length] ??
        defaultSortingInput;
      const session = createSession(state.algorithmId, nextExample);
      return {
        inputText: inputToText(nextExample),
        validationMessage: null,
        ...resetPredictionState(),
        ...session,
        ...deriveFrame(session.trace, session.snapshots, session.playback),
      };
    });
  },
  usePreset: (input) => {
    set((state) => {
      const session = createSession(state.algorithmId, input);
      return {
        inputText: inputToText(input),
        validationMessage: null,
        ...resetPredictionState(),
        ...session,
        ...deriveFrame(session.trace, session.snapshots, session.playback),
      };
    });
  },
  setGuidedMode: (enabled) =>
    set({
      guidedMode: enabled,
      activeGuidedQuestion: null,
      selectedGuidedOptionId: null,
      submittedGuidedOptionId: null,
      answeredGuidedQuestionIds: [],
    }),
  selectGuidedOption: (optionId) => set({ selectedGuidedOptionId: optionId }),
  submitGuidedAnswer: () =>
    set((state) => ({
      submittedGuidedOptionId: state.selectedGuidedOptionId,
    })),
  skipGuidedQuestion: () =>
    set((state) => ({
      activeGuidedQuestion: null,
      selectedGuidedOptionId: null,
      submittedGuidedOptionId: null,
      answeredGuidedQuestionIds: state.activeGuidedQuestion
        ? [...state.answeredGuidedQuestionIds, state.activeGuidedQuestion.id]
        : state.answeredGuidedQuestionIds,
    })),
  continueAfterGuidedQuestion: () =>
    set((state) => {
      const answeredGuidedQuestionIds = state.activeGuidedQuestion
        ? [...state.answeredGuidedQuestionIds, state.activeGuidedQuestion.id]
        : state.answeredGuidedQuestionIds;
      const baseState = {
        ...state,
        answeredGuidedQuestionIds,
        activeGuidedQuestion: null,
        selectedGuidedOptionId: null,
        submittedGuidedOptionId: null,
      };
      return {
        answeredGuidedQuestionIds,
        activeGuidedQuestion: null,
        selectedGuidedOptionId: null,
        submittedGuidedOptionId: null,
        ...advanceOneStep(baseState),
      };
    }),
  play: () =>
    set((state) => {
      const playback = transitionPlayback(state.playback, { type: "PLAY" });
      return { playback, ...deriveFrame(state.trace, state.snapshots, playback) };
    }),
  pause: () =>
    set((state) => {
      const playback = transitionPlayback(state.playback, { type: "PAUSE" });
      return { playback, ...deriveFrame(state.trace, state.snapshots, playback) };
    }),
  next: () =>
    set((state) => advanceOneStep(state)),
  previous: () =>
    set((state) => {
      const playback = transitionPlayback(state.playback, { type: "PREVIOUS" });
      return { playback, ...deriveFrame(state.trace, state.snapshots, playback) };
    }),
  restart: () =>
    set((state) => {
      const playback = transitionPlayback(state.playback, { type: "RESTART" });
      return { playback, ...resetPredictionState(), ...deriveFrame(state.trace, state.snapshots, playback) };
    }),
  setSpeed: (speed) =>
    set((state) => {
      const playback = transitionPlayback(state.playback, { type: "SET_SPEED", speed });
      return { playback, ...deriveFrame(state.trace, state.snapshots, playback) };
    }),
}));

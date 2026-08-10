export type {
  AlgorithmEducation,
  AlgorithmEvent,
  AlgorithmEventBase,
  AlgorithmEventSource,
  CompareValuesEvent,
  CopyValueEvent,
  ExecutionCompletedEvent,
  MarkRangeEvent,
  PhaseChangedEvent,
  ReadValueEvent,
  SetVariableEvent,
  SwapValuesEvent,
  WriteValueEvent,
} from "./events/types";
export type {
  CallFunctionEvent,
  CallStackCounters,
  CallStackEvent,
  CallStackExecutionCompletedEvent,
  CallStackFrame,
  CallStackFrameStatus,
  CallStackPhase,
  CallStackSnapshot,
  CheckConditionEvent,
  PopStackFrameEvent,
  PushStackFrameEvent,
  ResumeFrameEvent,
  ReturnValueEvent,
} from "./events/call-stack";
export { AlgorithmDomainError } from "./errors/domain-error";
export type { AlgorithmErrorCode } from "./errors/domain-error";
export type { AlgorithmExecutionTrace } from "./execution/trace";
export { validateEventSequence, validateTrace } from "./execution/validate-trace";
export {
  arraySnapshotReducer,
  createArraySnapshot,
  type ArrayAlgorithmSnapshot,
} from "./snapshots/array-snapshot";
export { callStackSnapshotReducer, createCallStackSnapshot } from "./snapshots/call-stack-snapshot";
export { produceSnapshots, replayAll, replayTo, snapshotAt, type SnapshotReducer } from "./snapshots/replay";
export {
  initialPlaybackState,
  transitionPlayback,
  type PlaybackCommand,
  type PlaybackState,
  type PlaybackStatus,
} from "./playback/state-machine";

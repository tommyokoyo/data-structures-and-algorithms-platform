export type AlgorithmErrorCode =
  | "DUPLICATE_EVENT_ID"
  | "EVENT_AFTER_COMPLETION"
  | "FINAL_SNAPSHOT_MISMATCH"
  | "INVALID_EVENT_INDEX"
  | "INVALID_PLAYBACK_TRANSITION"
  | "INVALID_SEQUENCE"
  | "INVALID_SPEED"
  | "NO_TRACE_LOADED"
  | "MULTIPLE_COMPLETION_EVENTS";

export class AlgorithmDomainError extends Error {
  readonly code: AlgorithmErrorCode;

  constructor(code: AlgorithmErrorCode, message: string) {
    super(message);
    this.name = "AlgorithmDomainError";
    this.code = code;
  }
}

export type AlgorithmEventSource = {
  semanticStepId?: string;
  blockId?: string;
  lineId?: string;
  line?: number;
  label?: string;
  pseudocode?: string;
};

export type AlgorithmEducation = {
  explanation?: string;
  reason?: string;
  concept?: string;
  variables?: readonly string[];
  complexity?: {
    operation: string;
    contribution: string;
  };
  prompt?: string;
};

export type AlgorithmEventBase<TType extends string> = {
  id: string;
  sequence: number;
  type: TType;
  source?: AlgorithmEventSource;
  education?: AlgorithmEducation;
};

export type CompareValuesEvent = AlgorithmEventBase<"COMPARE_VALUES"> & {
  indices: readonly [number, number];
  values: readonly [number, number];
};

export type SwapValuesEvent = AlgorithmEventBase<"SWAP_VALUES"> & {
  indices: readonly [number, number];
  valuesBefore: readonly [number, number];
  valuesAfter: readonly [number, number];
};

export type ReadValueEvent = AlgorithmEventBase<"READ_VALUE"> & {
  index: number;
  value: number;
  variable?: string;
};

export type WriteValueEvent = AlgorithmEventBase<"WRITE_VALUE"> & {
  index: number;
  previousValue: number;
  value: number;
};

export type CopyValueEvent = AlgorithmEventBase<"COPY_VALUE"> & {
  from: {
    collection: "values" | "buffer";
    index: number;
  };
  to: {
    collection: "values" | "buffer";
    index: number;
  };
  value: number;
  previousValue?: number | null | undefined;
};

export type MarkRangeEvent = AlgorithmEventBase<"MARK_RANGE"> & {
  start: number;
  end: number;
  label?: string;
  role?: string;
  frameId?: string;
  parentFrameId?: string;
  depth?: number;
};

export type SetVariableEvent = AlgorithmEventBase<"SET_VARIABLE"> & {
  name: string;
  value: number | string | boolean | null;
  frameId?: string;
};

export type PhaseChangedEvent = AlgorithmEventBase<"PHASE_CHANGED"> & {
  phase: string;
};

export type ExecutionCompletedEvent = AlgorithmEventBase<"EXECUTION_COMPLETED"> & {
  result: readonly number[];
};

export type AlgorithmEvent =
  | CompareValuesEvent
  | SwapValuesEvent
  | CopyValueEvent
  | ReadValueEvent
  | WriteValueEvent
  | MarkRangeEvent
  | SetVariableEvent
  | PhaseChangedEvent
  | ExecutionCompletedEvent;

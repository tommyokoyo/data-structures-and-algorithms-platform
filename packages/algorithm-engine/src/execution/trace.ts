import type { AlgorithmEvent } from "../events/types";

export type AlgorithmExecutionTrace<
  TInput,
  TResult,
  TSnapshot,
  TEvent = AlgorithmEvent,
> = {
  executionId: string;
  algorithmId: string;
  algorithmVersion: string;
  input: TInput;
  initialSnapshot: TSnapshot;
  events: readonly TEvent[];
  finalSnapshot: TSnapshot;
  result: TResult;
  metadata: {
    eventCount: number;
    createdAt?: string;
  };
};

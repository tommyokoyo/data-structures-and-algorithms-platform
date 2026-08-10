import { assertUnreachable } from "@alp/shared";
import type { AlgorithmEvent } from "../events/types";
import { AlgorithmDomainError } from "../errors/domain-error";

export type ArrayAlgorithmSnapshot = {
  values: readonly number[];
  variables: Readonly<Record<string, number | string | boolean | null>>;
  comparedIndices: readonly number[];
  activeIndices: readonly number[];
  swappedIndices: readonly number[];
  markedRanges: readonly {
    start: number;
    end: number;
    label?: string;
  }[];
  operationCounters: {
    comparisons: number;
    swaps: number;
    reads: number;
    writes: number;
  };
  phase: string;
  status: "idle" | "running" | "completed";
};

export function createArraySnapshot(values: readonly number[]): ArrayAlgorithmSnapshot {
  return {
    values: [...values],
    variables: {},
    comparedIndices: [],
    activeIndices: [],
    swappedIndices: [],
    markedRanges: [],
    operationCounters: {
      comparisons: 0,
      swaps: 0,
      reads: 0,
      writes: 0,
    },
    phase: "initial",
    status: "idle",
  };
}

function assertIndex(values: readonly number[], index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= values.length) {
    throw new AlgorithmDomainError("INVALID_EVENT_INDEX", `Invalid array index: ${index}.`);
  }
}

export function arraySnapshotReducer(
  snapshot: Readonly<ArrayAlgorithmSnapshot>,
  event: AlgorithmEvent,
): ArrayAlgorithmSnapshot {
  if (snapshot.status === "completed" && event.type !== "EXECUTION_COMPLETED") {
    throw new AlgorithmDomainError(
      "EVENT_AFTER_COMPLETION",
      "Cannot apply non-completion events after snapshot completion.",
    );
  }

  switch (event.type) {
    case "COMPARE_VALUES": {
      const [left, right] = event.indices;
      assertIndex(snapshot.values, left);
      assertIndex(snapshot.values, right);
      return {
        ...snapshot,
        comparedIndices: [left, right],
        activeIndices: [left, right],
        swappedIndices: [],
        operationCounters: {
          ...snapshot.operationCounters,
          comparisons: snapshot.operationCounters.comparisons + 1,
        },
        status: "running",
      };
    }
    case "SWAP_VALUES": {
      const [left, right] = event.indices;
      assertIndex(snapshot.values, left);
      assertIndex(snapshot.values, right);
      const values = [...snapshot.values];
      const leftValue = values[left];
      const rightValue = values[right];
      if (leftValue === undefined || rightValue === undefined) {
        throw new AlgorithmDomainError("INVALID_EVENT_INDEX", "Swap index resolved to no value.");
      }
      values[left] = rightValue;
      values[right] = leftValue;
      return {
        ...snapshot,
        values,
        comparedIndices: [],
        activeIndices: [left, right],
        swappedIndices: [left, right],
        operationCounters: {
          ...snapshot.operationCounters,
          swaps: snapshot.operationCounters.swaps + 1,
          writes: snapshot.operationCounters.writes + 2,
        },
        status: "running",
      };
    }
    case "READ_VALUE": {
      assertIndex(snapshot.values, event.index);
      return {
        ...snapshot,
        activeIndices: [event.index],
        swappedIndices: [],
        operationCounters: {
          ...snapshot.operationCounters,
          reads: snapshot.operationCounters.reads + 1,
        },
        status: "running",
      };
    }
    case "WRITE_VALUE": {
      assertIndex(snapshot.values, event.index);
      const values = [...snapshot.values];
      values[event.index] = event.value;
      return {
        ...snapshot,
        values,
        activeIndices: [event.index],
        swappedIndices: [],
        operationCounters: {
          ...snapshot.operationCounters,
          writes: snapshot.operationCounters.writes + 1,
        },
        status: "running",
      };
    }
    case "COPY_VALUE":
      return {
        ...snapshot,
        activeIndices: event.to.collection === "values" ? [event.to.index] : [],
        swappedIndices: [],
        operationCounters: {
          ...snapshot.operationCounters,
          writes: snapshot.operationCounters.writes + (event.to.collection === "values" ? 1 : 0),
        },
        status: "running",
      };
    case "MARK_RANGE": {
      assertIndex(snapshot.values, event.start);
      assertIndex(snapshot.values, event.end);
      if (event.end < event.start) {
        throw new AlgorithmDomainError("INVALID_EVENT_INDEX", "Marked range end precedes start.");
      }
      const range = event.label
        ? { start: event.start, end: event.end, label: event.label }
        : { start: event.start, end: event.end };
      return {
        ...snapshot,
        markedRanges: [...snapshot.markedRanges, range],
        activeIndices: [],
        comparedIndices: [],
        swappedIndices: [],
        status: "running",
      };
    }
    case "SET_VARIABLE":
      return {
        ...snapshot,
        variables: { ...snapshot.variables, [event.name]: event.value },
        swappedIndices: [],
        status: "running",
      };
    case "PHASE_CHANGED":
      return { ...snapshot, phase: event.phase, swappedIndices: [], status: "running" };
    case "EXECUTION_COMPLETED":
      return {
        ...snapshot,
        values: [...event.result],
        activeIndices: [],
        comparedIndices: [],
        swappedIndices: [],
        phase: "completed",
        status: "completed",
      };
    default:
      return assertUnreachable(event);
  }
}

import { describe, expect, it } from "vitest";
import {
  AlgorithmDomainError,
  arraySnapshotReducer,
  createArraySnapshot,
  produceSnapshots,
  replayAll,
  replayTo,
  type AlgorithmEvent,
} from "../src";

const events: AlgorithmEvent[] = [
  {
    id: "e-0",
    sequence: 0,
    type: "COMPARE_VALUES",
    indices: [0, 1],
    values: [2, 1],
  },
  {
    id: "e-1",
    sequence: 1,
    type: "SWAP_VALUES",
    indices: [0, 1],
    valuesBefore: [2, 1],
    valuesAfter: [1, 2],
  },
  {
    id: "e-2",
    sequence: 2,
    type: "EXECUTION_COMPLETED",
    result: [1, 2],
  },
];

describe("array snapshot replay", () => {
  it("replays events into the final snapshot", () => {
    const initial = createArraySnapshot([2, 1]);
    expect(replayAll(initial, events, arraySnapshotReducer).values).toEqual([1, 2]);
  });

  it("replays to a specific step", () => {
    const initial = createArraySnapshot([2, 1]);
    const snapshot = replayTo(initial, events, 2, arraySnapshotReducer);
    expect(snapshot.values).toEqual([1, 2]);
    expect(snapshot.status).toBe("running");
  });

  it("preserves previous snapshots", () => {
    const initial = createArraySnapshot([2, 1]);
    const snapshots = produceSnapshots(initial, events, arraySnapshotReducer);
    expect(snapshots[0]?.values).toEqual([2, 1]);
    expect(snapshots[1]?.values).toEqual([2, 1]);
    expect(snapshots[2]?.values).toEqual([1, 2]);
  });

  it("derives counters and swapped indices through replay", () => {
    const initial = createArraySnapshot([2, 1]);
    const afterCompare = arraySnapshotReducer(initial, events[0] as AlgorithmEvent);
    const afterSwap = arraySnapshotReducer(afterCompare, events[1] as AlgorithmEvent);
    expect(afterCompare.operationCounters.comparisons).toBe(1);
    expect(afterSwap.operationCounters.swaps).toBe(1);
    expect(afterSwap.operationCounters.writes).toBe(2);
    expect(afterSwap.swappedIndices).toEqual([0, 1]);
  });

  it("rejects invalid indexes", () => {
    const initial = createArraySnapshot([1]);
    expect(() =>
      arraySnapshotReducer(initial, {
        id: "bad",
        sequence: 0,
        type: "COMPARE_VALUES",
        indices: [0, 1],
        values: [1, 2],
      }),
    ).toThrow(AlgorithmDomainError);
  });

  it("rejects events after completion", () => {
    const completed = arraySnapshotReducer(createArraySnapshot([1]), {
      id: "done",
      sequence: 0,
      type: "EXECUTION_COMPLETED",
      result: [1],
    });
    expect(() =>
      arraySnapshotReducer(completed, {
        id: "late",
        sequence: 1,
        type: "SET_VARIABLE",
        name: "index",
        value: 0,
      }),
    ).toThrow(AlgorithmDomainError);
  });
});

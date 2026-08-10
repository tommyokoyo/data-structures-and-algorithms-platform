import { AlgorithmDomainError } from "../errors/domain-error";

export type SnapshotReducer<TSnapshot, TEvent> = (
  snapshot: Readonly<TSnapshot>,
  event: TEvent,
) => TSnapshot;

export function replayAll<TSnapshot, TEvent>(
  initialSnapshot: TSnapshot,
  events: readonly TEvent[],
  reducer: SnapshotReducer<TSnapshot, TEvent>,
): TSnapshot {
  return events.reduce<TSnapshot>((snapshot, event) => reducer(snapshot, event), initialSnapshot);
}

export function replayTo<TSnapshot, TEvent>(
  initialSnapshot: TSnapshot,
  events: readonly TEvent[],
  step: number,
  reducer: SnapshotReducer<TSnapshot, TEvent>,
): TSnapshot {
  if (!Number.isInteger(step) || step < 0 || step > events.length) {
    throw new AlgorithmDomainError("INVALID_EVENT_INDEX", `Step ${step} is outside the trace.`);
  }
  return replayAll(initialSnapshot, events.slice(0, step), reducer);
}

export function produceSnapshots<TSnapshot, TEvent>(
  initialSnapshot: TSnapshot,
  events: readonly TEvent[],
  reducer: SnapshotReducer<TSnapshot, TEvent>,
): readonly TSnapshot[] {
  const snapshots: TSnapshot[] = [initialSnapshot];
  for (const event of events) {
    const previous = snapshots[snapshots.length - 1];
    if (previous === undefined) {
      throw new AlgorithmDomainError("INVALID_EVENT_INDEX", "Snapshot history is empty.");
    }
    snapshots.push(reducer(previous, event));
  }
  return snapshots;
}

export function snapshotAt<TSnapshot, TEvent>(
  initialSnapshot: TSnapshot,
  events: readonly TEvent[],
  step: number,
  reducer: SnapshotReducer<TSnapshot, TEvent>,
): TSnapshot {
  return replayTo(initialSnapshot, events, step, reducer);
}

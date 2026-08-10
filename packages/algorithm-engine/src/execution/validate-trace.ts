import type { AlgorithmEvent } from "../events/types";
import { AlgorithmDomainError } from "../errors/domain-error";
import type { SnapshotReducer } from "../snapshots/replay";

export function validateEventSequence(events: readonly AlgorithmEvent[]): void {
  const ids = new Set<string>();
  let sawCompletion = false;

  events.forEach((event, index) => {
    if (event.sequence !== index) {
      throw new AlgorithmDomainError(
        "INVALID_SEQUENCE",
        `Expected event sequence ${index} but received ${event.sequence}.`,
      );
    }

    if (ids.has(event.id)) {
      throw new AlgorithmDomainError("DUPLICATE_EVENT_ID", `Duplicate event id: ${event.id}.`);
    }
    ids.add(event.id);

    if (sawCompletion) {
      throw new AlgorithmDomainError(
        "EVENT_AFTER_COMPLETION",
        "No events may occur after execution completion.",
      );
    }

    if (event.type === "EXECUTION_COMPLETED") {
      if (sawCompletion) {
        throw new AlgorithmDomainError(
          "MULTIPLE_COMPLETION_EVENTS",
          "Execution can complete at most once.",
        );
      }
      sawCompletion = true;
    }
  });
}

export function validateTrace<TSnapshot>(
  initialSnapshot: TSnapshot,
  events: readonly AlgorithmEvent[],
  finalSnapshot: TSnapshot,
  reducer: SnapshotReducer<TSnapshot, AlgorithmEvent>,
): void {
  validateEventSequence(events);
  const replayed = events.reduce<TSnapshot>((snapshot, event) => reducer(snapshot, event), initialSnapshot);
  if (JSON.stringify(replayed) !== JSON.stringify(finalSnapshot)) {
    throw new AlgorithmDomainError(
      "FINAL_SNAPSHOT_MISMATCH",
      "Final snapshot does not match replayed event sequence.",
    );
  }
}

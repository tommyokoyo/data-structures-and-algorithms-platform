# 0004 Immutable Snapshot Replay

## Context

Learners must be able to inspect past and future states safely.

## Decision

Snapshot reducers return new objects and replay helpers reconstruct state from initial input plus events.

## Alternatives Considered

- Mutating snapshots in place: memory efficient, but unsafe for rewind and inspection.
- Store only rendered frames: loses semantic meaning.

## Consequences

Previous snapshots remain stable and deterministic replay is straightforward.

## Future Implications

Large traces may require snapshot checkpointing or structural sharing.

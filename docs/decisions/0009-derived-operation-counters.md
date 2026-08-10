# 0009 Derived Operation Counters

## Context

Learners need to see how complexity emerges from repeated operations.

## Decision

Add operation counters to snapshots and derive them through semantic event replay.

## Alternatives Considered

- Count operations in React: duplicates domain logic and breaks replay authority.
- Store counters in algorithm-local mutable state only: loses snapshot history.

## Consequences

Counters are deterministic and available at every playback step.

## Future Implications

Additional events can extend counter semantics without changing visualizers.

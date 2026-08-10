# 0002 Semantic Event-Driven Execution

## Context

The platform must teach algorithm meaning, not just animate visual states.

## Decision

Algorithms emit typed semantic events such as comparisons, swaps, variable updates, phase changes, range marks, and completion.

## Alternatives Considered

- UI commands: fast to draw, but couples algorithms to presentation.
- Generic payloads: flexible, but weakens type safety and replay confidence.

## Consequences

Visualizers can render the same trace differently while preserving meaning.

## Future Implications

New domains should add explicit event types rather than overloading existing ones.

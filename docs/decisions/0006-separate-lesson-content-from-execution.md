# 0006 Separate Lesson Content from Execution

## Context

Sorting lessons need explanations, predictions, source text, and interview reasoning without weakening deterministic execution.

## Decision

Store lesson content as typed framework-independent data that references algorithm IDs and source IDs. Lessons do not execute algorithms or mutate snapshots.

## Alternatives Considered

- Put lesson content in React components: easy to render, but hard to test and reuse.
- Emit all lesson content from algorithms: couples execution to teaching copy.

## Consequences

Lessons can be tested independently and layered over traces.

## Future Implications

V1.2 can add richer practice flows without changing algorithm execution.

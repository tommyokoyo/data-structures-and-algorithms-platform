# 0011 Trace-Derived Practice Runtime

## Context

Static practice prompts reveal answers too early and do not adapt to custom input.

## Decision

Generate prediction questions from the current execution trace and evaluate local learner answers without mutating execution.

## Alternatives Considered

- Keep static lesson questions: simple but not active practice.
- Persist scoring: unnecessary for V1.2.

## Consequences

Practice works with custom arrays, duplicates, negative values, and early-exit traces.

## Future Implications

The runtime can be extended for more sorting algorithms and richer question types.

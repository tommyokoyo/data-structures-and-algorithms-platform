# 0003 Separate Execution from Playback

## Context

Learners need to move forward and backward without rerunning algorithms.

## Decision

Execution creates a trace once. Playback uses a pure state machine to navigate the trace.

## Alternatives Considered

- Rerun on every step: simpler, but fragile and unsuitable for future user code.
- Put playback in React only: useful for UI, but hard to test in isolation.

## Consequences

Playback transitions can be tested without a browser.

## Future Implications

Different visualizers can share playback behavior.

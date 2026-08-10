# ADR 0014: Embedded Guided Practice

## Status

Accepted.

## Context

Detached practice questions repeat ideas away from the exact visual state that makes the question meaningful. Bubble Sort already has deterministic trace replay, so practice can happen directly inside playback.

## Decision

Guided predictions are the primary practice experience. The runtime derives checkpoints from the trace and the lesson pauses before selected events. The standalone Practice section is removed from the Bubble Sort page.

## Consequences

- Learners answer questions while the relevant array state is visible.
- Checkpoint progress is session-local and resets on restart or new trace generation.
- Future sorting lessons should embed prediction checkpoints in playback rather than adding detached practice cards.

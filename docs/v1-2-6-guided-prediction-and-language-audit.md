# V1.2.6 Guided Prediction And Language Audit

## Confirmed implementation

- Guided prediction mode already pauses before a trace-derived question and keeps the visualizer as the primary learning surface.
- Restart clears guided prediction state, and new traces regenerate prediction questions from deterministic execution.
- Bubble Sort source blocks use stable `blockId` and `lineId` references, with semantic source steps layered above direct line references.
- The source viewer is read-only, highlights active semantic source lines, and keeps internal IDs hidden from learners.

## Reusable foundation

- Prediction questions are framework-independent data generated from the execution trace.
- Playback state derives the current event and snapshot from immutable replay rather than storing UI-only execution state.
- Source blocks and semantic maps live in the algorithms package, so future sorting lessons can supply their own source content.
- Current Action already resolves learner-facing event explanations through reusable presentation adapters.

## Required change

- Expand guided predictions from a small front-loaded set to up to four trace-relative checkpoints: beginning, middle A, middle B, and ending.
- Remove the detached bottom Practice section and related store state because practice now belongs inside playback.
- Extend source languages beyond pseudocode and TypeScript to include JavaScript, Python, and Java.
- Make the source viewer derive language controls from typed source metadata instead of hardcoding two options.
- Make Current Action show the selected language excerpt rather than rendering both pseudocode and TypeScript at all times.

## Potential weakness

- Very short or already sorted traces may not contain enough semantically distinct opportunities for four useful checkpoints.
- Duplicate input values require careful option generation so answer choices stay deterministic and valid.
- Events such as variable updates and phase changes may share semantic source lines with nearby algorithm steps, so source validation must focus on meaningful semantic coverage rather than one event per source line.

## Deferred concern

- There is still only one algorithm lesson, so the reusable lesson shell is proven with Bubble Sort data but not yet exercised by Selection Sort or Insertion Sort.
- Source snippets are pedagogical implementations, not executable editor content.
- Prediction progress is intentionally session-local and not persisted or scored.

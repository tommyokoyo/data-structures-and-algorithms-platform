# V1.2.6 Guided Predictions And Language Views

V1.2.6 finishes the reusable Bubble Sort lesson template before adding more algorithms. The visualizer remains the primary learning surface; predictions and source views support the learner while the array is moving.

## Embedded guided practice

Practice is embedded in execution rather than separated from it. Guided mode pauses before meaningful trace events, asks the learner to predict what will happen, shows feedback after submission, and then lets playback continue.

The detached Practice section was removed because it repeated trace-derived questions outside the moment where they are useful.

## Checkpoint distribution

The prediction runtime classifies meaningful trace opportunities from comparisons, swaps, finalized suffixes, state reasoning, and early exit events. It selects up to four deterministic checkpoints:

- beginning: prefer the first adjacent comparison
- middle A: prefer a swap decision or meaningful comparison after early setup
- middle B: prefer finalized value, sorted region, or boundary reasoning
- ending: prefer early exit or near-completion reasoning before completion

The runtime uses trace progress windows as guidance, but semantic usefulness wins over exact percentages. Very short traces use the maximum available meaningful checkpoints without duplicating an event sequence.

## Playback behavior

Guided mode pauses before the target event. A learner can answer, skip, see feedback, and continue. Completed checkpoints do not repeat during the same forward run, even if the learner steps backward. Restart clears checkpoint progress so the same checkpoints can appear again. Generating a new trace regenerates checkpoint IDs and progress.

Disabling guided mode bypasses checkpoints and clears active guided state.

## Source language contracts

Algorithm source languages are typed as:

- pseudocode
- typescript
- javascript
- python
- java

Pseudocode is ordered first and remains the default. Each language has a learner-facing label and concise description. Source blocks remain framework-independent typed data owned by the algorithms package.

## Cross-language semantic mapping

Bubble Sort maps semantic algorithm steps across every source language. A semantic step may highlight one pseudocode line, one TypeScript condition, a multi-line Python tuple swap, or the three-line Java temporary-variable swap.

Synchronization derives from the current event's semantic step, not from numeric line numbers. Switching source language does not change playback, guided progress, or the active execution step.

## Source validation

Validation checks required languages, unique block IDs, unique line IDs within blocks, valid language values, non-empty blocks, known referenced blocks and lines, required semantic steps, and semantic mappings across required languages.

## Reuse

Selection Sort and Insertion Sort can reuse this template by supplying:

- algorithm-specific semantic steps
- source blocks for the five views
- semantic source mappings
- trace-derived prediction opportunities
- learner-facing event presentation
- current-run metrics

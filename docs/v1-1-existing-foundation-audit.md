# V1.1 Existing Foundation Audit

## Confirmed Implementation

- Package boundaries exist: `apps/web`, `packages/algorithm-engine`, `packages/algorithms`, `packages/visualizer-contracts`, and `packages/shared`.
- The event union is typed and semantic: `COMPARE_VALUES`, `SWAP_VALUES`, `READ_VALUE`, `WRITE_VALUE`, `MARK_RANGE`, `SET_VARIABLE`, `PHASE_CHANGED`, and `EXECUTION_COMPLETED`.
- Trace validation checks sequence order, duplicate IDs, completion count, events after completion, and final snapshot replay equality.
- The array snapshot contains values, variables, compared indices, active indices, marked ranges, phase, and status.
- Playback is a pure engine state machine with load, play, pause, next, previous, seek, restart, complete, and speed transitions.
- Zustand is restricted to the web app and adapts trace, snapshots, playback state, and timer coordination to React.
- The bubble sort generator copies input, emits semantic events, provides explanations, validates replay, and returns a trace.
- The visualizer contract is framework-independent and describes a frame of snapshot, event, and playback state.
- The demo page consumes package exports and does not implement sorting logic inside React.
- Existing tests cover trace validation, snapshot replay, playback transitions, bubble sort behavior, web controls, and one Playwright journey.

## Potential Weakness

- Source references rely primarily on numeric line positions, which are fragile when source text changes.
- The bubble sort implementation is still named as a reference algorithm and lacks a complete algorithm definition contract.
- Sorting input validation is not yet canonical; callers pass raw arrays.
- Sorting metadata and complexity are not structured enough for a Sorting Laboratory.
- Lesson content does not yet exist as a typed framework-independent model.
- Operation counters are not part of snapshots, so comparison and swap counts cannot be replayed or inspected.
- Sorted ranges are expressed through generic `MARK_RANGE` events only; this is usable, but needs clearer sorting-domain documentation.
- The demo uses a fixed array and has no custom input validation.

## Required V1.1 Change

- Add a reusable framework-independent algorithm definition contract.
- Add typed sorting input, validation, metadata, complexity, source, lesson, and prediction models.
- Promote bubble sort into a registered sorting algorithm definition.
- Introduce stable source `blockId` and `lineId` references while retaining numeric line compatibility.
- Add derived operation counters and recently swapped indices to array snapshots.
- Add a sorting registry with duplicate-ID prevention and lookup/list behavior.
- Add `/learn/sorting` and `/learn/sorting/bubble-sort` routes.
- Add custom array controls that preserve the last valid trace when input is invalid.
- Expand unit, lesson, registry, snapshot, web, and Playwright tests around V1.1 contracts.

## Deferred Concern

- No additional sorting algorithms are implemented in V1.1.
- No animation system, CMS, persistence, authentication, scoring, AI tutoring, Monaco, React Flow, backend services, or arbitrary code execution are introduced.
- Large-trace performance remains a future concern for V1.2 and later.

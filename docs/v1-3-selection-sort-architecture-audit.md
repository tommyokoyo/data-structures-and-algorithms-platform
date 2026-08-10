# V1.3 Selection Sort Architecture Audit

## Reusable without change

- Semantic event vocabulary: `PHASE_CHANGED`, `SET_VARIABLE`, `COMPARE_VALUES`, `SWAP_VALUES`, `MARK_RANGE`, and `EXECUTION_COMPLETED` represent Selection Sort without algorithm-named events.
- Immutable array snapshots and `arraySnapshotReducer` already support distant swaps, compared indices, active indices, variables, ranges, operation counters, phase, and completion status.
- Playback state machine, trace validation, seeking, snapshot production, and source line mapping are algorithm-independent.
- Numeric input parsing, algorithm definition contracts, source representation contracts, and registry contracts remain reusable.
- The common source viewer can highlight pseudocode, TypeScript, JavaScript, Python, and Java through semantic source mappings.

## Requires generic extension

- Current-run metrics now derive expected comparisons by algorithm ID and count sorted-region passes from either `finalized suffix` or `finalized prefix`.
- Learner event presentation now branches through an adapter for Selection Sort, keeping page JSX generic while allowing algorithm-specific explanations.
- Guided prediction generation now has a Selection Sort branch that derives minimum-candidate, placement, swap, prefix, and reasoning checkpoints from the trace.
- The web lesson shell now accepts an `algorithmId` and uses lesson/registry data instead of always loading Bubble Sort.

## Bubble Sort-specific leakage

- The previous Current Action adapter narrated adjacent comparisons, sorted suffixes, swapped flags, and early exit as defaults.
- The prediction runtime only looked for adjacent comparison, sorted suffix, and early-exit opportunities.
- Metrics counted passes by `finalized suffix` and always exposed `earlyExit`.
- The sorting overview linked every registered algorithm to Bubble Sort and listed Selection Sort as unavailable.
- The lesson shell rendered Bubble Sort metadata, content, and complexity wording directly.

## Selection Sort implementation requirement

- Selection Sort needs `passIndex`, `scanIndex`, and `minimumIndex` variables in snapshots.
- It marks a growing `finalized prefix`, not a suffix.
- It compares the remembered minimum against the current scan value and only swaps after the scan finishes.
- It emits no swap when the minimum is already at the pass position.
- It uses fixed quadratic comparisons: `n(n - 1) / 2`.

## Deferred concern

- The visual state remains represented through generic snapshot fields and variable names. A future third sorting algorithm may justify a formal visual-state adapter contract if variable-name conventions become too implicit.
- Lesson shell naming still uses `ReferenceDemo` internally for compatibility with existing tests; a later cleanup can rename it to `SortingLessonShell`.

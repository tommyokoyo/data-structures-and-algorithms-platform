# 0012 Current-Run Complexity Metrics

## Context

Learners need to distinguish trace steps from algorithm operations and understand why large arrays feel slow.

## Decision

Add current-run metrics derived from traces and final snapshots, plus a simple maximum-comparison formula for bubble sort.

## Alternatives Considered

- Show only Big-O classes: correct but too abstract.
- Estimate wall-clock time: unstable and environment-dependent.

## Consequences

Learners see actual comparisons, swaps, writes, passes, early exit, and trace steps for their input.

## Future Implications

Other algorithms can add their own theoretical metrics while sharing the current-run metrics presentation shape.

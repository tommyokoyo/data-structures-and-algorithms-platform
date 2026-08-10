# V1.2.5 Synchronized Source Experience

## Visual Execution Remains Primary

The visualizer continues to be the main learning surface. Source views support the visual state by showing the algorithm logic responsible for the current trace event.

## Pseudocode By Default

Pseudocode is shown first because it explains what the algorithm means without requiring TypeScript syntax knowledge.

## Optional TypeScript

TypeScript is available through a learner-facing toggle. It shows a pedagogically faithful implementation of the same optimized Bubble Sort control flow. The execution engine may emit events around these steps, but the learner does not need to inspect instrumentation.

## Source Contracts

Algorithms expose plain typed source blocks for `pseudocode` and `typescript`. Lines use stable IDs, display numbers, text/code, indentation, and explanations. Synchronization does not depend on numeric line numbers.

## Semantic Source Mapping

Semantic source steps map one algorithm action to one or more lines in each representation. For example, `compare-adjacent-values` maps to a pseudocode comparison line and to the TypeScript condition line.

## Active-Line Derivation

The active source step derives from the current event's `semanticStepId`. Playback, next, previous, restart, completion, and guided prediction pauses therefore remain synchronized without storing active lines separately.

## Fallback Behavior

The viewer resolves source in this order:

1. Use the event semantic step.
2. Resolve that step into the selected source representation.
3. Fall back to direct event source metadata where available.
4. Show a safe "Execution state update" message when no meaningful line exists.

## Package Boundaries

The engine owns event source metadata. The algorithms package owns source blocks and semantic maps. The web app renders read-only source views and local source-mode UI state.

## Future Reuse

Selection Sort and Insertion Sort can reuse the same source block contracts, semantic mapping utilities, and source viewer by supplying their own source blocks and semantic maps.

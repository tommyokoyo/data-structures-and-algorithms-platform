# V1.1 Sorting Domain and Lesson Model

## What Changed

V1.1 promotes bubble sort from a V0 reference trace into the first typed sorting algorithm definition. The project now has sorting input validation, structured metadata, source blocks with stable line IDs, lesson content, prediction prompts, operation counters, and a sorting registry.

## Algorithm Definition Contract

The algorithm definition contract exists so the web app can compose execution, metadata, source mapping, reducer behavior, and input constraints without owning sorting logic. Definitions contain stable IDs, semantic versions, display metadata, input validation, execution, initial snapshot creation, reducer association, complexity, source blocks, and supported concepts.

## Sorting Metadata

Sorting metadata now records family, stability, in-place behavior, adaptiveness, comparison-based status, structured complexity, use cases, weaknesses, and prerequisites. Complexity is typed with supported classes such as `O(n)` and `O(n^2)` plus contextual notes.

## Lesson Architecture

Lesson content is framework-independent TypeScript data. It follows the three learning layers:

- Visual intuition: what is happening.
- Mechanical execution: how state changes.
- Interview reasoning: why this approach matters and when to recognize it.

Lessons reference algorithm IDs and source line IDs, but they do not execute algorithms or mutate snapshots.

## Prediction Architecture

Predictions are deterministic educational prompts layered over a trace. V1.1 supports triggers such as before an event type or before a sequence. Predictions do not alter execution, scoring, or persistence.

## Source Mapping

Events may now include `source.blockId` and `source.lineId`. Numeric source lines remain compatible, but stable IDs are the intended mapping path for future source displays.

## Operation Counters

Array snapshots derive `comparisons`, `swaps`, `reads`, and `writes` through replayed semantic events. React does not update counters independently.

## Registry Design

The sorting registry is framework-independent and prevents duplicate algorithm IDs. V1.1 registers only bubble sort and supports lookup, category listing, and version access.

## V1.2 Readiness

V1.2 can focus on the complete Bubble Sort Learning Experience: richer visual states, learner pauses, stronger practice flows, and refined source/trace navigation. The underlying execution, lesson, and registry contracts are now in place.

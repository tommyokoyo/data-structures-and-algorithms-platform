# V1.2 Bubble Sort Learning Experience

## Observed UX Issues

The V1.1 page proved the contracts but still exposed raw event enums, raw source IDs, anchor-style tabs, static practice answers, and a thin complexity explanation. V1.2 turns the page into a guided lesson that prioritizes array state, current action, playback, code mapping, metrics, and active practice.

## Section Navigation Decision

The decorative section tabs were removed. The page now uses a guided vertical structure:

- Try it
- Current execution
- Current action
- Algorithm state
- Current code step
- Why it works
- Complexity
- Common mistakes
- Practice

This reduces navigation noise and keeps the visual learning task primary.

## Event Presentation Mapping

Internal events remain semantic engine contracts. A presentation adapter maps them to learner-facing actions such as "Comparing adjacent values", "Swapping values", "Updating algorithm state", "Marking finalized values", and "Sorting complete". Contextual `SET_VARIABLE` events now become phrases such as "A swap occurred in this pass."

## Source Presentation Mapping

Events still carry stable `blockId` and `lineId`, but the learner interface uses them only for lookup. The page displays the matching source line, line number, and explanation rather than raw identifiers.

## Trace-Step Semantics

The UI now says "Trace step" instead of "Step". A note explains that trace steps include comparisons, swaps, variable updates, range markings, phase changes, and completion events. Trace steps are not the same as comparison count.

## Complexity Explanation

The complexity section explains that bubble sort compares adjacent values across shrinking regions:

```text
(n - 1) + (n - 2) + ... + 1 = n(n - 1) / 2
```

It includes concrete examples: 10 values can require 45 comparisons, 20 can require 190, 100 can require 4,950, and 1,000 can require 499,500.

## Current-Run Metrics

The current-run panel derives array length, maximum comparisons, actual comparisons, swaps, writes, completed passes, early exit, and trace steps from the trace and final snapshot.

## Prediction Runtime

Prediction questions are generated from the current trace. The runtime locates comparison, swap, finalized-region, and early-exit opportunities, creates answer options, identifies the correct option, and evaluates answers without mutating algorithm execution.

## Guided Prediction Mode

Guided prediction mode pauses before selected trace events. Learners can answer, skip, or continue. Restart clears prediction progress, and normal playback remains available when guided mode is off.

## Responsive Design

The layout stacks on narrow screens, controls wrap, array cells stay fixed-size, source code scrolls internally, and counters collapse into compact grids.

## Accessibility

The page uses semantic buttons and inputs, visible focus styles, learner-facing status text, `aria-live` on the current-action panel outside autoplay, keyboard-operable practice answers, and non-color labels for array cell states.

## Reuse Strategy

Future selection sort and insertion sort pages can reuse the event presentation contract, source lookup, current-run metrics shape, practice runtime pattern, and guided pause state model while supplying algorithm-specific trace definitions.

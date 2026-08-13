# V1.9.1 Introduction to Algorithms

## Product reason

V1.9.1 adds a clear first lesson for new learners. The platform already has rich algorithm visualizers, but learners may arrive before they know what an algorithm is, what a data structure is, why complexity matters, or how to use trace playback actively.

## Navigation decision

The learning catalog now includes a `Start Here` group with one available item: `Introduction`. The route is `/learn/introduction`, and the page title is `Introduction to Algorithms`.

The sidebar label stays short because navigation works best as a scannable table of contents. The full educational title appears on the page.

## Page structure

The page is an orientation lesson rather than documentation. It introduces algorithms through intuition first, then formal language, then examples, then the platform learning model.

Major sections include algorithm definitions, maximum-value tracing, same-problem/different-algorithms, data structures, correctness versus efficiency, Big O intuition, platform usage, source views, trace semantics, visual states, the learning path, and a Bubble Sort CTA.

## Maximum-value example

The introductory interaction walks through finding the maximum value in `4, 9, 2, 7`.

It shows the current value, best value seen so far, comparison, and decision. The deterministic path is:

- initial maximum = 4
- 9 replaces 4
- 2 does not replace 9
- 7 does not replace 9
- result = 9

This is implemented as a lightweight local interaction, not as a full semantic trace.

## Data-structure introduction

The page defines a data structure as a way of organizing and relating data so certain operations become easier or more efficient. It introduces arrays, stacks, queues, heaps, trees, and graphs without implementation details.

It also pairs structures with algorithms, such as sorted arrays with Binary Search, graphs with shortest-path algorithms, heaps with priority operations, and trees with traversal.

## Big O scope

The page intentionally keeps Big O introductory. It distinguishes time and space complexity, explains that complexity describes growth rather than seconds, and introduces only `O(1)`, `O(log n)`, `O(n)`, `O(n log n)`, and `O(n^2)`.

The growth table is labeled as proportional intuition, not exact operation counts.

## Platform teaching model

Introduction explains the platform layers: visual intuition, mechanical execution, code connection, prediction, complexity, and interview reasoning.

It also teaches learners to start with small inputs, step manually, read Current Action, answer prediction pauses, compare source views, inspect metrics, try different input shapes, and restart for better prediction.

## Learning-path integration

Introduction is the first available progression item. Bubble Sort is the next lesson, and Bubble Sort now points back to Introduction as previous.

The page displays the current available sequence and marks Heap Sort as upcoming without linking to an unavailable route.

## Responsive and accessibility verification

The implementation uses proper headings, semantic navigation links, descriptive CTA labels, keyboard-accessible buttons for the maximum demo, text labels for active and best values, textual complexity values, textual visual-state explanations, and an unavailable Heap Sort card rather than an active link.

Mobile layouts use wrapping grids and constrained tables. The existing drawer continues to provide grouped navigation.

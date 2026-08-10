# V1.2 Existing Page Audit

## Component Structure

- `apps/web/features/reference-demo/reference-demo.tsx` contains both the sorting index and bubble sort lesson page.
- `apps/web/stores/playback-store.ts` owns browser session state: input text, trace, snapshots, playback state, and current event/snapshot.
- Algorithm execution, replay, lesson content, and metadata still come from framework-independent packages.

## Duplicated Content

- The page repeats adjacent-swap and finalized-suffix explanations in current event, overview, complexity, and practice areas.
- The practice section repeats lesson prediction explanations immediately, so it does not function as active recall.

## Tab Behavior

- `Overview`, `Visualizer`, `How it works`, `Complexity`, `Common mistakes`, and `Practice` are anchor links.
- They do not change activity mode or reduce cognitive load.
- V1.2 should remove this decorative navigation and use a guided vertical lesson structure.

## Event Rendering

- The Current Event panel displays raw event types such as `COMPARE_VALUES` and `SET_VARIABLE`.
- These enum values are correct internal contracts but are not learner-facing language.
- A presentation adapter is needed for event title, summary, code mapping, and why-it-matters copy.

## Source Rendering

- The page exposes `source.lineId` directly through `source-highlight`.
- Stable source IDs should remain lookup keys only.
- Learners should see the active line label, code, and explanation instead of internal IDs.

## Practice Behavior

- Practice cards show prompts and explanations at the same time.
- There is no unanswered, selected, submitted, correct, incorrect, reveal, next, or restart state.
- Questions are static lesson definitions rather than instances bound to the current trace.

## Complexity Display

- Complexity only lists asymptotic classes.
- It does not explain quadratic growth, current-run metrics, or why trace steps differ from comparisons.
- Large valid inputs do not receive guidance about trace size.

## Responsive Risks

- The page uses responsive grids and wrapping controls, which is a good start.
- Source code lines can still be wide on small screens and need internal horizontal scrolling.
- Equal visual weight across panels makes it harder to identify the primary learning task on narrow screens.

## Accessibility Concerns

- Buttons and input are semantic.
- Playback status is raw lowercase engine state.
- Current event changes are not announced in a learner-friendly way.
- Array state relies heavily on color and border styling without consistent text labels.
- Practice answers are not keyboard-submittable because practice is not interactive yet.

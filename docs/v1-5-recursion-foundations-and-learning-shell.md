# V1.5: Recursion Foundations and Learning Shell

V1.5 introduces grouped learning navigation, a floating appearance control, and a recursion foundations lesson that prepares learners and architecture for Merge Sort.

## Grouped learning catalog

`packages/algorithms/src/learning/catalog.ts` owns cross-topic navigation metadata. Sorting entries are derived from `sortingAlgorithmRegistry`; Recursion is registered as a Fundamentals concept. The sidebar grouping order is separate from learning progression order:

`Bubble Sort -> Selection Sort -> Insertion Sort -> Recursion`

## Sidebar architecture

`apps/web/features/learning/learning-shell.tsx` renders the persistent desktop sidebar and mobile drawer. It uses semantic `nav`, group headings, `aria-current="page"`, a non-color active marker, and catalog-derived links. Sorting pages and the recursion page share the shell.

Desktop uses a sticky 14-16rem sidebar with independent scroll. Mobile replaces the sidebar with a left drawer that closes on Escape, closes after navigation, traps Tab within the drawer, and restores focus to the trigger.

## Theme control

`ThemeControl` is no longer in the header. It is rendered globally after page content and fixed to the bottom-left viewport edge. The visible trigger uses currentColor SVG icons for system, light, and dark. The menu exposes all three choices as `menuitemradio` items, closes on Escape and outside click, and continues using the existing provider/localStorage persistence.

## Recursion event semantics

The engine now supports generic trace events and a reusable call-stack model:

- `CALL_FUNCTION`
- `PUSH_STACK_FRAME`
- `CHECK_CONDITION`
- `RETURN_VALUE`
- `RESUME_FRAME`
- `POP_STACK_FRAME`
- `EXECUTION_COMPLETED`

Each `CallStackFrame` stores a deterministic ID, function name, depth, status, parameters, locals, optional return value, and optional caller frame ID. Snapshots expose active frame, current input, current depth, call stack, maximum depth, phase, returned value, pending operation, and counters.

## Recursion lesson

`/learn/fundamentals/recursion` teaches factorial first, with `n` limited to 0 through 8 for readable traces. The visualizer distinguishes descending calls from returning results with phase labels, active/waiting/returning badges, current action text, and stack-frame cards. The lesson also covers countdown recursion, base-case termination, stack overflow, iteration comparison, common mistakes, and future Merge Sort readiness.

## Source and predictions

The lesson provides synchronized Pseudocode, TypeScript, JavaScript, Python, and Java source blocks. Semantic steps map across all languages. Guided predictions are generated from the factorial trace and cover beginning, middle, and ending checkpoints.

## Complexity and stack space

Factorial recursion is documented as `O(n)` time and `O(n)` auxiliary stack space. The lesson clarifies that recursion is a control-flow technique and that different recursive algorithms, including Merge Sort, have different call structures and complexity.

## Verification

Focused tests cover the learning catalog, factorial trace generation, counters, source mappings, predictions, grouped navigation, recursion rendering, input validation, and theme state preservation.

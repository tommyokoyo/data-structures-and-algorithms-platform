# V1.2.5 Existing Source Experience Audit

## Confirmed Implementation

- Bubble Sort exposes two source blocks: pseudocode and TypeScript.
- Source lines already have stable line IDs, display line numbers, code text, indentation, and optional explanations.
- Events carry stable `blockId` and `lineId` references.
- The current action panel resolves source metadata into learner-facing code text.
- The page highlights an active pseudocode line during playback.

## Reusable Foundation

- Source blocks are plain typed data in `packages/algorithms`.
- Source rendering is read-only and remains in the web package.
- Algorithm execution and replay are independent from React.
- Stable source IDs already avoid numeric-line coupling for the current pseudocode view.

## Required Change

- Add semantic source steps that map one algorithm action to one or more lines in each representation.
- Stop assuming the active source block is always pseudocode.
- Add a reusable source viewer with a Pseudocode/TypeScript toggle.
- Keep pseudocode visible by default and preserve playback state when switching views.
- Make Current Action show concise current pseudocode and TypeScript context without duplicating the full source panel.

## Potential Weakness

- Existing TypeScript source is pedagogical, but some lines are too compressed to show the multi-line loop and swap behavior clearly.
- Events currently reference only one source line, so TypeScript highlighting needs an additional semantic mapping layer.

## Deferred Concern

- No Monaco/editor experience, user code execution, additional programming languages, debugger features, or new sorting algorithms are introduced in V1.2.5.

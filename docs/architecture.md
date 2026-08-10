# Architecture

## Package Boundaries

```text
apps/web
    renders React UI and owns browser session coordination

packages/algorithms
    implements deterministic algorithms, algorithm definitions, sorting contracts, registry, and lesson data

packages/algorithm-engine
    defines events, validates traces, replays snapshots, and controls playback state

packages/visualizer-contracts
    describes renderer-facing frame contracts

packages/shared
    provides small framework-free utilities
```

## Dependency Direction

```mermaid
flowchart TD
  web["apps/web"] --> algorithms["packages/algorithms"]
  web --> engine["packages/algorithm-engine"]
  web --> contracts["packages/visualizer-contracts"]
  algorithms --> engine
  algorithms --> shared["packages/shared"]
  engine --> shared
  contracts --> engine
```

## Execution Lifecycle

```text
Algorithm implementation
        ↓
Semantic event stream
        ↓
Execution trace
        ↓
Snapshot reducer
        ↓
Immutable snapshots
        ↓
Playback controller
        ↓
Visualizer
```

An algorithm copies validated input, emits ordered semantic events, and returns a result. The engine validates event identity, sequence ordering, completion ordering, and replay consistency.

## Event Flow

Events describe meaning rather than presentation. A `COMPARE_VALUES` event says which indices and values are compared. It does not say what color a cell should be. Events may carry stable source references through `blockId` and `lineId`.

Future graph, recursion, queue, stack, pointer, and tree events should be added as new explicit discriminated union members. Existing event semantics should not be repurposed.

## Snapshot Reconstruction

Snapshot reducers are pure functions. Applying an event returns a new snapshot and leaves previous snapshots unchanged. Replay helpers can reconstruct every step, replay to a step, or retrieve a snapshot at a step. Array snapshots now derive operation counters and recently swapped indices from semantic events.

## Playback Lifecycle

Execution answers what happened. Playback answers which event is being viewed. The engine exposes a pure state machine with `LOAD_TRACE`, `PLAY`, `PAUSE`, `NEXT`, `PREVIOUS`, `SEEK`, `RESTART`, `COMPLETE`, and `SET_SPEED`.

Browser timers may dispatch playback commands, but timers never live in the engine.

## Browser State Ownership

Zustand is restricted to `apps/web` session concerns: active trace, playback state, selected speed, current snapshot, and timer coordination. It adapts engine primitives to React and does not implement algorithms or replay rules.

## Forbidden Dependencies

```text
packages/algorithms
    may depend on:
        algorithm-engine contracts
        shared types/utilities

packages/algorithms
    must not depend on:
        React
        Next.js
        Zustand
        browser APIs
        visualizer components
```

The same framework-free rule applies to `packages/algorithm-engine`.

## Extension Strategy

V1 should add sorting-specific visualizers and algorithms by emitting semantic events into the existing trace model. New event types should be explicit, typed, and educationally meaningful. Visual mapping belongs in visualizer packages or app features.

Lessons are typed educational content layered over traces. They may reference source IDs, concepts, predictions, and complexity, but they must not execute algorithms or mutate snapshots.

V1.2 adds learner-facing presentation adapters around the semantic contracts. Event presentation, source lookup, current-run metrics, and prediction generation live outside React where they can be tested and reused by future sorting lessons.

V1.2.5 adds synchronized source representations. Events expose a stable semantic step ID, algorithms provide pseudocode and TypeScript source blocks plus cross-representation mappings, and the web app renders a read-only source viewer with synchronized highlighting.

V1.2.6 embeds practice into playback through trace-relative guided prediction checkpoints. It also expands source representations to pseudocode, TypeScript, JavaScript, Python, and Java. The lesson shell derives active source lines from semantic steps, so switching languages preserves playback position and prediction progress.

## Testing Strategy

- Algorithm tests prove deterministic results and event ordering.
- Engine tests prove trace validation, snapshot immutability, replay, and playback transitions.
- Web tests prove controls adapt to engine commands.
- Playwright proves a minimal learner journey through the demo.

## Known Future Challenges

- Richer event vocabularies for pointers, recursion frames, heap memory, and graphs.
- Efficient snapshot storage for long traces.
- Source mapping across multiple languages.
- Safe sandboxing for user-written code in V6.
- Lesson authoring without weakening deterministic replay.

# Algorithm Learning Platform

An interactive computer-science learning platform foundation for data structures and algorithms.

V0 proves the core invariant: algorithms emit semantic events, the engine validates and replays those events into immutable snapshots, and the web app renders playback without algorithms knowing about UI.

## Workspace

- `apps/web`: Next.js App Router demo and browser playback adapter.
- `packages/algorithm-engine`: event contracts, trace validation, snapshot replay, and playback state machine.
- `packages/algorithms`: framework-independent sorting contracts, registry, lessons, and bubble sort algorithm definition.
- `packages/visualizer-contracts`: renderer-facing snapshot contracts.
- `packages/shared`: shared TypeScript utilities.

## Setup

```text
pnpm install
pnpm dev
```

## Commands

```text
pnpm build
pnpm typecheck
pnpm lint
pnpm test
pnpm test:unit
pnpm test:e2e
pnpm format
```

## Current V0 Status

The repository contains the V1.2 foundation: V0 execution/replay/playback contracts, V1.1 sorting-domain contracts, and a complete Bubble Sort learning experience with learner-facing event presentation, current-run metrics, trace-derived practice, guided prediction pauses, and `/learn/sorting` routes.

## Next Phase

V1.3 can use Bubble Sort as the product template for Selection Sort and Insertion Sort.

## Contribution Rules

Algorithms must remain deterministic and framework-independent. Browser session state belongs in the web app. Reducers and playback transitions belong in `packages/algorithm-engine`.

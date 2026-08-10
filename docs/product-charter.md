# Product Charter

## Learning Problem

Learners often see algorithm code and finished answers without seeing the chain of decisions between them. Animation alone can show motion, but it rarely explains why an algorithm reads, compares, swaps, marks, or stops.

## Why Code-Only Platforms Are Insufficient

Code-only platforms reward producing a solution, not understanding the execution model. Learners need to connect source lines to state changes, compare repeated operations, and recognize patterns under interview pressure.

## Target Learner

The initial audience is a learner preparing for data structures and algorithms coursework or technical interviews who knows basic programming syntax and wants stronger execution reasoning.

## Platform Promise

The platform will make algorithms inspectable: every meaningful operation can be replayed, explained, connected to source code, and mapped to the data structures that support it.

## Learning Layers

### Visual intuition

What is happening?

### Mechanical execution

How is state changing?

### Interview reasoning

Why is this approach chosen, and when should it be recognized?

## Roadmap

- V0: Foundation
- V1: Sorting Laboratory
- V2: Data Structure Laboratory
- V3: Graph Laboratory
- V4: Interview Patterns
- V5: Learning Platform
- V6: User-Written Code and Sandboxed Execution

## V0 Includes

- Next.js application shell.
- pnpm workspace monorepo.
- Framework-independent algorithm packages.
- Canonical semantic event model.
- Deterministic trace validation.
- Immutable snapshot replay.
- Pure playback state machine.
- Minimal bubble sort reference algorithm.
- Basic browser demonstration.
- Unit, web, and end-to-end test coverage.

## V1.1 Adds

- Canonical sorting input and metadata contracts.
- A reusable algorithm-definition contract.
- Source and pseudocode mapping with stable line IDs.
- Lesson content, prediction prompts, and complexity explanations.
- Derived operation counters in replayed snapshots.
- A typed sorting registry with bubble sort as the first registered algorithm.
- Sorting laboratory routes for the index and bubble sort lesson.

## V0 Excludes

V0 intentionally excludes the complete sorting curriculum, polished animation system, graph visualizer, lesson authoring UI, authentication, learner accounts, progress persistence, database schema, code editor, user code execution, AI tutoring, multiplayer or competition features, gamification, production analytics, complex design system, mobile application, and backend microservices.

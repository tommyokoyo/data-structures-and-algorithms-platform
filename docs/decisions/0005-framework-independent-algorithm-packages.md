# 0005 Framework-Independent Algorithm Packages

## Context

Algorithm implementations should be reusable outside a specific UI.

## Decision

Algorithm and engine packages must not depend on React, Next.js, Zustand, DOM APIs, CSS, or visual components.

## Alternatives Considered

- Implement algorithms inside React features: quick demo, but poor long-term separation.
- Put algorithms in Zustand: convenient state access, but mixes execution with browser session state.

## Consequences

Algorithms are deterministic, testable, and portable.

## Future Implications

V6 sandboxed execution can target the same semantic trace contract.

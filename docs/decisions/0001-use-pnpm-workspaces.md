# 0001 Use pnpm Workspaces

## Context

The project needs a Next.js app plus framework-independent packages with clear dependency boundaries.

## Decision

Use pnpm workspaces with `apps/*` and `packages/*`.

## Alternatives Considered

- Single package: simpler initially, but weak package boundaries.
- npm workspaces: workable, but pnpm provides stricter linking and efficient installs.

## Consequences

Package boundaries are explicit and local packages can be tested independently.

## Future Implications

V1 can add new algorithm and visualizer packages without changing the app structure.

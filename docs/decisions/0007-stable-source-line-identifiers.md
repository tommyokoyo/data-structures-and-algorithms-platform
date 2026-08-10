# 0007 Stable Source Line Identifiers

## Context

Numeric source line positions change as code and pseudocode evolve.

## Decision

Add stable `blockId` and `lineId` references to event source metadata while retaining numeric lines for compatibility.

## Alternatives Considered

- Use numeric line numbers only: simple, but fragile.
- Use rendered DOM IDs: couples engine events to UI.

## Consequences

Events can highlight source consistently across source text edits.

## Future Implications

Future algorithms should emit stable source IDs from the start.

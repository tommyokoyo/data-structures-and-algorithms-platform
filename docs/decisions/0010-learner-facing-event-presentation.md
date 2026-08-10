# 0010 Learner-Facing Event Presentation

## Context

Semantic event enums are correct internal contracts but confusing learner-facing labels.

## Decision

Add a presentation adapter that maps engine events to learner-friendly titles, summaries, source lines, and why-it-matters explanations.

## Alternatives Considered

- Render raw enums: accurate but poor UX.
- Rename engine events to prose: weakens the stable contract.

## Consequences

The engine remains semantic and reusable while the UI speaks learner language.

## Future Implications

Other algorithms can add contextual presentation without changing event semantics.

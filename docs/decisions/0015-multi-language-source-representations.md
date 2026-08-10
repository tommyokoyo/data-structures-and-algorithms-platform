# ADR 0015: Multi-Language Source Representations

## Status

Accepted.

## Context

Learners need to connect the same algorithmic idea to pseudocode and real implementations across common languages. Numeric source-line coupling is fragile because each language expresses a semantic step differently.

## Decision

Algorithms expose typed source blocks for pseudocode, TypeScript, JavaScript, Python, and Java. Semantic step IDs map execution events to one or more lines in each language.

## Consequences

- Pseudocode remains the default conceptual view.
- Language switching preserves playback and guided prediction progress.
- Source snippets stay read-only and live in the algorithms package, outside React.
- Future algorithms must supply source blocks and semantic mappings for the required languages.

# 0013 Multi-Representation Algorithm Source

## Context

Learners need to connect visual execution to both language-independent pseudocode and real TypeScript.

## Decision

Use stable semantic step IDs that map to source lines in multiple representations instead of coupling playback to numeric line positions.

## Alternatives Considered

- Direct numeric line mapping: fragile when source text changes.
- Only pseudocode: clear, but does not bridge to real implementation.
- Editable code editor: out of scope and distracting for V1.2.5.

## Consequences

Playback can highlight pseudocode and TypeScript without changing algorithm execution. A semantic step may map to one line in pseudocode and multiple lines in TypeScript.

## Future Implications

Future sorting algorithms should define semantic source maps alongside source blocks from the start.

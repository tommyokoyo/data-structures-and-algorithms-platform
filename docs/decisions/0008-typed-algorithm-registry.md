# 0008 Typed Algorithm Registry

## Context

The Sorting Laboratory needs canonical algorithm lookup and metadata access outside React.

## Decision

Create a framework-independent typed registry with duplicate-ID prevention, lookup, category listing, and version access.

## Alternatives Considered

- Let the web app own the list: convenient, but not canonical.
- Use dynamic CMS content: premature for V1.1.

## Consequences

Algorithms remain discoverable and testable outside the web app.

## Future Implications

The registry can support lazy loading when more algorithms are added.

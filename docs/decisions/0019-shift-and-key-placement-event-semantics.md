# 0019 Shift and Key Placement Event Semantics

Status: Accepted

Insertion Sort shifts are represented as `WRITE_VALUE` events, not swaps. The key is read and stored in local variable state, larger values shift right through single writes, and the saved key is written into the insertion position only when it moves. This keeps replay, counters, and learner presentation faithful to the standard insertion-sort implementation.

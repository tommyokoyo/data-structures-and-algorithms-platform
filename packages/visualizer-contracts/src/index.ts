import type { AlgorithmEvent, ArrayAlgorithmSnapshot, PlaybackState } from "@alp/algorithm-engine";

export type ArrayVisualizerFrame = {
  snapshot: ArrayAlgorithmSnapshot;
  event: AlgorithmEvent | null;
  playback: PlaybackState;
};

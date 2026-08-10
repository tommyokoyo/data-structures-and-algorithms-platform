export type AlgorithmNavigationItem = {
  id: string;
  title: string;
  href: string;
};

export type AlgorithmLessonNavigation = {
  current: AlgorithmNavigationItem;
  previous?: AlgorithmNavigationItem;
  next?: AlgorithmNavigationItem;
  siblings: readonly AlgorithmNavigationItem[];
};

export function createAlgorithmLessonNavigation(
  algorithms: readonly { id: string; name: string }[],
  currentAlgorithmId: string,
  hrefForAlgorithm: (algorithmId: string) => string,
): AlgorithmLessonNavigation {
  const siblings = algorithms.map((algorithm) => ({
    id: algorithm.id,
    title: algorithm.name,
    href: hrefForAlgorithm(algorithm.id),
  }));
  const currentIndex = siblings.findIndex((item) => item.id === currentAlgorithmId);
  const current = siblings[currentIndex] ?? siblings[0];
  if (!current) {
    throw new Error("Algorithm lesson navigation requires at least one algorithm.");
  }
  return {
    current,
    ...(currentIndex > 0 ? { previous: siblings[currentIndex - 1] } : {}),
    ...(currentIndex >= 0 && currentIndex < siblings.length - 1 ? { next: siblings[currentIndex + 1] } : {}),
    siblings,
  };
}

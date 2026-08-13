import { sortingAlgorithmRegistry } from "../sorting/registry";

export type LearningContentType = "concept" | "algorithm" | "data-structure" | "laboratory";
export type LearningStatus = "available" | "coming-soon";

export type LearningCatalogEntry = {
  id: string;
  type: LearningContentType;
  groupId: string;
  title: string;
  slug: string;
  href: string;
  description: string;
  order: number;
  progressionOrder: number;
  status: LearningStatus;
};

export type LearningNavigationItem = {
  id: string;
  title: string;
  href: string;
  description?: string;
  status?: LearningStatus;
};

export type LearningNavigationGroup = {
  id: string;
  title: string;
  items: readonly LearningNavigationItem[];
};

const learningGroups = [
  { id: "start-here", title: "Start Here", order: 0 },
  { id: "fundamentals", title: "Fundamentals", order: 10 },
  { id: "data-structures", title: "Data Structures", order: 20 },
  { id: "sorting", title: "Sorting", order: 30 },
] as const;

const sortingEntries = sortingAlgorithmRegistry.listByCategory("sorting").map((algorithm, index) => ({
  id: algorithm.id,
  type: "algorithm" as const,
  groupId: "sorting",
  title: algorithm.name,
  slug: algorithm.id,
  href: `/learn/sorting/${algorithm.id}`,
  description: algorithm.description,
  order: index + 1,
  progressionOrder: algorithm.id === "merge-sort" ? 5 : algorithm.id === "quick-sort" ? 7 : index + 1,
  status: "available" as const,
}));

export const learningCatalogEntries: readonly LearningCatalogEntry[] = [
  {
    id: "introduction",
    type: "concept",
    groupId: "start-here",
    title: "Introduction",
    slug: "introduction",
    href: "/learn/introduction",
    description: "Build the first mental model for algorithms, data structures, complexity, and active learning.",
    order: 1,
    progressionOrder: 0,
    status: "available",
  },
  ...sortingEntries,
  {
    id: "sorting-comparison",
    type: "laboratory",
    groupId: "sorting",
    title: "Compare Algorithms",
    slug: "compare",
    href: "/learn/sorting/compare",
    description: "Run several sorting algorithms against the same input and compare their actual behavior.",
    order: sortingEntries.length + 1,
    progressionOrder: 8,
    status: "available",
  },
  {
    id: "heap-foundations",
    type: "data-structure",
    groupId: "data-structures",
    title: "Heap Foundations",
    slug: "heaps",
    href: "/learn/data-structures/heaps",
    description: "Understand how complete binary trees support efficient priority-based insertion and removal.",
    order: 1,
    progressionOrder: 9,
    status: "available",
  },
  {
    id: "recursion",
    type: "concept",
    groupId: "fundamentals",
    title: "Recursion Foundations",
    slug: "recursion",
    href: "/learn/fundamentals/recursion",
    description: "Understand how a function solves a problem by calling itself with a smaller input.",
    order: 1,
    progressionOrder: 4,
    status: "available",
  },
];

export const learningNavigationGroups: readonly LearningNavigationGroup[] = learningGroups
  .map((group) => ({
    id: group.id,
    title: group.title,
    items: learningCatalogEntries
      .filter((entry) => entry.groupId === group.id)
      .sort((left, right) => left.order - right.order)
      .map((entry) => ({
        id: entry.id,
        title: entry.title,
        href: entry.href,
        description: entry.description,
        status: entry.status,
      })),
  }))
  .filter((group) => group.items.length > 0);

export type LearningProgression = {
  current: LearningNavigationItem;
  previous?: LearningNavigationItem;
  next?: LearningNavigationItem;
};

export function getLearningCatalogEntryByHref(href: string): LearningCatalogEntry | undefined {
  return learningCatalogEntries.find((entry) => entry.href === href);
}

export function getLearningCatalogEntryById(id: string): LearningCatalogEntry | undefined {
  return learningCatalogEntries.find((entry) => entry.id === id);
}

export function createLearningProgression(currentId: string): LearningProgression {
  const ordered = [...learningCatalogEntries]
    .filter((entry) => entry.status === "available")
    .sort((left, right) => left.progressionOrder - right.progressionOrder)
    .map((entry) => ({
      id: entry.id,
      title: entry.title,
      href: entry.href,
      description: entry.description,
      status: entry.status,
    }));
  const currentIndex = ordered.findIndex((item) => item.id === currentId);
  const current = ordered[currentIndex] ?? ordered[0];
  if (!current) {
    throw new Error("Learning progression requires at least one item.");
  }
  return {
    current,
    ...(currentIndex > 0 ? { previous: ordered[currentIndex - 1] } : {}),
    ...(currentIndex >= 0 && currentIndex < ordered.length - 1 ? { next: ordered[currentIndex + 1] } : {}),
  };
}

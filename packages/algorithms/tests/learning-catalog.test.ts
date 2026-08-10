import { describe, expect, it } from "vitest";
import { createLearningProgression, learningNavigationGroups } from "../src";

describe("learning catalog", () => {
  it("groups recursion under Fundamentals and sorting algorithms under Sorting", () => {
    const fundamentals = learningNavigationGroups.find((group) => group.id === "fundamentals");
    const sorting = learningNavigationGroups.find((group) => group.id === "sorting");

    expect(fundamentals?.items.map((item) => item.title)).toEqual(["Recursion Foundations"]);
    expect(sorting?.items.map((item) => item.title)).toEqual([
      "Bubble Sort",
      "Selection Sort",
      "Insertion Sort",
      "Merge Sort",
      "Quick Sort",
      "Compare Algorithms",
    ]);
    expect(learningNavigationGroups.find((group) => group.id === "data-structures")?.items.map((item) => item.title)).toEqual([
      "Heap Foundations",
    ]);
    expect(fundamentals?.items[0]?.href).toBe("/learn/fundamentals/recursion");
  });

  it("uses sorting-to-recursion progression order", () => {
    expect(createLearningProgression("bubble-sort").next?.id).toBe("selection-sort");
    expect(createLearningProgression("selection-sort").next?.id).toBe("insertion-sort");
    expect(createLearningProgression("insertion-sort").next?.id).toBe("recursion");
    expect(createLearningProgression("recursion").next?.id).toBe("merge-sort");
    expect(createLearningProgression("recursion").previous?.id).toBe("insertion-sort");
    expect(createLearningProgression("merge-sort").previous?.id).toBe("recursion");
    expect(createLearningProgression("merge-sort").next?.id).toBe("quick-sort");
    expect(createLearningProgression("quick-sort").previous?.id).toBe("merge-sort");
    expect(createLearningProgression("quick-sort").next?.id).toBe("sorting-comparison");
    expect(createLearningProgression("sorting-comparison").previous?.id).toBe("quick-sort");
    expect(createLearningProgression("sorting-comparison").next?.id).toBe("heap-foundations");
    expect(createLearningProgression("heap-foundations").previous?.id).toBe("sorting-comparison");
    expect(createLearningProgression("heap-foundations").next).toBeUndefined();
  });
});

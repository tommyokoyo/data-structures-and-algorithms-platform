export type AlgorithmSourceLanguage = "pseudocode" | "typescript" | "javascript" | "python" | "java";

export const algorithmSourceLanguages = [
  "pseudocode",
  "typescript",
  "javascript",
  "python",
  "java",
] as const satisfies readonly AlgorithmSourceLanguage[];

export const algorithmSourceLanguageLabels: Record<AlgorithmSourceLanguage, string> = {
  pseudocode: "Pseudocode",
  typescript: "TypeScript",
  javascript: "JavaScript",
  python: "Python",
  java: "Java",
};

export const algorithmSourceLanguageDescriptions: Record<AlgorithmSourceLanguage, string> = {
  pseudocode: "Focuses on the algorithm without language syntax.",
  typescript: "JavaScript with static type annotations.",
  javascript: "A dynamic language commonly used in browsers and servers.",
  python: "Uses concise indentation-based syntax.",
  java: "Uses explicit types and block syntax.",
};

export type AlgorithmSourceLine = {
  id: string;
  lineNumber: number;
  code: string;
  indentation: number;
  explanation?: string;
};

export type SourceReference = {
  blockId: string;
  lineIds: readonly string[];
};

export type SemanticSourceReference = {
  semanticStepId: string;
  references: readonly SourceReference[];
  fallbackLabel: string;
};

export type AlgorithmSourceBlock = {
  id: string;
  language: AlgorithmSourceLanguage;
  title: string;
  lines: readonly AlgorithmSourceLine[];
};

export function collectSourceLineIds(blocks: readonly AlgorithmSourceBlock[]): ReadonlySet<string> {
  return new Set(blocks.flatMap((block) => block.lines.map((line) => `${block.id}:${line.id}`)));
}

export function validateStableSourceLineIds(blocks: readonly AlgorithmSourceBlock[]): readonly string[] {
  const seen = new Set<string>();
  const issues: string[] = [];
  const blockIds = new Set<string>();
  for (const block of blocks) {
    if (blockIds.has(block.id)) {
      issues.push(`duplicate block: ${block.id}`);
    }
    blockIds.add(block.id);
    if (!algorithmSourceLanguages.includes(block.language)) {
      issues.push(`invalid language: ${block.language}`);
    }
    if (block.lines.length === 0) {
      issues.push(`empty source block: ${block.id}`);
    }
    const lineIds = new Set<string>();
    for (const line of block.lines) {
      const key = `${block.id}:${line.id}`;
      if (seen.has(key)) {
        issues.push(key);
      }
      if (lineIds.has(line.id)) {
        issues.push(`duplicate line in block: ${key}`);
      }
      lineIds.add(line.id);
      seen.add(key);
    }
  }
  return issues;
}

export function resolveSemanticSourceLines(
  semanticStepId: string | undefined,
  blockId: string,
  blocks: readonly AlgorithmSourceBlock[],
  mappings: readonly SemanticSourceReference[],
): readonly AlgorithmSourceLine[] {
  if (!semanticStepId) {
    return [];
  }
  const mapping = mappings.find((candidate) => candidate.semanticStepId === semanticStepId);
  const reference = mapping?.references.find((candidate) => candidate.blockId === blockId);
  const block = blocks.find((candidate) => candidate.id === blockId);
  if (!reference || !block) {
    return [];
  }
  return reference.lineIds
    .map((lineId) => block.lines.find((line) => line.id === lineId))
    .filter((line): line is AlgorithmSourceLine => Boolean(line));
}

export function validateSemanticSourceReferences(
  blocks: readonly AlgorithmSourceBlock[],
  mappings: readonly SemanticSourceReference[],
  requiredLanguages: readonly AlgorithmSourceLanguage[] = [],
  requiredSemanticStepIds: readonly string[] = [],
): readonly string[] {
  const blockIds = new Set(blocks.map((block) => block.id));
  const lineIdsByBlock = new Map(blocks.map((block) => [block.id, new Set(block.lines.map((line) => line.id))]));
  const blocksByLanguage = new Map<AlgorithmSourceLanguage, readonly AlgorithmSourceBlock[]>(
    algorithmSourceLanguages.map((language) => [
      language,
      blocks.filter((block) => block.language === language),
    ]),
  );
  const issues: string[] = [];
  const semanticIds = new Set<string>();

  for (const language of requiredLanguages) {
    if ((blocksByLanguage.get(language)?.length ?? 0) === 0) {
      issues.push(`missing language: ${language}`);
    }
  }

  for (const mapping of mappings) {
    if (semanticIds.has(mapping.semanticStepId)) {
      issues.push(`duplicate semantic step: ${mapping.semanticStepId}`);
    }
    semanticIds.add(mapping.semanticStepId);
    for (const language of requiredLanguages) {
      const languageBlockIds = new Set((blocksByLanguage.get(language) ?? []).map((block) => block.id));
      if (!mapping.references.some((reference) => languageBlockIds.has(reference.blockId))) {
        issues.push(`missing semantic language mapping: ${mapping.semanticStepId}:${language}`);
      }
    }
    for (const reference of mapping.references) {
      if (!blockIds.has(reference.blockId)) {
        issues.push(`unknown block: ${reference.blockId}`);
        continue;
      }
      const lineIds = lineIdsByBlock.get(reference.blockId);
      for (const lineId of reference.lineIds) {
        if (!lineIds?.has(lineId)) {
          issues.push(`unknown line: ${reference.blockId}:${lineId}`);
        }
      }
    }
  }

  for (const semanticStepId of requiredSemanticStepIds) {
    if (!semanticIds.has(semanticStepId)) {
      issues.push(`missing semantic step: ${semanticStepId}`);
    }
  }

  return issues;
}

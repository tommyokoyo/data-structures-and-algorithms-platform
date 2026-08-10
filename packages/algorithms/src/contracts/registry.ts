import type { AlgorithmCategory } from "./algorithm-definition";

export class AlgorithmRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AlgorithmRegistryError";
  }
}

export type AlgorithmRegistry = {
  list: () => readonly RegistryDefinition[];
  listByCategory: (category: AlgorithmCategory) => readonly RegistryDefinition[];
  getById: (id: string) => RegistryDefinition | undefined;
  requireById: (id: string) => RegistryDefinition;
  getVersion: (id: string) => string | undefined;
};

export type RegistryDefinition = {
  id: string;
  version: string;
  category: AlgorithmCategory;
};

export function createAlgorithmRegistry<TDefinition extends RegistryDefinition>(
  definitions: readonly TDefinition[],
) {
  const byId = new Map<string, TDefinition>();
  for (const definition of definitions) {
    if (byId.has(definition.id)) {
      throw new AlgorithmRegistryError(`Duplicate algorithm id: ${definition.id}.`);
    }
    byId.set(definition.id, definition);
  }

  return {
    list: () => [...byId.values()],
    listByCategory: (category: AlgorithmCategory) =>
      [...byId.values()].filter((definition) => definition.category === category),
    getById: (id: string) => byId.get(id),
    requireById: (id: string) => {
      const definition = byId.get(id);
      if (!definition) {
        throw new AlgorithmRegistryError(`Unknown algorithm id: ${id}.`);
      }
      return definition;
    },
    getVersion: (id: string) => byId.get(id)?.version,
  };
}

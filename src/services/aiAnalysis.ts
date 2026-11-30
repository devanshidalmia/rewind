import { MemoryAiMetadata, MemoryItem } from '../types/memory';

export interface AiAnalysisProvider {
  readonly id: string;
  isAvailable: () => boolean;
  analyzeMemory: (memory: MemoryItem) => Promise<MemoryAiMetadata>;
}

/**
 * Default local boundary for future AI enrichment (summaries, themes, tag suggestions).
 * Keeps the data model and architecture ready without running background calls or fake output.
 */
export const noopAiAnalysisProvider: AiAnalysisProvider = {
  id: 'none',
  isAvailable() {
    return false;
  },
  async analyzeMemory(memory: MemoryItem): Promise<MemoryAiMetadata> {
    return memory.aiMetadata ?? { status: 'not_analyzed' };
  },
};

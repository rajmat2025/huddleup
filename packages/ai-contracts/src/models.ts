export const DEFAULT_CHAT_MODEL = 'gemini-3.6-flash';

export const DEFAULT_EMBEDDING_MODEL = 'gemini-embedding-2';

/**
 * The model defaults to 3072 dimensions, but pgvector's HNSW and IVFFlat indexes
 * accept at most 2000, so a 3072-wide column could be stored yet never indexed.
 * 1536 is an officially supported Matryoshka truncation that the model
 * auto-normalises. Changing this value requires re-embedding every chunk and
 * rebuilding the index, which is why the model and version are stored per row.
 */
export const DEFAULT_EMBEDDING_DIMENSIONS = 1536;

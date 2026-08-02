import type { z } from 'zod';

export interface EmbeddingRequest {
  readonly text: string;
  readonly dimensions: number;
  readonly taskType: 'retrieval_document' | 'retrieval_query';
}

export interface EmbeddingResult {
  readonly embedding: readonly number[];
  readonly model: string;
  readonly dimensions: number;
}

export interface EmbeddingProvider {
  readonly model: string;
  embed: (request: EmbeddingRequest) => Promise<EmbeddingResult>;
}

/**
 * Providers must return schema-validated output. Model responses are untrusted
 * input and are never consumed unparsed.
 */
export interface ChatProvider {
  readonly model: string;
  generateStructured: <TSchema extends z.ZodType>(request: {
    readonly systemInstruction: string;
    readonly prompt: string;
    readonly schema: TSchema;
    readonly maxOutputTokens: number;
  }) => Promise<z.infer<TSchema>>;
}

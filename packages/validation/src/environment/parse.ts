import type { z } from 'zod';

/**
 * Thrown when configuration is missing or malformed. Startup must fail loudly
 * rather than silently defaulting, so a build can never point at the wrong
 * Supabase project.
 */
export class EnvironmentError extends Error {
  public readonly issues: readonly string[];

  constructor(context: string, issues: readonly string[]) {
    super(
      `Invalid ${context} environment configuration:\n` +
        issues.map((issue) => `  - ${issue}`).join('\n') +
        '\n\nCopy .env.example to .env.local and fill in the missing values.',
    );
    this.name = 'EnvironmentError';
    this.issues = issues;
  }
}

export function parseEnvironment<TSchema extends z.ZodType>(
  context: string,
  schema: TSchema,
  source: unknown,
): z.infer<TSchema> {
  const result = schema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      const path = issue.path.join('.');
      return path.length > 0 ? `${path}: ${issue.message}` : issue.message;
    });
    throw new EnvironmentError(context, issues);
  }

  return result.data;
}

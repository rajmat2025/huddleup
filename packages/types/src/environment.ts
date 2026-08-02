export const HUDDLEUP_ENVIRONMENTS = ['local', 'staging', 'production'] as const;

export type HuddleUpEnv = (typeof HUDDLEUP_ENVIRONMENTS)[number];

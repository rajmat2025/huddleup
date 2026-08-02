import { z } from 'zod';

export const uuidSchema = z.uuid();

export const emailSchema = z.email().trim().toLowerCase().max(320);

/**
 * Timestamps cross API boundaries as ISO 8601 with an explicit offset and are
 * persisted in UTC. Naive local strings are rejected.
 */
export const isoDateTimeSchema = z.iso.datetime({ offset: true });

declare const brand: unique symbol;

/**
 * Nominal typing helper. Prevents a circle identifier from being passed where a
 * profile identifier is expected, which the authorization model depends on.
 */
export type Brand<T, B extends string> = T & { readonly [brand]: B };

export type UserId = Brand<string, 'UserId'>;
export type ProfileId = Brand<string, 'ProfileId'>;
export type CircleId = Brand<string, 'CircleId'>;

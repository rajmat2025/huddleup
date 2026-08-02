export type ErrorCode =
  | 'unauthenticated'
  | 'forbidden'
  | 'validation_failed'
  | 'not_found'
  | 'invitation_expired'
  | 'invitation_accepted'
  | 'invitation_revoked'
  | 'invitation_wrong_account'
  | 'member_limit_reached'
  | 'owner_protected'
  | 'self_role_change'
  | 'member_not_found'
  | 'rate_limited'
  | 'internal_error';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string, status: number) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
  }
}

/** Map Postgres HU00x SQLSTATEs from the Circle operations to stable API codes. */
export function mapDatabaseError(error: { code?: string; message?: string }): AppError {
  switch (error.code) {
    case 'HU001':
      return new AppError('forbidden', 'You do not have permission to do that.', 403);
    case 'HU002':
      return new AppError('not_found', 'Invitation not found.', 404);
    case 'HU003':
      return new AppError('invitation_expired', 'This invitation has expired.', 410);
    case 'HU004':
      return new AppError('invitation_accepted', 'This invitation has already been used.', 409);
    case 'HU005':
      return new AppError('invitation_revoked', 'This invitation was revoked.', 410);
    case 'HU006':
      return new AppError(
        'invitation_wrong_account',
        'This invitation is addressed to a different account.',
        403,
      );
    case 'HU007':
      return new AppError('member_limit_reached', 'This Circle has reached its member limit.', 409);
    case 'HU008':
      return new AppError('owner_protected', 'The Circle owner cannot be changed this way.', 403);
    case 'HU009':
      return new AppError('self_role_change', 'You cannot change your own role.', 403);
    case 'HU010':
      return new AppError('member_not_found', 'That person is not a member of this Circle.', 404);
    default:
      return new AppError('internal_error', 'Something went wrong. Please try again.', 500);
  }
}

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
  | 'event_not_found'
  | 'event_cancelled'
  | 'invalid_event_time'
  | 'not_event_participant'
  | 'invalid_visibility_grant'
  | 'task_not_found'
  | 'list_not_found'
  | 'list_item_not_found'
  | 'version_conflict'
  | 'task_terminal'
  | 'invalid_assignee'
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
    case 'HU011':
      return new AppError('event_not_found', 'Event not found.', 404);
    case 'HU012':
      return new AppError('event_cancelled', 'This event has been cancelled.', 410);
    case 'HU013':
      return new AppError(
        'invalid_event_time',
        'Event end must be on or after the start time.',
        400,
      );
    case 'HU014':
      return new AppError('not_event_participant', 'You are not a participant on this event.', 403);
    case 'HU015':
      return new AppError(
        'invalid_visibility_grant',
        'A selected member is not part of this Circle.',
        400,
      );
    case 'HU016':
      return new AppError('task_not_found', 'Task not found.', 404);
    case 'HU017':
      return new AppError('list_not_found', 'List not found.', 404);
    case 'HU018':
      return new AppError('list_item_not_found', 'List item not found.', 404);
    case 'HU019':
      return new AppError(
        'version_conflict',
        'This item changed on the server. Refresh and try again.',
        409,
      );
    case 'HU020':
      return new AppError('task_terminal', 'This task is already finished.', 410);
    case 'HU022':
      return new AppError(
        'invalid_assignee',
        'An assignee is not an active member of this Circle.',
        400,
      );
    default:
      return new AppError('internal_error', 'Something went wrong. Please try again.', 500);
  }
}

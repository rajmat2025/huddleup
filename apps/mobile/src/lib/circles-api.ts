import {
  invokeFunction,
  type FunctionResult,
  type HuddleUpSupabaseClient,
} from '@huddleup/api-client';
import type { CircleRole as DomainCircleRole, InvitableRole } from '@huddleup/domain';
import type { CircleMemberRow, CircleRow, ProfileRow, ProfileUpdate } from '@huddleup/types';
import {
  acceptInvitationRequestSchema,
  changeMemberRoleRequestSchema,
  createCircleRequestSchema,
  createInvitationRequestSchema,
  createManagedChildRequestSchema,
  profileUpdateSchema,
  removeMemberRequestSchema,
} from '@huddleup/validation';

import { friendlyQueryMessage, messageFromFunctionResult } from '@/lib/errors';

export interface CircleMembership {
  readonly membershipId: string;
  readonly role: DomainCircleRole;
  readonly circle: Pick<CircleRow, 'id' | 'name' | 'created_at' | 'member_limit'>;
}

export interface CircleMemberView {
  readonly member: CircleMemberRow;
  readonly displayName: string;
  readonly profile: ProfileRow | null;
}

export class CirclesApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'CirclesApiError';
    this.code = code;
  }
}

function unwrapFunctionResult<T>(result: FunctionResult<T>): T {
  if (!result.ok) {
    throw new CirclesApiError(result.error.code, messageFromFunctionResult(result));
  }
  return result.data;
}

function throwQueryError(error: { message: string; code?: string }): never {
  throw new CirclesApiError(error.code ?? 'query_failed', friendlyQueryMessage(error));
}

export async function fetchProfile(
  client: HuddleUpSupabaseClient,
  userId: string,
): Promise<ProfileRow | null> {
  const { data, error } = await client.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) {
    throwQueryError(error);
  }
  return data;
}

/** Best-effort heartbeat while the app is active. Failures are ignored. */
export async function touchLastSeen(client: HuddleUpSupabaseClient, userId: string): Promise<void> {
  const { error } = await client
    .from('profiles')
    .update({ last_seen_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) {
    // Presence is non-critical; do not interrupt the user flow.
    return;
  }
}

export async function updateProfile(
  client: HuddleUpSupabaseClient,
  userId: string,
  input: { displayName: string; timezone?: string },
): Promise<ProfileRow> {
  const parsed = profileUpdateSchema.parse(input);
  const patch: ProfileUpdate = {
    display_name: parsed.displayName,
    timezone: parsed.timezone,
  };

  const { data, error } = await client
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    throwQueryError(error);
  }

  return data;
}

export async function listMyCircles(
  client: HuddleUpSupabaseClient,
  userId: string,
): Promise<readonly CircleMembership[]> {
  const { data, error } = await client
    .from('circle_members')
    .select('id, role, status, circles!inner(id, name, created_at, member_limit)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('joined_at', { ascending: true });

  if (error) {
    throwQueryError(error);
  }

  return data.flatMap((row) => {
    const circle = row.circles;
    if (typeof circle !== 'object' || Array.isArray(circle)) {
      return [];
    }

    return [
      {
        membershipId: row.id,
        role: row.role,
        circle: {
          id: circle.id,
          name: circle.name,
          created_at: circle.created_at,
          member_limit: circle.member_limit,
        },
      },
    ];
  });
}

export async function getCircle(
  client: HuddleUpSupabaseClient,
  circleId: string,
): Promise<CircleRow | null> {
  const { data, error } = await client.from('circles').select('*').eq('id', circleId).maybeSingle();
  if (error) {
    throwQueryError(error);
  }
  return data;
}

export async function getMyMembership(
  client: HuddleUpSupabaseClient,
  circleId: string,
  userId: string,
): Promise<CircleMemberRow | null> {
  const { data, error } = await client
    .from('circle_members')
    .select('*')
    .eq('circle_id', circleId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (error) {
    throwQueryError(error);
  }

  return data;
}

export async function listCircleMembers(
  client: HuddleUpSupabaseClient,
  circleId: string,
): Promise<readonly CircleMemberView[]> {
  const { data: members, error } = await client
    .from('circle_members')
    .select('*')
    .eq('circle_id', circleId)
    .eq('status', 'active')
    .order('joined_at', { ascending: true });

  if (error) {
    throwQueryError(error);
  }

  const rows = members;
  const userIds = rows
    .map((member) => member.user_id)
    .filter((id): id is string => typeof id === 'string' && id.length > 0);

  let profilesById = new Map<string, ProfileRow>();
  if (userIds.length > 0) {
    const { data: profiles, error: profilesError } = await client
      .from('profiles')
      .select('*')
      .in('id', userIds);

    if (profilesError) {
      throwQueryError(profilesError);
    }

    profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  }

  return rows.map((member) => {
    const profile = member.user_id ? (profilesById.get(member.user_id) ?? null) : null;
    const managedName = member.managed_display_name?.trim() ?? '';
    const profileName = profile?.display_name.trim() ?? '';
    const displayName =
      managedName.length > 0 ? managedName : profileName.length > 0 ? profileName : 'Family member';

    return { member, displayName, profile };
  });
}

export async function createCircle(
  client: HuddleUpSupabaseClient,
  name: string,
): Promise<{ circleId: string }> {
  const body = createCircleRequestSchema.parse({ name });
  return unwrapFunctionResult(
    await invokeFunction<{ circleId: string }>(client, 'create-circle', body),
  );
}

export async function createInvitation(
  client: HuddleUpSupabaseClient,
  input: {
    circleId: string;
    role: InvitableRole;
    invitedEmail?: string;
    expiresInDays?: number;
  },
): Promise<{
  invitationId: string;
  token: string;
  expiresAt: string;
  deepLink: string;
  emailSent: boolean;
  invitedEmail: string | null;
}> {
  const body = createInvitationRequestSchema.parse(input);
  return unwrapFunctionResult(
    await invokeFunction<{
      invitationId: string;
      token: string;
      expiresAt: string;
      deepLink: string;
      emailSent: boolean;
      invitedEmail: string | null;
    }>(client, 'create-invitation', body),
  );
}

export async function acceptInvitation(
  client: HuddleUpSupabaseClient,
  token: string,
): Promise<{ memberId: string }> {
  const body = acceptInvitationRequestSchema.parse({ token });
  return unwrapFunctionResult(
    await invokeFunction<{ memberId: string }>(client, 'accept-invitation', body),
  );
}

export async function changeMemberRole(
  client: HuddleUpSupabaseClient,
  memberId: string,
  role: InvitableRole,
): Promise<{ memberId: string; role: InvitableRole }> {
  const body = changeMemberRoleRequestSchema.parse({ memberId, role });
  return unwrapFunctionResult(
    await invokeFunction<{ memberId: string; role: InvitableRole }>(
      client,
      'change-member-role',
      body,
    ),
  );
}

export async function removeCircleMember(
  client: HuddleUpSupabaseClient,
  memberId: string,
): Promise<{ memberId: string }> {
  const body = removeMemberRequestSchema.parse({ memberId });
  return unwrapFunctionResult(
    await invokeFunction<{ memberId: string }>(client, 'remove-circle-member', body),
  );
}

export async function createManagedChild(
  client: HuddleUpSupabaseClient,
  circleId: string,
  displayName: string,
): Promise<{ memberId: string }> {
  const body = createManagedChildRequestSchema.parse({ circleId, displayName });
  return unwrapFunctionResult(
    await invokeFunction<{ memberId: string }>(client, 'create-managed-child', body),
  );
}

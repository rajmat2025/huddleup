import type { HuddleUpEnv } from '@huddleup/types';

export interface ResolveSupabaseUrlInput {
  readonly env: HuddleUpEnv;
  /** Explicit override from configuration. Required outside local development. */
  readonly configuredUrl?: string | undefined;
  /**
   * The Metro bundler address, e.g. `192.168.1.20:8081`. A physical device already
   * reaches the development machine at this host, so the local Supabase stack is
   * reachable there too. Deriving it avoids hardcoding a LAN address that changes
   * whenever DHCP reassigns it.
   */
  readonly metroHostUri?: string | undefined;
  readonly localPort: number;
}

export class SupabaseUrlResolutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SupabaseUrlResolutionError';
  }
}

function extractHostname(hostUri: string): string | null {
  const withoutScheme = hostUri.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const hostAndPort = withoutScheme.split('/')[0] ?? '';

  // Bracketed IPv6 literal, e.g. [::1]:8081
  if (hostAndPort.startsWith('[')) {
    const closingBracket = hostAndPort.indexOf(']');
    return closingBracket > 0 ? hostAndPort.slice(0, closingBracket + 1) : null;
  }

  const host = hostAndPort.split(':')[0] ?? '';
  return host.length > 0 ? host : null;
}

export function resolveSupabaseUrl(input: ResolveSupabaseUrlInput): string {
  const configured = input.configuredUrl?.trim();

  if (configured != null && configured !== '') {
    return configured.replace(/\/+$/, '');
  }

  if (input.env !== 'local') {
    throw new SupabaseUrlResolutionError(
      'A Supabase URL must be configured explicitly outside local development.',
    );
  }

  const hostname =
    input.metroHostUri != null && input.metroHostUri !== ''
      ? extractHostname(input.metroHostUri)
      : null;

  if (hostname == null) {
    // Simulators and emulators share the host's loopback interface; a physical
    // device does not, and will need the bundler host or an explicit override.
    return `http://127.0.0.1:${String(input.localPort)}`;
  }

  return `http://${hostname}:${String(input.localPort)}`;
}

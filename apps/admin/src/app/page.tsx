import { adminEnv } from '@/env';

export default function HomePage() {
  return (
    <main className="shell">
      <h1>HuddleUp Admin</h1>
      <p className="subtitle">Internal support and operations portal</p>
      <dl className="status">
        <dt>Environment</dt>
        <dd>{adminEnv.NEXT_PUBLIC_HUDDLEUP_ENV}</dd>
        <dt>Supabase</dt>
        <dd>{adminEnv.NEXT_PUBLIC_SUPABASE_URL}</dd>
      </dl>
    </main>
  );
}

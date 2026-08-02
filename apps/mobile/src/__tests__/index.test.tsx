import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import { Text } from 'react-native';

import IndexGate from '@/app/index';
import { AuthProvider } from '@/lib/auth-context';

const mockRedirect = ({ href }: { href: string }) => createElement(Text, null, `redirect:${href}`);

jest.mock('expo-router', () => ({
  Redirect: (props: { href: string }) => mockRedirect(props),
}));

function Providers({ children }: { readonly children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

describe('IndexGate', () => {
  it('renders the product name when configuration is incomplete', async () => {
    const { getByRole, getByText } = await render(
      <Providers>
        <IndexGate />
      </Providers>,
    );

    expect(getByRole('header', { name: 'HuddleUp' })).toBeTruthy();
    expect(getByText('Configuration incomplete')).toBeTruthy();
    expect(getByText(/EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/)).toBeTruthy();
  });
});

import { render } from '@testing-library/react-native';

import BootScreen from './index';

describe('BootScreen', () => {
  it('renders the product name', async () => {
    const { getByRole } = await render(<BootScreen />);

    expect(getByRole('header', { name: 'HuddleUp' })).toBeTruthy();
  });

  it('reports an actionable message when configuration is missing', async () => {
    const { getByText } = await render(<BootScreen />);

    // No .env.local exists in a fresh checkout, so the screen must explain what
    // is missing rather than rendering a blank or crashed view.
    expect(getByText('Configuration incomplete')).toBeTruthy();
    expect(getByText(/EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/)).toBeTruthy();
  });
});

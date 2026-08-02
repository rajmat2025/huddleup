/**
 * React Native component tests run on jest-expo rather than Vitest: the preset
 * supplies the React Native transform, module mocks, and platform resolution
 * that Vitest has no equivalent for. Node-only packages use Vitest.
 */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.test.{ts,tsx}'],
};

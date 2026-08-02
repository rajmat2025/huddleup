import rootConfig from '../../eslint.config.mjs';

export default [
  ...rootConfig,
  {
    ignores: ['.expo/**', '.expo-export-test/**', 'expo-env.d.ts', 'metro.config.js'],
  },
];

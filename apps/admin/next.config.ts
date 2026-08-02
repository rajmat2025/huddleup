import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Hostinger Business runs the portal as a Node process. Standalone output keeps
  // the deployed artifact small, but `public` and `.next/static` are not copied
  // into it automatically -- the deploy step must copy them alongside.
  output: 'standalone',

  // Without this, file tracing starts at the app directory and misses workspace
  // dependencies hoisted to the repository root.
  outputFileTracingRoot: path.join(import.meta.dirname, '../../'),

  // Shared packages are published as TypeScript source rather than built output.
  transpilePackages: ['@huddleup/api-client', '@huddleup/types', '@huddleup/validation'],

  reactStrictMode: true,
};

export default nextConfig;

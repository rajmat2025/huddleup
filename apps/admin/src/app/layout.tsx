import type { Metadata } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: 'HuddleUp Admin',
  description: 'Internal support and operations portal for HuddleUp',
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

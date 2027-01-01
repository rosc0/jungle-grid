import type { Metadata, Viewport } from 'next';
import { DM_Sans } from 'next/font/google';
import './globals.css';

const body = DM_Sans({ variable: '--font-body', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Jungle Grid',
  description: 'A jungle and drum & bass step sequencer that runs in your browser.',
};

export const viewport: Viewport = {
  themeColor: '#124138',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang='en'>
      <body className={body.variable}>{children}</body>
    </html>
  );
}

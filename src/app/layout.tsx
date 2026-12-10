import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';
import { AppNavbar } from '@/components/AppNavbar';
import { CommandPalette } from '@/components/CommandPalette';
import { ExplainDrawer } from '@/components/ExplainDrawer';
import { ApprovalModal } from '@/components/ApprovalModal';

export const metadata: Metadata = {
  title: 'HIVE RELIEF — Autonomous Emergency Response & Logistics Swarm',
  description:
    'AI-powered multi-agent emergency response and disaster supply chain orchestration platform.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#ec4899',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased selection:bg-pink-500/30">
        <Providers>
          <AppNavbar />
          <main className="flex-1 flex flex-col min-w-0">{children}</main>
          <CommandPalette />
          <ExplainDrawer />
          <ApprovalModal />
        </Providers>
      </body>
    </html>
  );
}

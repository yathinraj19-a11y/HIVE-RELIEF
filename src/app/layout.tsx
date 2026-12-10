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

/**
 * Root App Router layout providing skip-to-content navigation, global providers, and modals.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased selection:bg-pink-500/30">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-pink-600 focus:text-white focus:font-semibold focus:shadow-lg"
        >
          Skip to main content
        </a>
        <Providers>
          <AppNavbar />
          <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col min-w-0 outline-none">
            {children}
          </main>
          <CommandPalette />
          <ExplainDrawer />
          <ApprovalModal />
        </Providers>
      </body>
    </html>
  );
}

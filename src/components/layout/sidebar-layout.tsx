'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { TooltipProvider } from '@/components/ui/tooltip';
import { SidebarNav } from './sidebar-nav';
import { AppHeader } from './app-header';

export function SidebarLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const mobileOpen = mobileOpenPath === pathname;

  useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpenPath(null);
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [mobileOpen]);

  if (pathname === '/' || pathname === '/login' || pathname === '/demo' || pathname.startsWith('/pricing') || pathname.startsWith('/register') || pathname.startsWith('/insights') || pathname.startsWith('/check') || pathname.startsWith('/advisor') || pathname.startsWith('/comparison') || pathname.startsWith('/cmc') || pathname.startsWith('/articles')) {
    return <TooltipProvider delayDuration={200}>{children}</TooltipProvider>;
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-screen overflow-hidden">
        <aside className="hidden w-60 shrink-0 lg:block">
          <SidebarNav />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={(open) => setMobileOpenPath(open ? pathname : null)}>
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <AppHeader />
            <main className="flex-1 overflow-y-auto">
              {children}
            </main>
          </div>

          <SheetContent
            ref={drawerRef}
            side="left"
            aria-describedby={undefined}
            className="w-72 max-w-[90vw] border-0 p-0 [&>button:last-child]:text-white"
            onOpenAutoFocus={(event) => {
              const firstLink = drawerRef.current?.querySelector('nav a');
              if (firstLink instanceof HTMLElement) {
                event.preventDefault();
                firstLink.focus();
              }
            }}
            onKeyDown={(event) => {
              if (
                event.key === 'Escape' &&
                event.target instanceof HTMLElement &&
                event.target.closest('[role="dialog"]') === event.currentTarget
              ) {
                event.preventDefault();
                setMobileOpenPath(null);
              }
            }}
          >
            <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
            <SidebarNav onNavigate={() => setMobileOpenPath(null)} />
          </SheetContent>
        </Sheet>
      </div>
    </TooltipProvider>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { Loader2, LogIn, LogOut, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SheetTrigger } from '@/components/ui/sheet';
import { ExportButton } from '@/components/shared/export-button';
import { useAuth } from '@/components/auth/auth-provider';
import { RegComplaintsMark } from '@/components/brand/regcomplaints-brand';

export function AppHeader() {
  const router = useRouter();
  const { user, loading, refresh } = useAuth();

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    await refresh();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-2 sm:px-4 backdrop-blur-sm">
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 lg:hidden" aria-label="Toggle sidebar">
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>
        </SheetTrigger>
        <div className="flex min-w-0 items-center gap-2">
          <div className="hidden shrink-0 sm:block">
            <RegComplaintsMark width={26} height={23} tone="light" />
          </div>
          <span className="truncate text-sm font-bold text-[#08162f]" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>
            RegComplaints
          </span>
          <span className="hidden shrink-0 text-sm font-semibold text-slate-600 xl:inline">FOS Complaints Intelligence</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        <ExportButton />
        {loading ? (
          <div className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="sr-only sm:not-sr-only">Checking session</span>
          </div>
        ) : user ? (
          <>
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 lg:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                {user.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'WS'}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-slate-900">{user.fullName}</p>
                <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500">{user.role}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="min-h-10 gap-1.5" onClick={() => void signOut()}>
              <LogOut aria-hidden="true" className="hidden h-4 w-4 sm:block" />
              Sign out
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" className="min-h-10 gap-1.5" onClick={() => router.push('/login')}>
            <LogIn aria-hidden="true" className="hidden h-4 w-4 sm:block" />
            Sign in
          </Button>
        )}
      </div>
    </header>
  );
}

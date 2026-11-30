import { useEffect, useRef } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from './AuthProvider';
import { useEnsureDefaultYear } from '@/features/review-years/hooks';
import { resyncPushSubscription } from '@/features/reminders/usePushSubscription';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium ${isActive ? 'bg-white/15 text-white' : 'text-gray-300 hover:text-white'}`;

/** Signed-in shell. Laptop-first; the header wraps so /settings and /reminder still fit a phone. */
export function Layout() {
  const { user, signOut } = useAuth();
  useEnsureDefaultYear();

  // Keep this device's push subscription in sync once per session (contracts/push-payload.md step 5)
  const synced = useRef(false);
  useEffect(() => {
    if (!user || synced.current) return;
    synced.current = true;
    resyncPushSubscription().catch((e) => console.warn('Push resync failed', e));
  }, [user]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2"
      >
        Skip to content
      </a>
      <header className="bg-brand-600 text-white">
        {/* Phone: title + sign out on one row, nav on a second row. Laptop (md+): a single row. */}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2 px-4 py-2 md:flex-nowrap">
          <NavLink to="/objectives" className="font-semibold md:mr-4">
            Objective tracker
          </NavLink>
          <nav
            aria-label="Main"
            className="order-last -mx-3 flex w-full items-center gap-1 md:order-none md:mx-0 md:w-auto md:flex-1"
          >
            <NavLink to="/objectives" className={navClass}>
              Objectives
            </NavLink>
            <NavLink to="/years" className={navClass}>
              Years
            </NavLink>
            <NavLink to="/settings" className={navClass}>
              Reminders
            </NavLink>
          </nav>
          <button
            type="button"
            onClick={() => void signOut()}
            className="min-h-11 rounded-md px-3 text-sm text-gray-300 hover:text-white"
          >
            Sign out
          </button>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}

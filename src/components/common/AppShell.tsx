import { Link, NavLink, Outlet } from 'react-router-dom';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { useTripStore } from '@/store/tripStore';

const navClass = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-lg px-3 py-1.5 text-sm font-medium transition',
    isActive
      ? 'bg-accent text-accent-fg'
      : 'text-fg-muted hover:bg-bg-muted hover:text-fg',
  ].join(' ');

export function AppShell() {
  const tripName = useTripStore((s) => s.trip.name);
  const loadSampleTrip = useTripStore((s) => s.loadSampleTrip);
  const resetTrip = useTripStore((s) => s.resetTrip);

  return (
    <div className="flex h-full min-h-0 flex-col bg-bg text-fg">
      <header
        className="app-nav no-print flex shrink-0 items-center gap-2 border-b border-border bg-bg-elevated px-3 py-2 sm:gap-3 sm:px-4"
        role="banner"
      >
        <Link
          to="/"
          className="font-display text-base font-semibold tracking-tight text-fg sm:text-lg"
          aria-label="Trip Planner home"
        >
          ✈ Trip Planner
        </Link>

        <span
          className="hidden max-w-[12rem] truncate text-sm text-fg-muted md:inline"
          aria-label={`Current trip: ${tripName}`}
        >
          {tripName}
        </span>

        <span className="estimate-badge hidden sm:inline-flex">
          estimates only
        </span>

        {/* Desktop nav */}
        <nav
          className="ml-auto hidden items-center gap-1 md:flex"
          aria-label="Primary navigation"
        >
          <NavLink to="/" end className={navClass}>
            Plan
          </NavLink>
          <NavLink to="/print" className={navClass}>
            Print
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <button
            type="button"
            onClick={loadSampleTrip}
            className="hidden rounded-lg border border-border bg-bg px-3 py-1.5 text-sm font-medium hover:bg-bg-muted sm:inline-flex"
            aria-label="Load a sample 3-day trip to Portugal"
          >
            Sample trip
          </button>
          <button
            type="button"
            onClick={resetTrip}
            className="hidden rounded-lg px-2 py-1.5 text-sm text-fg-muted hover:text-fg sm:inline-flex"
            aria-label="Reset to empty trip"
          >
            Reset
          </button>
          <ThemeToggle />
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-hidden" id="main-content">
        <Outlet />
      </main>
    </div>
  );
}

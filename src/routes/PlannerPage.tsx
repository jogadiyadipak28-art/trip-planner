import { useState } from 'react';
import { TripMap } from '@/components/map/TripMap';
import { SavedPlacesList } from '@/components/map/SavedPlacesList';
import { DayPlanner } from '@/components/planner/DayPlanner';
import { BudgetPanel } from '@/components/budget/BudgetPanel';
import { ChecklistPanel } from '@/components/checklist/ChecklistPanel';
import { ExportImportPanel } from '@/components/common/ExportImportPanel';

type MobileTab = 'map' | 'plan' | 'budget' | 'checklist';
type SideTab = 'saved' | 'budget' | 'checklist' | 'export';

export function PlannerPage() {
  const [mobileTab, setMobileTab] = useState<MobileTab>('map');
  const [sideTab, setSideTab] = useState<SideTab>('saved');

  const showMap = mobileTab === 'map';
  const showPlan = mobileTab === 'plan';
  const showSide =
    mobileTab === 'budget' ||
    mobileTab === 'checklist' ||
    // On mobile Plan tab, show saved tray below planner via side area
    mobileTab === 'plan';

  return (
    <div className="flex h-full min-h-0 flex-col">
      <DayPlanner
        showTray={false}
        renderLayout={({ planner, dndWrapped }) => (
          <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.1fr)_minmax(280px,0.85fr)]">
            <section
              className={[
                'map-pane min-h-0 border-b border-border lg:border-b-0 lg:border-r',
                showMap ? 'flex min-h-[45vh] flex-col' : 'hidden lg:flex lg:flex-col',
              ].join(' ')}
              aria-label="Map"
            >
              <TripMap />
            </section>

            <section
              className={[
                'min-h-0 border-b border-border lg:border-b-0 lg:border-r',
                showPlan ? 'flex flex-col' : 'hidden lg:flex lg:flex-col',
              ].join(' ')}
              aria-label="Day planner"
            >
              {planner}
            </section>

            <aside
              className={[
                'min-h-0 flex-col',
                showSide ? 'flex' : 'hidden lg:flex',
              ].join(' ')}
              aria-label="Side panel"
            >
              <div className="flex gap-1 border-b border-border bg-bg-elevated px-2 py-2">
                {(
                  [
                    ['saved', 'Saved'],
                    ['budget', 'Budget'],
                    ['checklist', 'Checklist'],
                    ['export', 'Export'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSideTab(id)}
                    className={[
                      'rounded-lg px-3 py-1.5 text-sm font-medium',
                      sideTab === id
                        ? 'bg-accent text-accent-fg'
                        : 'text-fg-muted hover:bg-bg-muted',
                    ].join(' ')}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="min-h-0 flex-1 overflow-auto p-3">
                {sideTab === 'saved'
                  ? dndWrapped(<SavedPlacesList dragEnabled />)
                  : null}

                {sideTab === 'budget' ? <BudgetPanel /> : null}
                {sideTab === 'checklist' ? <ChecklistPanel /> : null}
                {sideTab === 'export' ? <ExportImportPanel /> : null}
              </div>
            </aside>
          </div>
        )}
      />

      <nav
        className="mobile-tab-bar no-print grid grid-cols-4 border-t border-border bg-bg-elevated lg:hidden"
        aria-label="Mobile sections"
      >
        {(
          [
            ['map', 'Map'],
            ['plan', 'Plan'],
            ['budget', 'Budget'],
            ['checklist', 'Checklist'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMobileTab(id);
              if (id === 'budget') setSideTab('budget');
              if (id === 'checklist') setSideTab('checklist');
              if (id === 'plan') setSideTab('saved');
            }}
            className={[
              'px-2 py-3 text-xs font-semibold',
              mobileTab === id ? 'text-accent' : 'text-fg-muted',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

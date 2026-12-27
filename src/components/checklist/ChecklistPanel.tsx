import { useEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { CHECKLIST_TEMPLATES } from '@/data/checklistTemplates';
import {
  addChild,
  deleteNode,
  indentNode,
  leafProgress,
  mergeTemplate,
  nodeCheckState,
  outdentNode,
  renameNode,
  setDoneCascade,
} from '@/lib/checklist';
import { useTripStore } from '@/store/tripStore';
import type { ChecklistNode } from '@/types/trip';

function Progress({ ratio, label }: { ratio: number; label: string }) {
  const pct = Math.round(ratio * 100);
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-fg-muted">
        <span>{label}</span>
        <span>{pct}%</span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-bg-muted"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function ChecklistItem({
  node,
  depth,
  collapsed,
  onToggleCollapse,
}: {
  node: ChecklistNode;
  depth: number;
  collapsed: Set<string>;
  onToggleCollapse: (id: string) => void;
}) {
  const setChecklist = useTripStore((s) => s.setChecklist);
  const checklist = useTripStore((s) => s.trip.checklist);
  const state = nodeCheckState(node);
  const progress = leafProgress([node]);
  const isCollapsed = collapsed.has(node.id);
  const checkboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (checkboxRef.current) {
      checkboxRef.current.indeterminate = state === 'indeterminate';
    }
  }, [state]);

  return (
    <li className="space-y-1">
      <div
        className="flex items-start gap-2 rounded-lg border border-border bg-bg-elevated px-2 py-1.5"
        style={{ marginLeft: depth * 12 }}
      >
        {node.children.length > 0 ? (
          <button
            type="button"
            className="mt-0.5 rounded px-1 text-xs text-fg-muted hover:bg-bg-muted"
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? 'Expand' : 'Collapse'}
            onClick={() => onToggleCollapse(node.id)}
          >
            {isCollapsed ? '▸' : '▾'}
          </button>
        ) : (
          <span className="w-4" />
        )}

        <input
          ref={checkboxRef}
          type="checkbox"
          checked={state === 'checked'}
          onChange={(event) =>
            setChecklist(
              setDoneCascade(checklist, node.id, event.target.checked),
            )
          }
          aria-label={`Mark ${node.text} done`}
          className="mt-1"
        />

        <input
          value={node.text}
          onChange={(event) =>
            setChecklist(renameNode(checklist, node.id, event.target.value))
          }
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          aria-label="Checklist item text"
        />

        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            className="rounded px-1 text-xs text-fg-muted hover:bg-bg-muted"
            onClick={() => {
              const text = window.prompt('Nested item text', 'New item');
              if (!text) return;
              setChecklist(addChild(checklist, node.id, text));
            }}
            aria-label="Add nested item"
          >
            +
          </button>
          <button
            type="button"
            className="rounded px-1 text-xs text-fg-muted hover:bg-bg-muted"
            onClick={() => setChecklist(indentNode(checklist, node.id))}
            aria-label="Indent"
          >
            →
          </button>
          <button
            type="button"
            className="rounded px-1 text-xs text-fg-muted hover:bg-bg-muted"
            onClick={() => setChecklist(outdentNode(checklist, node.id))}
            aria-label="Outdent"
          >
            ←
          </button>
          <button
            type="button"
            className="rounded px-1 text-xs text-fg-muted hover:text-danger"
            onClick={() => setChecklist(deleteNode(checklist, node.id))}
            aria-label="Delete"
          >
            ✕
          </button>
        </div>
      </div>

      {node.children.length > 0 ? (
        <div className="pl-6">
          <Progress ratio={progress.ratio} label="Branch progress" />
        </div>
      ) : null}

      {!isCollapsed && node.children.length > 0 ? (
        <ul className="space-y-1">
          {node.children.map((child) => (
            <ChecklistItem
              key={child.id}
              node={child}
              depth={depth + 1}
              collapsed={collapsed}
              onToggleCollapse={onToggleCollapse}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function ChecklistPanel() {
  const checklist = useTripStore((s) => s.trip.checklist);
  const setChecklist = useTripStore((s) => s.setChecklist);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const overall = leafProgress(checklist);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-lg font-semibold">Checklist</h3>
        <button
          type="button"
          className="rounded-lg border border-border bg-bg px-2 py-1 text-sm hover:bg-bg-muted"
          onClick={() => {
            const text = window.prompt('New item', 'New item');
            if (!text) return;
            setChecklist(addChild(checklist, null, text));
          }}
        >
          Add item
        </button>
      </div>

      <Progress ratio={overall.ratio} label="Overall packing progress" />

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
          Templates (merge)
        </p>
        <div className="flex flex-wrap gap-2">
          {CHECKLIST_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              title={template.description}
              onClick={() => setChecklist(mergeTemplate(checklist, template))}
              className="rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs font-medium hover:bg-bg-muted"
            >
              {template.name}
            </button>
          ))}
        </div>
      </div>

      {checklist.length === 0 ? (
        <EmptyState
          title="Empty checklist"
          description="Add items or merge a template for Beach, City break, Hiking, or Business."
        />
      ) : (
        <ul className="space-y-2">
          {checklist.map((node) => (
            <ChecklistItem
              key={node.id}
              node={node}
              depth={0}
              collapsed={collapsed}
              onToggleCollapse={(id) =>
                setCollapsed((prev) => {
                  const next = new Set(prev);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                })
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

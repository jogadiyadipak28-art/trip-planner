import { describe, expect, it } from 'vitest';
import { CHECKLIST_TEMPLATES } from '@/data/checklistTemplates';
import {
  addChild,
  indentNode,
  leafProgress,
  mergeTemplate,
  nodeCheckState,
  outdentNode,
  setDoneCascade,
} from '@/lib/checklist';
import type { ChecklistNode } from '@/types/trip';

const sample: ChecklistNode[] = [
  {
    id: 'a',
    text: 'Parent',
    done: false,
    children: [
      { id: 'a1', text: 'Child 1', done: true, children: [] },
      { id: 'a2', text: 'Child 2', done: false, children: [] },
    ],
  },
  { id: 'b', text: 'Solo', done: false, children: [] },
];

describe('checklist', () => {
  it('rolls up leaf progress', () => {
    const progress = leafProgress(sample);
    expect(progress.totalLeaves).toBe(3);
    expect(progress.doneLeaves).toBe(1);
    expect(progress.ratio).toBeCloseTo(1 / 3);
  });

  it('marks parent indeterminate for mixed children', () => {
    expect(nodeCheckState(sample[0]!)).toBe('indeterminate');
  });

  it('cascades done to descendants', () => {
    const next = setDoneCascade(sample, 'a', true);
    expect(nodeCheckState(next[0]!)).toBe('checked');
    // cascade marks 'a', 'a1', 'a2' done; 'b' is an unrelated sibling and stays undone
    // leaves under 'a' = 2 (a1, a2); 'b' = 1 leaf undone → 2 of 3 total leaves done
    expect(leafProgress(next).doneLeaves).toBe(2);
  });

  it('merges templates without replacing', () => {
    const template = CHECKLIST_TEMPLATES[0]!;
    const merged = mergeTemplate(sample, template);
    expect(merged.length).toBe(sample.length + template.nodes.length);
    expect(merged[0]?.id).toBe('a');
  });

  it('indents and outdents', () => {
    let nodes = addChild([], null, 'One');
    nodes = addChild(nodes, null, 'Two');
    const secondId = nodes[1]!.id;
    nodes = indentNode(nodes, secondId);
    expect(nodes).toHaveLength(1);
    expect(nodes[0]!.children).toHaveLength(1);
    nodes = outdentNode(nodes, secondId);
    expect(nodes).toHaveLength(2);
  });
});

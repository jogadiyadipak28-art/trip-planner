import { createId } from '@/lib/id';
import type { ChecklistNode } from '@/types/trip';
import type { ChecklistTemplate } from '@/data/checklistTemplates';

export interface ChecklistProgress {
  totalLeaves: number;
  doneLeaves: number;
  ratio: number;
}

export function cloneNodes(nodes: ChecklistNode[]): ChecklistNode[] {
  return nodes.map((node) => ({
    ...node,
    id: createId('chk'),
    children: cloneNodes(node.children),
  }));
}

/** Merge template nodes into an existing list (does not replace). */
export function mergeTemplate(
  existing: ChecklistNode[],
  template: ChecklistTemplate,
): ChecklistNode[] {
  return [...existing, ...cloneNodes(template.nodes)];
}

export function mapChecklist(
  nodes: ChecklistNode[],
  targetId: string,
  mapper: (node: ChecklistNode) => ChecklistNode,
): ChecklistNode[] {
  return nodes.map((node) => {
    if (node.id === targetId) return mapper(node);
    return {
      ...node,
      children: mapChecklist(node.children, targetId, mapper),
    };
  });
}

export function setDoneCascade(
  nodes: ChecklistNode[],
  targetId: string,
  done: boolean,
): ChecklistNode[] {
  const applyAll = (node: ChecklistNode): ChecklistNode => ({
    ...node,
    done,
    children: node.children.map(applyAll),
  });

  return mapChecklist(nodes, targetId, applyAll);
}

export function addChild(
  nodes: ChecklistNode[],
  parentId: string | null,
  text: string,
): ChecklistNode[] {
  const child: ChecklistNode = {
    id: createId('chk'),
    text,
    done: false,
    children: [],
  };
  if (parentId === null) return [...nodes, child];
  return mapChecklist(nodes, parentId, (node) => ({
    ...node,
    children: [...node.children, child],
  }));
}

export function deleteNode(
  nodes: ChecklistNode[],
  targetId: string,
): ChecklistNode[] {
  return nodes
    .filter((node) => node.id !== targetId)
    .map((node) => ({
      ...node,
      children: deleteNode(node.children, targetId),
    }));
}

export function renameNode(
  nodes: ChecklistNode[],
  targetId: string,
  text: string,
): ChecklistNode[] {
  return mapChecklist(nodes, targetId, (node) => ({ ...node, text }));
}

/** Indent: make node a child of its previous sibling. */
export function indentNode(
  nodes: ChecklistNode[],
  targetId: string,
): ChecklistNode[] {
  const index = nodes.findIndex((node) => node.id === targetId);
  if (index > 0) {
    const prev = nodes[index - 1]!;
    const current = nodes[index]!;
    return nodes
      .filter((_, i) => i !== index)
      .map((node) =>
        node.id === prev.id
          ? { ...node, children: [...node.children, current] }
          : node,
      );
  }

  return nodes.map((node) => ({
    ...node,
    children: indentNode(node.children, targetId),
  }));
}

/**
 * Outdent: lift node one level up, placing it after its parent.
 */
export function outdentNode(
  nodes: ChecklistNode[],
  targetId: string,
): ChecklistNode[] {
  const result = outdentInList(nodes, targetId);
  return result ?? nodes;
}

function outdentInList(
  nodes: ChecklistNode[],
  targetId: string,
): ChecklistNode[] | null {
  for (let i = 0; i < nodes.length; i += 1) {
    const parent = nodes[i]!;
    const childIndex = parent.children.findIndex((c) => c.id === targetId);
    if (childIndex >= 0) {
      const child = parent.children[childIndex]!;
      const updatedParent: ChecklistNode = {
        ...parent,
        children: parent.children.filter((_, idx) => idx !== childIndex),
      };
      const next = [...nodes];
      next[i] = updatedParent;
      next.splice(i + 1, 0, child);
      return next;
    }

    const nested = outdentInList(parent.children, targetId);
    if (nested) {
      const next = [...nodes];
      next[i] = { ...parent, children: nested };
      return next;
    }
  }
  return null;
}

export function leafProgress(nodes: ChecklistNode[]): ChecklistProgress {
  let totalLeaves = 0;
  let doneLeaves = 0;

  const walk = (list: ChecklistNode[]) => {
    for (const node of list) {
      if (node.children.length === 0) {
        totalLeaves += 1;
        if (node.done) doneLeaves += 1;
      } else {
        walk(node.children);
      }
    }
  };

  walk(nodes);
  return {
    totalLeaves,
    doneLeaves,
    ratio: totalLeaves === 0 ? 0 : doneLeaves / totalLeaves,
  };
}

export type CheckState = 'checked' | 'unchecked' | 'indeterminate';

export function nodeCheckState(node: ChecklistNode): CheckState {
  if (node.children.length === 0) {
    return node.done ? 'checked' : 'unchecked';
  }
  const states = node.children.map(nodeCheckState);
  if (states.every((s) => s === 'checked')) return 'checked';
  if (states.every((s) => s === 'unchecked')) return 'unchecked';
  return 'indeterminate';
}

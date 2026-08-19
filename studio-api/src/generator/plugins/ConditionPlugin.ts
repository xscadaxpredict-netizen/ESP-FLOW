import { NodeGeneratorPlugin, GeneratorContext } from './types';
import { TaskNode } from '../../types/ir';

export const ConditionPlugin: NodeGeneratorPlugin = {
  getGlobals: (node: TaskNode) => {
    return `bool ${node.id}_state = false;  // ${node.label} (${node.config.logic || 'AND'})`;
  },

  getProcessLogic: (node: TaskNode, ctx: GeneratorContext) => {
    const inEdges = ctx.edges.filter(e => e.target === node.id);
    const sourceIds = inEdges.map(e => e.source);
    const logic = node.config.logic || 'AND';
    const lines: string[] = [`    // ${node.label} (${logic})`];

    if (sourceIds.length === 0) {
      lines.push(`    ${node.id}_state = false;`);
      return lines.join('\n');
    }

    if (logic === 'NOT') {
      lines.push(`    ${node.id}_state = !${sourceIds[0]}_state;`);
    } else if (logic === 'OR') {
      lines.push(`    ${node.id}_state = (${sourceIds.map(id => id + '_state').join(' || ')});`);
    } else {
      // AND (default)
      lines.push(`    ${node.id}_state = (${sourceIds.map(id => id + '_state').join(' && ')});`);
    }

    return lines.join('\n');
  },
};

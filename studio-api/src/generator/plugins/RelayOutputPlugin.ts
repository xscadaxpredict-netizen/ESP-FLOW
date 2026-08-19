import { NodeGeneratorPlugin } from './types';
import { TaskNode } from '../../types/ir';

export const RelayOutputPlugin: NodeGeneratorPlugin = {
  getGlobals: (node: TaskNode) => {
    const lines: string[] = [];
    if (node.config.outputType === 'GPIO' || !node.config.outputType) {
      lines.push(`const int PIN_${node.id} = ${node.config.gpio || 0};  // ${node.label}`);
    }
    lines.push(`bool ${node.id}_state = false;`);
    return lines.join('\n');
  },

  getSetup: (node: TaskNode) => {
    if (node.config.outputType !== 'GPIO' && node.config.outputType) return '';
    const lines: string[] = [];
    lines.push(`    pinMode(PIN_${node.id}, OUTPUT);`);
    if (node.config.activeLow) {
      lines.push(`    digitalWrite(PIN_${node.id}, HIGH);  // ${node.label} — OFF (Active LOW)`);
    } else {
      lines.push(`    digitalWrite(PIN_${node.id}, LOW);   // ${node.label} — OFF`);
    }
    return lines.join('\n');
  },

  getUpdateOutputs: (node: TaskNode) => {
    if (node.config.outputType !== 'GPIO' && node.config.outputType) return '';
    if (node.config.activeLow) {
      return `    digitalWrite(PIN_${node.id}, ${node.id}_state ? LOW : HIGH);   // ${node.label} (Active LOW)`;
    }
    return `    digitalWrite(PIN_${node.id}, ${node.id}_state ? HIGH : LOW);   // ${node.label}`;
  },
};

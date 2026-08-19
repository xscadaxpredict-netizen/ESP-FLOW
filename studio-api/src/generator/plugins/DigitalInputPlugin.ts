import { NodeGeneratorPlugin } from './types';
import { TaskNode } from '../../types/ir';

export const DigitalInputPlugin: NodeGeneratorPlugin = {
  getGlobals: (node: TaskNode) => {
    return [
      `const int PIN_${node.id} = ${node.config.gpio || 0};  // ${node.label}`,
      `bool ${node.id}_state = false;`,
    ].join('\n');
  },

  getSetup: (node: TaskNode) => {
    return `    pinMode(PIN_${node.id}, ${node.config.pullMode || 'INPUT_PULLUP'});  // ${node.label}`;
  },

  getReadInputs: (node: TaskNode) => {
    if (node.config.activeState === 'LOW') {
      return `    ${node.id}_state = (digitalRead(PIN_${node.id}) == LOW);   // ${node.label}`;
    }
    return `    ${node.id}_state = (digitalRead(PIN_${node.id}) == HIGH);  // ${node.label}`;
  },
};

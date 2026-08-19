import { NodeGeneratorPlugin } from './types';
import { TaskNode } from '../../types/ir';

export const TimerPlugin: NodeGeneratorPlugin = {
  getGlobals: (node: TaskNode) => {
    const lines: string[] = [
      `// ${node.label}`,
      `const uint32_t ${node.id}_ON_TIME  = ${node.config.onTime || 1000};`,
      `const uint32_t ${node.id}_OFF_TIME = ${node.config.offTime || 1000};`,
      `unsigned long   ${node.id}_lastToggle = 0;`,
      `bool            ${node.id}_state = false;  // Output state`,
      `bool            ${node.id}_enable = true;  // Enable flag`,
      `bool            ${node.id}_running = false; // Internal running state`,
    ];
    const type = node.config.timerType || 'cyclic';
    if (type === 'single' || type === 'acyclic' || type === 'ton') {
      lines.push(`bool            ${node.id}_done = false;  // Completion flag`);
    }
    if (type === 'tof') {
      lines.push(`bool            ${node.id}_prev_enable = true; // For edge detection`);
    }
    return lines.join('\n');
  },

  getSetup: (node: TaskNode) => {
    return `    ${node.id}_lastToggle = millis();  // ${node.label}`;
  },

  getProcessLogic: (node: TaskNode) => {
    const type = node.config.timerType || 'cyclic';

    if (type === 'single' || type === 'acyclic') {
      return [
        `    // ${node.label} (Acyclic / Single-shot)`,
        `    if (${node.id}_enable) {`,
        `        if (!${node.id}_running) {`,
        `            ${node.id}_running = true;`,
        `            ${node.id}_done = false;`,
        `            ${node.id}_state = true;`,
        `            ${node.id}_lastToggle = now;`,
        `        }`,
        `        if (!${node.id}_done) {`,
        `            if (now - ${node.id}_lastToggle >= ${node.id}_ON_TIME) {`,
        `                ${node.id}_state = false;`,
        `                ${node.id}_done = true;  // One cycle complete, stop`,
        `            }`,
        `        }`,
        `    } else {`,
        `        ${node.id}_running = false;`,
        `        ${node.id}_state = false;`,
        `        ${node.id}_done = false;`,
        `    }`,
      ].join('\n');
    } else if (type === 'ton') {
      return [
        `    // ${node.label} (TON - On Delay)`,
        `    if (${node.id}_enable) {`,
        `        if (!${node.id}_running) {`,
        `            ${node.id}_running = true;`,
        `            ${node.id}_done = false;`,
        `            ${node.id}_state = false;`,
        `            ${node.id}_lastToggle = now;`,
        `        }`,
        `        if (!${node.id}_done) {`,
        `            if (now - ${node.id}_lastToggle >= ${node.id}_ON_TIME) {`,
        `                ${node.id}_state = true;`,
        `                ${node.id}_done = true;  // Delay complete, output ON`,
        `            }`,
        `        }`,
        `    } else {`,
        `        ${node.id}_running = false;`,
        `        ${node.id}_state = false;`,
        `        ${node.id}_done = false;`,
        `    }`,
      ].join('\n');
    } else if (type === 'tof') {
      return [
        `    // ${node.label} (TOF - Off Delay)`,
        `    if (${node.id}_enable) {`,
        `        ${node.id}_state = true;`,
        `        ${node.id}_running = false;`,
        `    } else {`,
        `        // Falling edge detection`,
        `        if (${node.id}_prev_enable) {`,
        `            ${node.id}_running = true;`,
        `            ${node.id}_lastToggle = now;`,
        `        }`,
        `        if (${node.id}_running) {`,
        `            if (now - ${node.id}_lastToggle >= ${node.id}_OFF_TIME) {`,
        `                ${node.id}_state = false;`,
        `                ${node.id}_running = false; // Delay complete`,
        `            }`,
        `        } else {`,
        `            ${node.id}_state = false;`,
        `        }`,
        `    }`,
        `    ${node.id}_prev_enable = ${node.id}_enable;`,
      ].join('\n');
    } else {
      // Default: cyclic / indefinite
      return [
        `    // ${node.label} (Cyclic / Indefinite)`,
        `    if (${node.id}_enable) {`,
        `        if (!${node.id}_running) {`,
        `            ${node.id}_running = true;`,
        `            ${node.id}_state = true;`,
        `            ${node.id}_lastToggle = now;`,
        `        }`,
        `        if (${node.id}_state) {`,
        `            if (now - ${node.id}_lastToggle >= ${node.id}_ON_TIME) {`,
        `                ${node.id}_state = false;`,
        `                ${node.id}_lastToggle = now;`,
        `            }`,
        `        } else {`,
        `            if (now - ${node.id}_lastToggle >= ${node.id}_OFF_TIME) {`,
        `                ${node.id}_state = true;`,
        `                ${node.id}_lastToggle = now;`,
        `            }`,
        `        }`,
        `    } else {`,
        `        ${node.id}_running = false;`,
        `        ${node.id}_state = false;`,
        `    }`,
      ].join('\n');
    }
  },
};

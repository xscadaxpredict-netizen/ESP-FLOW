import { NodeGeneratorPlugin, GeneratorContext } from './types';
import { TaskNode } from '../../types/ir';

export const SequencePlugin: NodeGeneratorPlugin = {
  getGlobals: (node: TaskNode) => {
    const lines: string[] = [`// ${node.label} State Machine`];
    lines.push(`enum State_${node.id} {`);
    if (node.config.steps && node.config.steps.length > 0) {
      node.config.steps.forEach((_step, index) => {
        lines.push(`    ${node.id}_STEP_${index},`);
      });
    }
    lines.push(`    ${node.id}_IDLE`);
    lines.push(`};`);

    const initialState = (node.config.steps && node.config.steps.length > 0)
      ? `${node.id}_STEP_0`
      : `${node.id}_IDLE`;
    lines.push(`State_${node.id} ${node.id}_currentState = ${initialState};`);
    lines.push(`unsigned long ${node.id}_timer = 0;`);
    return lines.join('\n');
  },

  getSetup: (node: TaskNode) => {
    return `    ${node.id}_timer = millis();  // ${node.label}`;
  },

  getProcessLogic: (node: TaskNode, ctx: GeneratorContext) => {
    const relays = ctx.nodesByType['relay_output'] || [];
    const timers = ctx.nodesByType['timer'] || [];
    const steps = node.config.steps || [];
    if (steps.length === 0) return '';

    // Build a set of ALL valid node IDs in the project for ghost detection
    const allNodeIds = new Set(ctx.allNodes.map(n => n.id));

    // Find actionable nodes connected as outputs from this sequence
    const outEdges = ctx.edges.filter(e => e.source === node.id);
    const targetIds = new Set(outEdges.map(e => e.target));
    
    const connectedRelays = relays.filter(r => targetIds.has(r.id));
    const connectedTimers = timers.filter(t => targetIds.has(t.id));

    // Build set of valid input source IDs (nodes connected TO this sequence)
    const inEdges = ctx.edges.filter(e => e.target === node.id);
    const validSourceIds = new Set(inEdges.map(e => e.source));

    const lines: string[] = [
      `    // Sequence: ${node.label}`,
      `    switch (${node.id}_currentState) {`,
    ];

    steps.forEach((step, index) => {
      lines.push(`        case ${node.id}_STEP_${index}:`);
      lines.push(`            // Apply Outputs for step: ${step.name}`);

      // Set relay states — only for relays that still exist AND are connected
      connectedRelays.forEach(relayNode => {
        const val = (step.outputs && step.outputs[relayNode.id]) ? 'true' : 'false';
        lines.push(`            ${relayNode.id}_state = ${val};`);
      });
      // Set timer enables — only for timers that still exist AND are connected
      connectedTimers.forEach(timerNode => {
        const val = (step.outputs && step.outputs[timerNode.id]) ? 'true' : 'false';
        lines.push(`            ${timerNode.id}_enable = ${val};`);
      });
      lines.push('');

      // Advance condition — with full ghost node validation
      lines.push(`            // Advance Condition`);
      if (step.advanceType === 'node' && step.advanceNodeId) {
        // Edge case 1: advanceNodeId references a deleted node
        if (!allNodeIds.has(step.advanceNodeId)) {
          lines.push(`            // WARNING: advanceNodeId "${step.advanceNodeId}" no longer exists — step will not advance`);
          lines.push(`            if (false) { // Ghost node — reconfigure this step`);
        // Edge case 2: advanceNodeId exists but is not connected to this sequence
        } else if (!validSourceIds.has(step.advanceNodeId)) {
          lines.push(`            // WARNING: "${step.advanceNodeId}" exists but is not wired to this sequence`);
          lines.push(`            if (false) { // Disconnected node — add a wire or reconfigure`);
        } else {
          lines.push(`            if (${step.advanceNodeId}_state == true) {`);
        }
      } else {
        lines.push(`            if (now - ${node.id}_timer >= ${step.duration || 1000}) {`);
      }

      lines.push(`                ${node.id}_timer = now;`);

      if (index < steps.length - 1) {
        lines.push(`                ${node.id}_currentState = ${node.id}_STEP_${index + 1};`);
      } else {
        if (node.config.loop) {
          lines.push(`                ${node.id}_currentState = ${node.id}_STEP_0; // Loop back`);
        } else {
          lines.push(`                ${node.id}_currentState = ${node.id}_IDLE;`);
        }
      }

      lines.push(`            }`);
      lines.push(`            break;`);
    });

    lines.push(`        case ${node.id}_IDLE:`);
    lines.push(`        default:`);
    lines.push(`            break;`);
    lines.push(`    }`);

    return lines.join('\n');
  },
};

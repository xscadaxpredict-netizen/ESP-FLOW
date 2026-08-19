import * as fs from 'fs';
import * as path from 'path';
import * as ejs from 'ejs';
import { ProjectIR, TaskNode } from '../types/ir';
import { NodeGeneratorPlugin, GeneratorContext } from './plugins/types';
import { DigitalInputPlugin } from './plugins/DigitalInputPlugin';
import { RelayOutputPlugin } from './plugins/RelayOutputPlugin';
import { TimerPlugin } from './plugins/TimerPlugin';
import { ConditionPlugin } from './plugins/ConditionPlugin';
import { SequencePlugin } from './plugins/SequencePlugin';

// Registry mapping node types to their code generator plugins
const pluginRegistry: Record<string, NodeGeneratorPlugin> = {
  digital_input: DigitalInputPlugin,
  relay_output: RelayOutputPlugin,
  timer: TimerPlugin,
  condition: ConditionPlugin,
  sequence: SequencePlugin,
};

// Controls evaluation order during processLogic phase
// This order is critical: timers must evaluate before conditions,
// conditions before sequences, so downstream nodes see updated state.
const processLogicOrder = ['timer', 'condition', 'sequence'];

export class CodeGenerator {
  public static async generate(ir: ProjectIR, outputDir: string): Promise<string> {
    // Build the shared context that all plugins receive
    const ctx: GeneratorContext = {
      allNodes: ir.tasks,
      edges: ir.flow,
      nodesByType: {},
    };

    // Group nodes by type for efficient lookup
    for (const node of ir.tasks) {
      if (!ctx.nodesByType[node.type]) ctx.nodesByType[node.type] = [];
      ctx.nodesByType[node.type]!.push(node);
    }

    // Accumulate code strings from each plugin phase
    const includes: string[] = [];
    const globals: string[] = [];
    const setup: string[] = [];
    const readInputs: string[] = [];
    const processLogic: string[] = [];
    const updateOutputs: string[] = [];

    // Section headers for globals (matches legacy template output)
    const globalsSectionHeaders: Record<string, string> = {
      digital_input: '// --- Digital Inputs ---',
      relay_output: '// --- Relay Outputs ---',
      timer: '// --- Timers ---',
      condition: '// --- Conditions ---',
      sequence: '// --- Sequences ---',
    };

    // Phase 1: Collect globals grouped by type with section headers
    const globalsOrder = ['digital_input', 'relay_output', 'timer', 'condition', 'sequence'];
    for (const type of globalsOrder) {
      const nodesOfType = ctx.nodesByType[type] || [];
      if (globalsSectionHeaders[type]) {
        globals.push(globalsSectionHeaders[type]);
      }
      const plugin = pluginRegistry[type];
      if (!plugin) continue;
      for (const node of nodesOfType) {
        if (plugin.getGlobals) {
          const val = plugin.getGlobals(node, ctx);
          if (val) globals.push(val);
        }
      }
    }

    // Phase 1b: Collect setup, readInputs, updateOutputs from ALL nodes (in IR order)
    for (const node of ir.tasks) {
      const plugin = pluginRegistry[node.type];
      if (!plugin) continue;
      if (plugin.getIncludes) {
        const val = plugin.getIncludes(node, ctx);
        if (val) includes.push(val);
      }
      if (plugin.getSetup) {
        const val = plugin.getSetup(node, ctx);
        if (val) setup.push(val);
      }
      if (plugin.getReadInputs) {
        const val = plugin.getReadInputs(node, ctx);
        if (val) readInputs.push(val);
      }
      if (plugin.getUpdateOutputs) {
        const val = plugin.getUpdateOutputs(node, ctx);
        if (val) updateOutputs.push(val);
      }
    }

    // Phase 2: Process logic in strictly defined order
    const processLogicStepHeaders: Record<string, string> = {
      timer: '    // ── Step 1: Evaluate Timers ──',
      condition: '    // ── Step 2: Evaluate Conditions ──',
      sequence: '    // ── Step 3: Evaluate Sequences (State Machines) ──',
    };
    for (const type of processLogicOrder) {
      const nodes = ctx.nodesByType[type] || [];
      const plugin = pluginRegistry[type];
      if (!plugin?.getProcessLogic) continue;
      if (nodes.length > 0 && processLogicStepHeaders[type]) {
        processLogic.push(processLogicStepHeaders[type]);
      }
      for (const node of nodes) {
        const val = plugin.getProcessLogic(node, ctx);
        if (val) processLogic.push(val);
      }
    }

    // Phase 2b: Wiring Resolution step header
    processLogic.push('    // ── Step 4: Propagate Flow Edges to Relay Outputs & Timers (Overrides) ──');

    // Phase 3: Wiring Resolution — relay propagation from non-sequence sources
    const relays = ctx.nodesByType['relay_output'] || [];
    for (const relay of relays) {
      const inEdges = ir.flow.filter(e => e.target === relay.id);
      const seqEdges = inEdges.filter(e => {
        const src = ir.tasks.find(n => n.id === e.source);
        return src && src.type === 'sequence';
      });
      const nonSeqEdges = inEdges.filter(e => {
        const src = ir.tasks.find(n => n.id === e.source);
        return src && src.type !== 'sequence';
      });

      if (nonSeqEdges.length > 0 && seqEdges.length > 0) {
        // BOTH sequence and non-sequence sources: OR-merge them
        // Sequence already set relay_state in its switch/case, so we OR with the external source
        const sources = nonSeqEdges.map(e => `${e.source}_state`).join(' || ');
        processLogic.push(
          `    ${relay.id}_state = ${relay.id}_state || ${sources};  // Merged: Sequence + external source`
        );
      } else if (nonSeqEdges.length > 0) {
        // Only non-sequence source(s) — existing behavior
        processLogic.push(
          `    ${relay.id}_state = ${nonSeqEdges[0].source}_state;  // Driven by connected source`
        );
      } else if (seqEdges.length > 0) {
        // Only sequence source — existing behavior
        processLogic.push(
          `    // ${relay.label} — wire from Sequence node (controlled internally by sequence steps)`
        );
      } else {
        processLogic.push(
          `    // ${relay.label} — no input connected, relies on Sequence or keeps state`
        );
      }
    }

    const timers = ctx.nodesByType['timer'] || [];
    for (const timer of timers) {
      const inEdges = ir.flow.filter(e => e.target === timer.id);
      const seqEdges = inEdges.filter(e => {
        const src = ir.tasks.find(n => n.id === e.source);
        return src && src.type === 'sequence';
      });
      const nonSeqEdges = inEdges.filter(e => {
        const src = ir.tasks.find(n => n.id === e.source);
        return src && src.type !== 'sequence';
      });

      if (nonSeqEdges.length > 0 && seqEdges.length > 0) {
        // BOTH sequence and non-sequence sources: OR-merge them
        const sources = nonSeqEdges.map(e => `${e.source}_state`).join(' || ');
        processLogic.push(
          `    ${timer.id}_enable = ${timer.id}_enable || ${sources};  // Merged: Sequence + external source`
        );
      } else if (nonSeqEdges.length > 0) {
        // Only non-sequence source(s) — existing behavior
        processLogic.push(
          `    ${timer.id}_enable = ${nonSeqEdges[0].source}_state;  // Driven by connected source`
        );
      } else if (seqEdges.length > 0) {
        // Only sequence source — existing behavior
        processLogic.push(
          `    // ${timer.label} — wire from Sequence node (enabled internally by sequence steps)`
        );
      } else {
        processLogic.push(
          `    // ${timer.label} — no input connected, enabled by default`
        );
      }
    }

    // Deduplicate includes
    const uniqueIncludes = [...new Set(includes)];

    // Prepare data for the simplified EJS template
    const data = {
      includesStr: uniqueIncludes.join('\n'),
      globalsStr: globals.join('\n'),
      setupStr: setup.join('\n'),
      readInputsStr: readInputs.join('\n'),
      processLogicStr: processLogic.join('\n'),
      updateOutputsStr: updateOutputs.join('\n'),
    };

    // Read and render the template
    const templatePath = path.join(__dirname, 'templates', 'main.cpp.ejs');
    const templateStr = fs.readFileSync(templatePath, 'utf8');
    const cppCode = ejs.render(templateStr, data);

    // Ensure output directory exists
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputPath = path.join(outputDir, 'main.cpp');
    fs.writeFileSync(outputPath, cppCode);

    return outputPath;
  }
}

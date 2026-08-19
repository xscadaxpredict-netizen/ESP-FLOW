import { TaskNode, FlowEdge } from '../../types/ir';

export interface GeneratorContext {
  allNodes: TaskNode[];
  edges: FlowEdge[];
  nodesByType: Record<string, TaskNode[]>;
}

export interface NodeGeneratorPlugin {
  getIncludes?(node: TaskNode, ctx: GeneratorContext): string;
  getGlobals?(node: TaskNode, ctx: GeneratorContext): string;
  getSetup?(node: TaskNode, ctx: GeneratorContext): string;
  getReadInputs?(node: TaskNode, ctx: GeneratorContext): string;
  getProcessLogic?(node: TaskNode, ctx: GeneratorContext): string;
  getUpdateOutputs?(node: TaskNode, ctx: GeneratorContext): string;
}

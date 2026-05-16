import { useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

interface ComfyUINodeData {
  label: string;
  classType: string;
  inputFields: string[];
  outputCount: number;
  isInput?: boolean;
  isOutput?: boolean;
}

function ComfyUINode({ data }: { data: ComfyUINodeData }) {
  const isInput = data.isInput;
  const isOutput = data.isOutput;

  const borderColor = isInput
    ? '#10b981'
    : isOutput
    ? '#3b82f6'
    : '#d1d5db';

  return (
    <div
      style={{
        padding: '8px 12px',
        borderRadius: 8,
        border: `2px solid ${borderColor}`,
        background: '#fff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        minWidth: 150,
        fontSize: 12,
      }}
    >
      {Array.from({ length: data.outputCount }).map((_, i) => (
        <Handle
          key={`out-${i}`}
          type="source"
          position={Position.Right}
          id={`output_${i}`}
          style={{ top: 16 + i * 14, width: 8, height: 8, background: '#9ca3af' }}
        />
      ))}
      <div style={{ fontWeight: 600, textAlign: 'center', marginBottom: 2 }}>
        {data.label}
      </div>
      <div style={{ color: '#9ca3af', textAlign: 'center', fontSize: 10 }}>
        {data.classType}
      </div>
      {data.inputFields.map((input, i) => (
        <Handle
          key={`in-${input}`}
          type="target"
          position={Position.Left}
          id={input}
          style={{ top: 16 + i * 14, width: 8, height: 8, background: '#9ca3af' }}
        />
      ))}
    </div>
  );
}

const nodeTypes: NodeTypes = {
  comfyui: ComfyUINode,
};

interface WorkflowVisualizerProps {
  workflowJson: Record<string, unknown>;
}

function WorkflowVisualizer({ workflowJson }: WorkflowVisualizerProps) {
  const { nodes, edges } = useMemo(() => {
    const nodeList: Node[] = [];
    const edgeList: Edge[] = [];
    const outputCountMap: Record<string, number> = {};

    Object.entries(workflowJson).forEach(([, nodeDef]) => {
      const def = nodeDef as { inputs: Record<string, unknown> };
      Object.values(def.inputs).forEach((v) => {
        if (Array.isArray(v) && v.length === 2) {
          const sourceId = String(v[0]);
          outputCountMap[sourceId] = Math.max(
            outputCountMap[sourceId] || 0,
            (v[1] as number) + 1
          );
        }
      });
    });

    const entries = Object.entries(workflowJson);
    const colCount = Math.ceil(Math.sqrt(entries.length));

    entries.forEach(([nodeId, nodeDef], index) => {
      const def = nodeDef as {
        class_type: string;
        inputs: Record<string, unknown>;
      };
      const inputFields = Object.entries(def.inputs)
        .filter(([, v]) => Array.isArray(v))
        .map(([k]) => k);
      const outputCount = outputCountMap[nodeId] || 0;

      const isInput =
        def.class_type === 'LoadImage' ||
        def.class_type === 'CLIPTextEncode' ||
        def.class_type === 'CLIPTextEncodeForSDXL';
      const isOutput =
        def.class_type === 'SaveImage' ||
        def.class_type === 'PreviewImage';

      const row = Math.floor(index / colCount);
      const col = index % colCount;

      nodeList.push({
        id: nodeId,
        type: 'comfyui',
        position: { x: col * 280, y: row * 160 },
        data: {
          label: `${def.class_type} (${nodeId})`,
          classType: def.class_type,
          inputFields,
          outputCount,
          isInput,
          isOutput,
        },
      });

      Object.entries(def.inputs).forEach(([fieldName, value]) => {
        if (Array.isArray(value) && value.length === 2) {
          const [sourceNodeId, sourceIndex] = value as [string, number];
          edgeList.push({
            id: `${sourceNodeId}-${sourceIndex}-${nodeId}-${fieldName}`,
            source: String(sourceNodeId),
            target: nodeId,
            sourceHandle: `output_${sourceIndex}`,
            targetHandle: fieldName,
            animated: true,
            style: { stroke: '#94a3b8', strokeWidth: 1.5 },
          });
        }
      });
    });

    return { nodes: nodeList, edges: edgeList };
  }, [workflowJson]);

  return (
    <div style={{ height: 450, width: '100%', border: '1px solid #f0f0f0', borderRadius: 8 }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.3}
        maxZoom={2}
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}

export default WorkflowVisualizer;

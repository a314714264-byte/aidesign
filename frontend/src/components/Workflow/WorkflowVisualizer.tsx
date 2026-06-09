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

const appleFontFamily = "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif";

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

  const bg = isInput
    ? '#E8F2FF'
    : isOutput
    ? '#E8F8EE'
    : '#fff';
  const borderColor = isInput
    ? '#007AFF'
    : isOutput
    ? '#34C759'
    : '#E5E5EA';
  const labelColor = isInput
    ? '#007AFF'
    : isOutput
    ? '#34C759'
    : '#1D1D1F';

  return (
    <div
      style={{
        padding: '10px 14px',
        borderRadius: 12,
        border: `1.5px solid ${borderColor}`,
        background: bg,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.03)',
        minWidth: 160,
        fontSize: 12,
        fontFamily: appleFontFamily,
      }}
    >
      {Array.from({ length: data.outputCount }).map((_, i) => (
        <Handle
          key={`out-${i}`}
          type="source"
          position={Position.Right}
          id={`output_${i}`}
          style={{ top: 16 + i * 14, width: 8, height: 8, background: borderColor, border: `2px solid ${bg}` }}
        />
      ))}
      <div style={{ fontWeight: 600, textAlign: 'center', marginBottom: 2, color: labelColor }}>
        {data.label}
      </div>
      <div style={{ color: '#86868B', textAlign: 'center', fontSize: 10 }}>
        {data.classType}
      </div>
      {data.inputFields.map((input, i) => (
        <Handle
          key={`in-${input}`}
          type="target"
          position={Position.Left}
          id={input}
          style={{ top: 16 + i * 14, width: 8, height: 8, background: borderColor, border: `2px solid ${bg}` }}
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
            style: { stroke: '#C7C7CC', strokeWidth: 1.5 },
          });
        }
      });
    });

    return { nodes: nodeList, edges: edgeList };
  }, [workflowJson]);

  return (
    <div style={{
      height: 450,
      width: '100%',
      border: '1px solid #F2F2F7',
      borderRadius: 12,
      overflow: 'hidden',
      background: '#FAFAFA',
    }}>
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
        <MiniMap
          style={{ borderRadius: 8 }}
          maskColor="rgba(250, 250, 250, 0.7)"
        />
      </ReactFlow>
    </div>
  );
}

export default WorkflowVisualizer;

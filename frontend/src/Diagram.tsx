import React, { useEffect, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  MarkerType,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react'
import type { EdgeProps, NodeProps } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { states, edges, describe } from './engine'
import type { MachineState } from './engine'
import type { Session } from './session'
import { Workflow } from 'lucide-react'
const columns = ['Initial', 'Zero failures', 'One failure', 'Two failures', 'Terminal']
function StateNode({ data }: NodeProps) {
  return (
    <div className={'statebox ' + data.kind}>
      <Handle type="target" position={Position.Left} />
      <code>{String(data.name)}</code>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
function Route(e: EdgeProps) {
  const self = e.source === e.target
  const [path, x, y] = self
    ? [
        `M ${e.sourceX} ${e.sourceY} C ${e.sourceX + 45} ${e.sourceY - 65}, ${e.targetX - 45} ${e.targetY - 65}, ${e.targetX} ${e.targetY}`,
        (e.sourceX + e.targetX) / 2,
        e.sourceY - 44,
      ]
    : getBezierPath(e)
  return (
    <>
      <BaseEdge path={path} markerEnd={e.markerEnd} style={e.style} />
      <EdgeLabelRenderer>
        <div
          className="edgelabel"
          style={{ transform: `translate(-50%,-50%) translate(${x}px,${y}px)` }}
        >
          {e.label}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}
const nodeTypes = { state: StateNode },
  edgeTypes = { route: Route }
function Graph({
  s,
  all,
  animate,
  reset,
}: {
  s: Session
  all: boolean
  animate: boolean
  reset: number
}) {
  const [mode, setMode] = useState('Overview'),
    [selected, select] = useState<MachineState | null>(null)
  const flow = useReactFlow()
  useEffect(() => {
    setMode(all ? 'Detailed' : 'Overview')
  }, [all])
  useEffect(() => {
    flow.fitView()
    select(null)
  }, [reset, flow])
  const nodes = states.map((name) => {
    let col =
      name === 'idle'
        ? 0
        : name === 'verified' || name === 'locked'
          ? 4
          : name.startsWith('expired')
            ? Number(name.at(-1)) + 1
            : Number(name[1]) + 1
    let row =
      name === 'idle'
        ? 1
        : name === 'verified'
          ? 0
          : name === 'locked'
            ? 2
            : name.startsWith('expired')
              ? 3
              : 3 - Number(name.at(-1))
    return {
      id: name,
      type: 'state',
      position: { x: col * 240, y: row * 125 },
      data: {
        name,
        kind: [
          name === s.state ? 'current' : '',
          name === s.last?.previous ? 'prev' : '',
          name === 'locked'
            ? 'red'
            : name === 'verified'
              ? 'green'
              : row === 3
                ? 'amber'
                : '',
        ].join(' '),
      },
    }
  })
  const chosen = selected ?? s.state
  const visible = edges.filter(
    (e) =>
      mode === 'Detailed' ||
      (mode === 'Selected state'
        ? e.previous === chosen
        : (e.input === 'TICK' && e.previous !== e.next) ||
          (e.input === 'OTP_BAD' && e.previous.endsWith('T3')) ||
          (e.previous === 'idle' && e.input === 'REQ_OTP')) ||
      (mode === 'Overview' &&
        e.previous === s.last?.previous &&
        e.input === s.last?.input),
  )
  const paths = visible
    .filter(
      (e, i) =>
        visible.findIndex((v) => v.previous === e.previous && v.next === e.next) === i,
    )
    .map((e) => {
      const group = visible.filter(
          (v) => v.previous === e.previous && v.next === e.next,
        ),
        active = group.some(
          (v) => v.previous === s.last?.previous && v.input === s.last?.input,
        )
      return {
        id: e.previous + '-' + e.next,
        source: e.previous,
        target: e.next,
        type: 'route',
        markerEnd: { type: MarkerType.ArrowClosed },
        animated: animate && active,
        style: { stroke: active ? '#51d7ff' : '#4c657b' },
        label: (
          <>
            {group.map((v) => (
              <span key={v.input}>
                {v.input} / {v.output}
              </span>
            ))}
          </>
        ),
      }
    })
  return (
    <section className="panel" id="diagram">
      <header>
        <Workflow />
        <h2>State Diagram</h2>
        <select
          aria-label="Graph mode"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          {['Overview', 'Detailed', 'Selected state'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </header>
      <div className="graphlabels">
        {columns.map((c) => (
          <small key={c}>{c}</small>
        ))}
      </div>
      <div className="graph">
        <ReactFlow
          nodes={nodes}
          edges={paths}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          minZoom={0.15}
          nodesDraggable={false}
          nodesConnectable={false}
          onNodeClick={(_, n) => select(n.id as MachineState)}
        >
          <Background gap={18} color="#344153" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <div className="inside">
        <p>
          ● Active state　 ◌ Previous state　 ··· Latest transition　 · Amber nodes
          indicate expiration
        </p>
        <label>
          Inspect state{' '}
          <select
            value={chosen}
            onChange={(e) => select(e.target.value as MachineState)}
          >
            {states.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>{' '}
        <span>{describe(chosen)}</span>
        <div className="chips">
          {edges
            .filter((e) => e.previous === chosen)
            .map((e) => (
              <code key={e.input}>
                {e.input} / {e.output} → {e.next}
              </code>
            ))}
        </div>
      </div>
    </section>
  )
}
export function Diagram(props: Parameters<typeof Graph>[0]) {
  return (
    <ReactFlowProvider>
      <Graph {...props} />
    </ReactFlowProvider>
  )
}

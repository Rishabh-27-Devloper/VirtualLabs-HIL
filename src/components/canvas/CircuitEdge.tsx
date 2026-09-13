// ============================================================
// VirtualLab-HIL — Custom Orthogonal Circuit Edge (Wire with Delete Button)
// ============================================================

import React, { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  type EdgeProps,
  getSmoothStepPath,
} from '@xyflow/react';
import { useCircuitStore } from '@/store/circuitStore';
import { Trash2 } from 'lucide-react';
import { logger } from '@/utils/logger';

export const CircuitEdge: React.FC<EdgeProps> = memo(({
  id,
  source,
  target,
  sourceHandleId,
  targetHandleId,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
}) => {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 10,
  });

  const simulationState = useCircuitStore((s) => s.simulationState);
  const performanceMode = useCircuitStore((s) => s.performanceMode);
  const selectedEdgeId = useCircuitStore((s) => s.selectedEdgeId);
  const removeEdge = useCircuitStore((s) => s.removeEdge);
  const selectEdge = useCircuitStore((s) => s.selectEdge);
  const theme = useCircuitStore((s) => s.theme);
  const isDark = theme === 'dark';
  const components = useCircuitStore((s) => s.components);
  const isRunning = simulationState.status === 'running';

  const isEdgeSelected = selected || selectedEdgeId === id;

  const componentStates = simulationState.componentStates;
  const srcPin = sourceHandleId || 'p';
  const tgtPin = targetHandleId || 'n';
  const srcState = componentStates?.[source];
  const tgtState = componentStates?.[target];

  // Use actual branch currents from MNA for correct direction.
  // Positive branchCurrent on source pin = current exits source pin = flows toward target (forward).
  const srcBranchCurrent = srcState?.branchCurrents?.[srcPin] ?? null;
  const tgtBranchCurrent = tgtState?.branchCurrents?.[tgtPin] ?? null;

  let currentMag = 0;
  let isForward = true;

  if (srcBranchCurrent !== null) {
    currentMag = Math.abs(srcBranchCurrent);
    isForward = srcBranchCurrent >= 0;
  } else if (tgtBranchCurrent !== null) {
    currentMag = Math.abs(tgtBranchCurrent);
    isForward = tgtBranchCurrent < 0;
  } else {
    const vSrc = srcState?.nodeRmsVoltages?.[srcPin] ?? Math.abs(srcState?.nodeVoltages?.[srcPin] ?? 0);
    const vTgt = tgtState?.nodeRmsVoltages?.[tgtPin] ?? Math.abs(tgtState?.nodeVoltages?.[tgtPin] ?? 0);
    if (components[target]?.kind === 'ground') {
      isForward = true;
    } else if (components[source]?.kind === 'ground') {
      isForward = false;
    } else {
      isForward = vSrc >= vTgt;
    }
    currentMag = Math.max(
      Math.abs(srcState?.nodeVoltages?.[srcPin] ?? 0),
      Math.abs(tgtState?.nodeVoltages?.[tgtPin] ?? 0)
    );
  }

  const hasCurrent = isRunning && !performanceMode && currentMag > 1e-6;

  const animDuration = currentMag > 0.05 ? '0.6s' : currentMag > 0.005 ? '0.8s' : '1.1s';
  const flowAnimation = hasCurrent
    ? isForward
      ? `wire-flow-fwd ${animDuration} linear infinite`
      : `wire-flow-rev ${animDuration} linear infinite`
    : undefined;

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeEdge(id);
  };

  return (
    <>
      <style>{`
        @keyframes wire-flow-fwd {
          from { stroke-dashoffset: 20; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes wire-flow-rev {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: 20; }
        }
      `}</style>

      {isEdgeSelected ? (
        <path
          d={edgePath}
          fill="none"
          stroke="#eab308"
          strokeWidth={8}
          strokeOpacity={0.45}
          className="pointer-events-none"
        />
      ) : isRunning && !performanceMode ? (
        <path
          d={edgePath}
          fill="none"
          stroke={isDark ? '#fb923c' : '#ea580c'}
          strokeWidth={7}
          strokeOpacity={hasCurrent ? 0.35 : 0.18}
          className="pointer-events-none"
        />
      ) : null}

      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={20}
        onClick={(e) => {
          e.stopPropagation();
          selectEdge(id);
          logger.info('canvas', `Selected wire: [${id}]. Press Delete or click trash icon to remove.`);
        }}
        className="cursor-pointer"
      />

      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: isEdgeSelected
            ? '#eab308'
            : isRunning
            ? isDark
              ? '#fb923c'
              : '#ea580c'
            : isDark
            ? '#38bdf8'
            : '#0284c7',
          strokeWidth: isEdgeSelected ? 3.5 : 2.5,
          strokeDasharray: hasCurrent ? '6, 4' : undefined,
          animation: flowAnimation,
        }}
      />

      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className={`nodrag nopan transition-all duration-150 z-30 ${
            isEdgeSelected
              ? 'opacity-100 scale-100'
              : 'opacity-0 hover:opacity-100 scale-90 hover:scale-100'
          }`}
        >
          <button
            onClick={handleDelete}
            className="flex items-center gap-1 px-2 py-1 rounded-full bg-red-600 hover:bg-red-500 text-white font-mono text-[10px] font-bold shadow-2xl border border-white/50 cursor-pointer transition transform hover:scale-110"
            title="Delete Wire Connection (or press Delete/Backspace)"
          >
            <Trash2 className="w-3 h-3" />
            <span>Del</span>
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
});

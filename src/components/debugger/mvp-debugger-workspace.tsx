"use client";

import type { Monaco, OnMount } from "@monaco-editor/react";
import { CaretRight, Pause, Play } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Handle,
  MarkerType,
  Position,
  getBezierPath,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "reactflow";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
});

const SPRING_PHYSICS = {
  type: "spring",
  stiffness: 300,
  damping: 30,
  mass: 1,
} as const;

const DEBUG_COLORS = {
  cyan: "#28C4D9",
  gold: "#FFD34F",
  green: "#77B05D",
  magenta: "#FF0057",
  lines: "rgba(255, 255, 255, 0.2)",
};

const initialCode = `int main() {
  int arr[6] = {3, 8, 2, 5, 9, 1};
  int ptr = 0;
  int total = 0;

  while (ptr < 6) {
    total = total + arr[ptr];
    ptr++;
  }

  printf("sum=%d\\n", total);
  return 0;
}`;

const initialUserInput = `{}`;

const controlButtonClass =
  "b3b-control-button inline-flex h-8 items-center gap-1.5 rounded-[4px] border px-3 text-[0.61rem] font-semibold uppercase tracking-[0.14em] transition-[transform,opacity,border-color,background-color] duration-150 disabled:cursor-not-allowed disabled:opacity-40";

type DebugAction = "step" | "continue" | "pause";
type RuntimeScalar = number | string;
type RuntimeInputValue = RuntimeScalar | RuntimeScalar[] | RuntimeScalar[][];

type CallFrame = {
  function: string;
  lineNumber: number;
  locals: Record<string, RuntimeScalar>;
};

type DebugResponse = {
  success: boolean;
  currentLine: number;
  currentFunction: string;
  currentStep: number;
  isFinished: boolean;
  isPaused: boolean;
  variables: Record<string, RuntimeScalar>;
  arrays: Record<string, RuntimeScalar[]>;
  callStack: CallFrame[];
  output: string;
  error?: string;
};

type MemoryNodeData = {
  label: string;
  value: string;
  annotation?: string;
  flavor: "pointer" | "value" | "array";
  isActive: boolean;
};

type DataFlowEdge = {
  isActive: boolean;
};

type MemoryNodeMeta = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type PointerLink = {
  variableName: string;
  sourceNodeId: string;
  targetArrayName: string;
  targetNodeId: string;
  index: number;
};

type BridgePath = {
  d: string;
  active: boolean;
};

function MemoryRectNode({ data }: NodeProps<MemoryNodeData>) {
  const flavorClass = data.flavor === "array" ? "b3b-node-array" : data.flavor === "pointer" ? "b3b-node-pointer" : "b3b-node-value";

  return (
    <motion.article
      layout
      transition={SPRING_PHYSICS}
      className={`b3b-memory-node ${flavorClass} ${data.isActive ? "is-active" : ""}`}
      animate={{
        opacity: data.isActive ? 1 : 0.84,
        scale: data.isActive ? 1.012 : 1,
      }}
    >
      <Handle type="target" position={Position.Left} className="b3b-flow-handle" />
      <Handle type="source" position={Position.Right} className="b3b-flow-handle" />
      <p className="b3b-memory-name">{data.label}</p>
      <p className="b3b-memory-value">{data.value}</p>
      {data.annotation ? <p className="b3b-memory-note">{data.annotation}</p> : null}
    </motion.article>
  );
}

function AnimatedDataEdge({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps<DataFlowEdge>) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const isActive = Boolean(data?.isActive);
  const stroke = isActive ? DEBUG_COLORS.cyan : DEBUG_COLORS.lines;

  return (
    <motion.path
      d={edgePath}
      fill="none"
      stroke={stroke}
      strokeWidth={isActive ? 2 : 1.5}
      strokeDasharray="8 6"
      animate={{
        strokeDashoffset: [-36, 0],
        opacity: isActive ? [0.45, 0.95, 0.45] : [0.2, 0.5, 0.2],
      }}
      transition={{
        duration: isActive ? 1.2 : 2,
        repeat: Number.POSITIVE_INFINITY,
        ease: "linear",
      }}
      style={{
        filter: isActive ? "drop-shadow(0 0 10px rgba(40, 196, 217, 0.35))" : "none",
      }}
    />
  );
}

const nodeTypes = {
  memory: MemoryRectNode,
};

const edgeTypes = {
  data: AnimatedDataEdge,
};

function parseUserInput(rawInput: string): Record<string, RuntimeInputValue> {
  const trimmedInput = rawInput.trim();
  if (trimmedInput.length === 0) {
    return {};
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmedInput);
  } catch {
    throw new Error('User input must be valid JSON. Example: {"target": 6}');
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("User input must be a JSON object.");
  }

  const entries = Object.entries(parsed as Record<string, unknown>);
  const normalized: Record<string, RuntimeInputValue> = {};
  for (const [key, value] of entries) {
    normalized[key] = normalizeInputValue(value, key);
  }

  return normalized;
}

function normalizeInputValue(value: unknown, key: string): RuntimeInputValue {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    return value;
  }

  if (!Array.isArray(value)) {
    throw new Error(`Unsupported input type for "${key}". Use number, string, array, or matrix.`);
  }

  if (value.length === 0) {
    return [];
  }

  const vector: RuntimeScalar[] = [];
  const matrix: RuntimeScalar[][] = [];
  let hasScalarEntries = false;
  let hasNestedRows = false;

  for (const entry of value) {
    if (typeof entry === "number" && Number.isFinite(entry)) {
      hasScalarEntries = true;
      vector.push(entry);
      continue;
    }

    if (typeof entry === "string") {
      hasScalarEntries = true;
      vector.push(entry);
      continue;
    }

    if (!Array.isArray(entry)) {
      throw new Error(`Invalid array input for "${key}". Use only numbers/strings or rows of numbers/strings.`);
    }

    const row: RuntimeScalar[] = [];
    for (const cell of entry) {
      if (typeof cell === "number" && Number.isFinite(cell)) {
        row.push(cell);
        continue;
      }

      if (typeof cell === "string") {
        row.push(cell);
        continue;
      }

      throw new Error(`Matrix "${key}" supports only numbers or strings.`);
    }

    hasNestedRows = true;
    matrix.push(row);
  }

  if (hasScalarEntries && hasNestedRows) {
    throw new Error(`Input "${key}" cannot mix scalar items and nested rows.`);
  }

  return hasNestedRows ? matrix : vector;
}

function isLikelyPointerVariable(name: string): boolean {
  return /(ptr|pointer|head|tail|cursor|index|idx|left|right|iter|current)/i.test(name);
}

function findPointerTarget(name: string, value: RuntimeScalar, arrays: Array<[string, RuntimeScalar[]]>): { arrayName: string; index: number } | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    return null;
  }

  if (!isLikelyPointerVariable(name)) {
    return null;
  }

  const variableKey = name.toLowerCase();
  for (const [arrayName, elements] of arrays) {
    if (variableKey.includes(arrayName.toLowerCase()) && value < elements.length) {
      return { arrayName, index: value };
    }
  }

  for (const [arrayName, elements] of arrays) {
    if (value < elements.length) {
      return { arrayName, index: value };
    }
  }

  return null;
}

function summarizeArray(values: RuntimeScalar[]): string {
  const preview = values.slice(0, 8).map(String);
  const suffix = values.length > 8 ? " ..." : "";
  return `[ ${preview.join("  ")} ${suffix}]`;
}

export function MvpDebuggerWorkspace() {
  const [code, setCode] = useState(initialCode);
  const [userInput, setUserInput] = useState(initialUserInput);
  const [state, setState] = useState<DebugResponse | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [hoveredSymbol, setHoveredSymbol] = useState<string | null>(null);
  const [hoveredLine, setHoveredLine] = useState<number | null>(null);
  const [bridgePath, setBridgePath] = useState<BridgePath | null>(null);
  const [overlayVersion, setOverlayVersion] = useState(0);

  const codeRef = useRef(initialCode);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const memoryCanvasRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decorationIdsRef = useRef<string[]>([]);
  const monacoDisposablesRef = useRef<Array<{ dispose: () => void }>>([]);

  const variables = useMemo(() => Object.entries(state?.variables ?? {}), [state?.variables]);
  const arrays = useMemo(() => Object.entries(state?.arrays ?? {}), [state?.arrays]);
  const statusLabel = state?.isFinished ? "finished" : state?.isPaused ? "paused" : state ? "running" : "idle";
  const hoveredKey = hoveredSymbol?.toLowerCase() ?? null;

  const refreshOverlay = useCallback(() => {
    setOverlayVersion((previous) => previous + 1);
  }, []);

  const pointerLinks = useMemo<PointerLink[]>(() => {
    return variables
      .map(([name, value]) => {
        const target = findPointerTarget(name, value, arrays);
        if (!target) {
          return null;
        }

        return {
          variableName: name,
          sourceNodeId: `var:${name}`,
          targetArrayName: target.arrayName,
          targetNodeId: `arr:${target.arrayName}`,
          index: target.index,
        };
      })
      .filter((entry): entry is PointerLink => entry !== null);
  }, [arrays, variables]);

  const activePointerLink = useMemo(() => {
    if (!hoveredKey) {
      return null;
    }

    return (
      pointerLinks.find(
        (link) => link.variableName.toLowerCase() === hoveredKey || link.targetArrayName.toLowerCase() === hoveredKey,
      ) ?? null
    );
  }, [hoveredKey, pointerLinks]);

  const memoryGraph = useMemo(() => {
    const nodes: Node<MemoryNodeData>[] = [];
    const edges: Edge<DataFlowEdge>[] = [];
    const nodeBySymbol = new Map<string, MemoryNodeMeta>();
    const pointerByVariable = new Map<string, PointerLink>();

    pointerLinks.forEach((link) => {
      pointerByVariable.set(link.variableName.toLowerCase(), link);
    });

    variables.forEach(([name, value], index) => {
      const id = `var:${name}`;
      const width = 232;
      const height = 84;
      const x = 24;
      const y = 30 + index * 102;
      const variableKey = name.toLowerCase();
      const pointerLink = pointerByVariable.get(variableKey);
      const isActive = hoveredKey === variableKey || activePointerLink?.sourceNodeId === id;

      nodes.push({
        id,
        type: "memory",
        position: { x, y },
        data: {
          label: name,
          value: String(value),
          annotation: pointerLink ? `points to ${pointerLink.targetArrayName}[${pointerLink.index}]` : undefined,
          flavor: pointerLink ? "pointer" : "value",
          isActive,
        },
        draggable: false,
        selectable: false,
        connectable: false,
      });

      nodeBySymbol.set(variableKey, { id, x, y, width, height });
    });

    arrays.forEach(([name, value], index) => {
      const id = `arr:${name}`;
      const width = 282;
      const height = 100;
      const x = 310;
      const y = 30 + index * 124;
      const arrayKey = name.toLowerCase();
      const isActive = hoveredKey === arrayKey || activePointerLink?.targetNodeId === id;

      nodes.push({
        id,
        type: "memory",
        position: { x, y },
        data: {
          label: `${name}[${value.length}]`,
          value: summarizeArray(value),
          flavor: "array",
          isActive,
        },
        draggable: false,
        selectable: false,
        connectable: false,
      });

      nodeBySymbol.set(arrayKey, { id, x, y, width, height });
    });

    pointerLinks.forEach((link) => {
      const isActive = activePointerLink?.sourceNodeId === link.sourceNodeId;
      edges.push({
        id: `edge:${link.sourceNodeId}->${link.targetNodeId}`,
        source: link.sourceNodeId,
        target: link.targetNodeId,
        type: "data",
        sourceHandle: null,
        targetHandle: null,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isActive ? DEBUG_COLORS.cyan : "rgba(255,255,255,0.38)",
        },
        data: {
          isActive,
        },
      });
    });

    return {
      nodes,
      edges,
      nodeBySymbol,
    };
  }, [activePointerLink, arrays, hoveredKey, pointerLinks, variables]);

  const callStack = useMemo<CallFrame[]>(() => {
    if (!state) {
      return [];
    }

    if (state.callStack && state.callStack.length > 0) {
      return state.callStack;
    }

    return [
      {
        function: state.currentFunction,
        lineNumber: state.currentLine,
        locals: state.variables,
      },
    ];
  }, [state]);

  function syncActiveLineDecoration(lineNumber?: number) {
    const editor = editorRef.current;
    const monaco = monacoRef.current;

    if (!editor || !monaco) {
      return;
    }

    const decorations =
      typeof lineNumber === "number" && lineNumber > 0
        ? [
            {
              range: new monaco.Range(lineNumber, 1, lineNumber, 1),
              options: {
                isWholeLine: true,
                className: "debugger-active-line",
              },
            },
          ]
        : [];

    decorationIdsRef.current = editor.deltaDecorations(decorationIdsRef.current, decorations);
  }

  useEffect(() => {
    syncActiveLineDecoration(state?.currentLine);
    refreshOverlay();
  }, [refreshOverlay, state?.currentLine]);

  useEffect(() => {
    return () => {
      for (const disposable of monacoDisposablesRef.current) {
        disposable.dispose();
      }
    };
  }, []);

  useEffect(() => {
    refreshOverlay();
  }, [refreshOverlay, hoveredLine, hoveredSymbol, memoryGraph.nodes.length, state?.currentStep]);

  useEffect(() => {
    function handleResize() {
      refreshOverlay();
    }

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [refreshOverlay]);

  useEffect(() => {
    const scene = sceneRef.current;
    const memoryCanvas = memoryCanvasRef.current;
    const editor = editorRef.current;

    if (!scene || !memoryCanvas || !editor) {
      setBridgePath(null);
      return;
    }

    const lineNumber = hoveredLine ?? state?.currentLine ?? null;
    if (!lineNumber || lineNumber <= 0) {
      setBridgePath(null);
      return;
    }

    const editorPoint = editor.getScrolledVisiblePosition({
      lineNumber,
      column: 1,
    });

    const editorDom = editor.getDomNode();
    if (!editorPoint || !editorDom) {
      setBridgePath(null);
      return;
    }

    let symbolForTarget: string | null = null;

    if (hoveredKey && memoryGraph.nodeBySymbol.has(hoveredKey)) {
      symbolForTarget = hoveredKey;
    }

    if (!symbolForTarget && variables.length > 0) {
      symbolForTarget = variables[0][0].toLowerCase();
    }

    if (!symbolForTarget && arrays.length > 0) {
      symbolForTarget = arrays[0][0].toLowerCase();
    }

    if (!symbolForTarget) {
      setBridgePath(null);
      return;
    }

    const targetNode = memoryGraph.nodeBySymbol.get(symbolForTarget);
    if (!targetNode) {
      setBridgePath(null);
      return;
    }

    const sceneRect = scene.getBoundingClientRect();
    const editorRect = editorDom.getBoundingClientRect();
    const memoryRect = memoryCanvas.getBoundingClientRect();

    const sourceX = editorRect.right - sceneRect.left - 10;
    const sourceY = editorRect.top - sceneRect.top + editorPoint.top + editorPoint.height / 2;

    const targetX = memoryRect.left - sceneRect.left + targetNode.x + targetNode.width / 2;
    const targetY = memoryRect.top - sceneRect.top + targetNode.y + targetNode.height / 2;

    const bendX = sourceX + (targetX - sourceX) * 0.56;

    setBridgePath({
      d: `M ${sourceX} ${sourceY} C ${bendX} ${sourceY}, ${bendX} ${targetY}, ${targetX} ${targetY}`,
      active: Boolean(hoveredKey),
    });
  }, [arrays, hoveredKey, hoveredLine, memoryGraph.nodeBySymbol, overlayVersion, state?.currentLine, variables]);

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    monaco.editor.defineTheme("manim-void", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "28C4D9" },
        { token: "number", foreground: "FFD34F" },
        { token: "string", foreground: "77B05D" },
      ],
      colors: {
        "editor.background": "#111111",
        "editor.foreground": "#e8e8e8",
        "editorLineNumber.foreground": "#676d73",
        "editorLineNumber.activeForeground": "#ffd34f",
        "editorCursor.foreground": "#28C4D9",
        "editor.selectionBackground": "#1f3f44",
        "editor.inactiveSelectionBackground": "#1a2f33",
        "editor.lineHighlightBackground": "#111111",
        "editorGutter.background": "#111111",
      },
    });

    monaco.editor.setTheme("manim-void");

    editor.updateOptions({
      readOnly: false,
      domReadOnly: false,
      minimap: { enabled: false },
      glyphMargin: false,
      folding: false,
      fontFamily: "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: 13,
      lineNumbersMinChars: 3,
      lineDecorationsWidth: 12,
      renderLineHighlight: "none",
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true,
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      tabSize: 2,
      insertSpaces: true,
      padding: { top: 14, bottom: 14 },
      wordWrap: "off",
      bracketPairColorization: { enabled: false },
      scrollbar: {
        verticalScrollbarSize: 8,
        horizontalScrollbarSize: 8,
      },
    });

    codeRef.current = editor.getValue();
    syncActiveLineDecoration(state?.currentLine);

    for (const disposable of monacoDisposablesRef.current) {
      disposable.dispose();
    }

    monacoDisposablesRef.current = [
      editor.onDidLayoutChange(() => {
        refreshOverlay();
      }),
      editor.onDidScrollChange(() => {
        refreshOverlay();
      }),
      editor.onMouseMove((event) => {
        const position = event.target.position;
        if (!position) {
          setHoveredSymbol((current) => (current === null ? current : null));
          return;
        }

        const model = editor.getModel();
        const word = model?.getWordAtPosition(position);

        setHoveredLine((current) => (current === position.lineNumber ? current : position.lineNumber));
        setHoveredSymbol((current) => {
          const next = word?.word ?? null;
          return current === next ? current : next;
        });
        refreshOverlay();
      }),
      editor.onMouseLeave(() => {
        setHoveredSymbol(null);
        setHoveredLine(null);
        refreshOverlay();
      }),
    ];

    editor.focus();
    refreshOverlay();
  };

  async function runAction(action: DebugAction) {
    let parsedUserInput: Record<string, RuntimeInputValue>;
    try {
      parsedUserInput = parseUserInput(userInput);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid user input.";
      setNetworkError(message);
      return;
    }

    setIsRunning(true);
    setNetworkError(null);

    try {
      const liveCode = editorRef.current?.getValue() ?? codeRef.current;
      codeRef.current = liveCode;

      const response = await fetch("/api/debug/step", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: liveCode,
          action,
          testInput: parsedUserInput,
          currentStep: state?.currentStep ?? 0,
          maxSteps: action === "continue" ? 6000 : undefined,
        }),
      });

      const payload = (await response.json()) as DebugResponse;
      if (!response.ok || !payload.success) {
        setNetworkError(payload.error ?? "Debug request failed.");
        return;
      }

      setState(payload);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not connect to debug endpoint.";
      setNetworkError(message);
    } finally {
      setIsRunning(false);
    }
  }

  function handleCodeChange(nextCode: string | undefined) {
    const normalizedCode = nextCode ?? "";
    setCode(normalizedCode);
    codeRef.current = normalizedCode;
    setState(null);
    setNetworkError(null);
    setHoveredSymbol(null);
    setHoveredLine(null);
    refreshOverlay();
  }

  const hoverDescription =
    hoveredSymbol && activePointerLink && activePointerLink.variableName.toLowerCase() === hoveredSymbol.toLowerCase()
      ? `${activePointerLink.variableName} points to ${activePointerLink.targetArrayName}[${activePointerLink.index}]`
      : hoveredSymbol
        ? `Hovering symbol: ${hoveredSymbol}`
        : "Hover a pointer-like variable in code to light up its memory path.";

  return (
    <div className="debugger-void">
      <div className="b3b-ambient-orb b3b-ambient-orb-cyan" aria-hidden />
      <div className="b3b-ambient-orb b3b-ambient-orb-gold" aria-hidden />

      <div ref={sceneRef} className="b3b-scene-frame">
        <svg className="b3b-bridge-layer" aria-hidden>
          {bridgePath ? (
            <motion.path
              d={bridgePath.d}
              fill="none"
              stroke={bridgePath.active ? DEBUG_COLORS.cyan : DEBUG_COLORS.lines}
              strokeWidth={bridgePath.active ? 2 : 1.5}
              strokeDasharray="7 6"
              animate={{
                strokeDashoffset: [-34, 0],
                opacity: bridgePath.active ? [0.4, 0.95, 0.4] : [0.2, 0.55, 0.2],
              }}
              transition={{
                duration: bridgePath.active ? 1.1 : 1.8,
                repeat: Number.POSITIVE_INFINITY,
                ease: "linear",
              }}
              style={{
                filter: bridgePath.active ? "drop-shadow(0 0 11px rgba(40, 196, 217, 0.35))" : "none",
              }}
            />
          ) : null}
        </svg>

        <section className="b3b-source-stage">
          <header className="b3b-stage-header">
            <div className="b3b-stage-title-wrap">
              <p className="b3b-stage-label">Source Stage</p>
              <p className="b3b-stage-meta">
                line {state?.currentLine ?? "-"} • {statusLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void runAction("step")}
                disabled={isRunning}
                className={`${controlButtonClass} b3b-control-primary`}
              >
                <CaretRight size={11} weight="fill" />
                Step
              </button>
              <button
                type="button"
                onClick={() => void runAction("continue")}
                disabled={isRunning}
                className={`${controlButtonClass} b3b-control-secondary`}
              >
                <Play size={11} weight="fill" />
                Continue
              </button>
              <button
                type="button"
                onClick={() => void runAction("pause")}
                disabled={isRunning}
                className={`${controlButtonClass} b3b-control-secondary`}
              >
                <Pause size={11} weight="fill" />
                Pause
              </button>
              <button
                type="button"
                onClick={() => {
                  setState(null);
                  setNetworkError(null);
                  setHoveredLine(null);
                  setHoveredSymbol(null);
                  refreshOverlay();
                }}
                className={`${controlButtonClass} b3b-control-ghost`}
              >
                Reset
              </button>
            </div>
          </header>

          <div
            className="b3b-monaco-shell"
            onMouseDown={() => {
              editorRef.current?.focus();
            }}
          >
            <MonacoEditor
              defaultLanguage="c"
              language="c"
              path="main.c"
              value={code}
              theme="manim-void"
              onMount={handleEditorMount}
              onChange={handleCodeChange}
              height="100%"
              loading={<div className="p-4 font-mono text-sm text-[rgba(255,255,255,0.72)]">Loading source stage...</div>}
              options={{
                automaticLayout: true,
              }}
            />
          </div>

          <footer className="b3b-stage-footer">
            <div className="space-y-2">
              <p className="b3b-stage-label">Input (JSON)</p>
              <textarea
                value={userInput}
                onChange={(event) => setUserInput(event.target.value)}
                spellCheck={false}
                className="b3b-input-area"
              />
            </div>
            <p className="b3b-hover-note">{hoverDescription}</p>
          </footer>
        </section>

        <section className="b3b-visual-stage">
          <header className="b3b-stage-header">
            <div className="b3b-stage-title-wrap">
              <p className="b3b-stage-label">Memory Canvas</p>
              <p className="b3b-stage-meta">step {state?.currentStep ?? 0} • {state?.currentFunction ?? "global"}</p>
            </div>
            <div className="b3b-stage-kpis">
              <span>{variables.length} vars</span>
              <span>{arrays.length} arrays</span>
            </div>
          </header>

          <div className="b3b-visual-grid">
            <div ref={memoryCanvasRef} className="b3b-memory-canvas b3b-memory-flow">
              <ReactFlow
                nodes={memoryGraph.nodes}
                edges={memoryGraph.edges}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                defaultViewport={{ x: 0, y: 0, zoom: 1 }}
                minZoom={1}
                maxZoom={1}
                panOnDrag={false}
                zoomOnScroll={false}
                zoomOnPinch={false}
                zoomOnDoubleClick={false}
                elementsSelectable={false}
                nodesDraggable={false}
                nodesConnectable={false}
                preventScrolling={false}
                proOptions={{ hideAttribution: true }}
                fitView={false}
              >
                <Background gap={30} size={1.4} color="rgba(255,255,255,0.08)" />
              </ReactFlow>
            </div>

            <aside className="b3b-call-stack-rail">
              <p className="b3b-stage-label">Call Stack</p>
              <LayoutGroup>
                <motion.ul layout className="b3b-call-stack-list">
                  <AnimatePresence initial={false}>
                    {callStack.length === 0 ? (
                      <motion.li
                        key="idle"
                        layout
                        initial={{ y: -16, opacity: 0 }}
                        animate={{ y: 0, opacity: 0.6 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={SPRING_PHYSICS}
                        className="b3b-call-frame"
                      >
                        <p className="b3b-call-function">(idle)</p>
                        <p className="b3b-call-line">No active frame.</p>
                      </motion.li>
                    ) : (
                      callStack.map((frame, index) => {
                        const localPreview = Object.entries(frame.locals)
                          .slice(0, 3)
                          .map(([name, value]) => `${name}=${String(value)}`)
                          .join("  •  ");

                        return (
                          <motion.li
                            key={`${frame.function}:${index}`}
                            layout
                            initial={{ y: -24, opacity: 0 }}
                            animate={{ y: 0, opacity: 1, scale: 1 }}
                            exit={{ scale: 0.8, opacity: 0, y: -8 }}
                            transition={SPRING_PHYSICS}
                            className="b3b-call-frame"
                          >
                            <p className="b3b-call-function">{frame.function}()</p>
                            <p className="b3b-call-line">line {frame.lineNumber > 0 ? frame.lineNumber : "-"}</p>
                            {localPreview.length > 0 ? <p className="b3b-call-locals">{localPreview}</p> : null}
                          </motion.li>
                        );
                      })
                    )}
                  </AnimatePresence>
                </motion.ul>
              </LayoutGroup>
            </aside>
          </div>

          <footer className="b3b-output-pane">
            <p className="b3b-stage-label">Program Output</p>
            <pre className="b3b-output-text">{state?.output || "(no output yet)"}</pre>
            {networkError ? <p className="b3b-error-chip">{networkError}</p> : null}
          </footer>
        </section>
      </div>
    </div>
  );
}

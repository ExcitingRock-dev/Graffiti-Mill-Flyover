import { Canvas } from "@react-three/fiber";
import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Building } from "../src/flyover/Building";
import { loadFacadeTextures, type FacadeTextures } from "../src/flyover/useFacadeTextures";
import { ExportGlb } from "./ExportGlb";
import { FlyControls, VIEWS } from "./FlyControls";
import { LEVELS, SectionCut, cutHeight, planView } from "./SectionCut";

// Same look as the Remotion scene (Flyover.tsx)
const PAPER_GROUND = "#efede7";
const GRID_LINE = "#cfcbc0";

const useTextures = () => {
  const [textures, setTextures] = useState<FacadeTextures | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // same drawings as the Remotion scene, window holes included
    loadFacadeTextures((file) => import.meta.env.BASE_URL + file)
      .then(setTextures)
      .catch((e) => setError(String(e)));
  }, []);
  return { textures, error };
};

const HELP = [
  ["W A S D", "move"],
  ["E / Space", "up"],
  ["Q / C", "down"],
  ["Shift", "fast"],
  ["Left-drag", "look around"],
  ["Right-drag", "orbit what you clicked"],
  ["Middle-drag", "pan"],
  ["Wheel", "zoom toward the cursor"],
  ["1–" + VIEWS.length, VIEWS.map((v, i) => `${i + 1} ${v.name}`).join(" · ")],
  ["R", "reset"],
  ["[ / ]", "floor plan down / up (buttons top right)"],
  ["0", "whole building"],
  ["H", "hide this panel"],
];

const panel: React.CSSProperties = {
  position: "absolute",
  background: "rgba(29, 31, 34, 0.78)",
  color: "#f4f1ea",
  borderRadius: 6,
  padding: "10px 14px",
  fontSize: 13,
  pointerEvents: "none",
};

const levelButton = (on: boolean): React.CSSProperties => ({
  background: on ? "#f4f1ea" : "transparent",
  color: on ? "#1d1f22" : "#f4f1ea",
  border: "1px solid #f4f1ea",
  borderRadius: 4,
  padding: "3px 8px",
  font: "inherit",
  cursor: "pointer",
});

const App: React.FC = () => {
  const { textures, error } = useTextures();
  const readout = useRef<HTMLDivElement>(null);
  const [help, setHelp] = useState(true);
  // index into LEVELS of the floor plan shown, or null for the whole building
  const [level, setLevel] = useState<number | null>(null);
  const showLevel = (i: number | null) => {
    setLevel(i);
    if (i === null) return;
    const v = planView(LEVELS[i], window.innerWidth / window.innerHeight);
    (window as unknown as { flyTo: (p: typeof v.pos, l: typeof v.look) => void }).flyTo(v.pos, v.look);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code === "KeyH") setHelp((h) => !h);
      if (e.key === "0") setLevel(null);
      if (e.key === "]" || e.key === "[") {
        const up = e.key === "]";
        setLevel((cur) => {
          const next = cur === null ? (up ? 0 : LEVELS.length - 1) : Math.max(0, Math.min(LEVELS.length - 1, cur + (up ? 1 : -1)));
          // keep the camera where it is; just move the cut
          return next;
        });
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  if (error) return <div style={{ padding: 24 }}>Could not load facade drawings: {error}</div>;
  if (!textures) return <div style={{ padding: 24 }}>Loading facade drawings…</div>;
  return (
    <>
      <Canvas
        camera={{ fov: 50, near: 0.5, far: 6000 }}
        gl={{ antialias: true }}
        linear={false}
        style={{ position: "absolute", inset: 0 }}
      >
        <fog attach="fog" args={[PAPER_GROUND, 700, 1900]} />
        <ambientLight intensity={1.6} />
        <directionalLight position={[-200, 400, 300]} intensity={1.4} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[110, 0, -30]}>
          <planeGeometry args={[4000, 4000]} />
          <meshBasicMaterial color={PAPER_GROUND} />
        </mesh>
        <gridHelper args={[1200, 60, GRID_LINE, GRID_LINE]} position={[110, 0.1, -30]} />
        <ExportGlb>
          <Building textures={textures} />
        </ExportGlb>
        <SectionCut cutY={level === null ? null : cutHeight(LEVELS[level])} />
        <FlyControls onReadout={(t) => readout.current && (readout.current.textContent = t)} />
      </Canvas>
      <div ref={readout} style={{ ...panel, left: 16, bottom: 16, fontVariantNumeric: "tabular-nums" }} />
      <div style={{ ...panel, right: 16, top: 16, pointerEvents: "auto", display: "flex", gap: 4, alignItems: "center" }}>
        <span style={{ marginRight: 6 }}>Floor plan</span>
        {LEVELS.map((l, i) => (
          <button key={l.name} style={levelButton(level === i)} onClick={(e) => (e.currentTarget.blur(), showLevel(i))}>
            {l.name}
          </button>
        ))}
        <button style={levelButton(level === null)} onClick={(e) => (e.currentTarget.blur(), showLevel(null))}>
          All
        </button>
      </div>
      {help ? (
        <div style={{ ...panel, left: 16, top: 16, lineHeight: 1.55 }}>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>Graffiti Mill · Explore</div>
          {HELP.map(([key, what]) => (
            <div key={key}>
              <b style={{ display: "inline-block", minWidth: 96 }}>{key}</b>
              {what}
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

import * as THREE from "three";
import {
  CMU_BLOCK,
  CORRUGATED_INFILL,
  GX,
  GZ,
  MAIN_CLEAR_BELOW,
  HM_DOOR,
  SOUTH_L1,
  SOUTH_L1_OPEN,
  SOUTH_L2,
  SOUTH_L4,
  STONE_SILL,
  STOREFRONT_DOOR,
  TAN_BRICK,
  WINDOW_COLORS,
  WINDOW_SETTINGS,
  WINDOW_SYSTEMS,
  WEST_L1,
  WEST_L1_RETURN,
  WEST_L1_SF,
  WEST_L3,
  WEST_HM_DOORS,
  EAST_HM_DOOR,
  STAIR1_NORTH_DOOR,
  TOWER,
  WING_WEST,
  WING_ROOF,
  NEW_PRECAST,
  NORTH_PRECAST_DOORS,
  PM4,
} from "./plan";
import { BoxXYZ, C as PALETTE } from "./Massing";
import { DRAWING_PROUD, PM_GYP_BOXES } from "./windowGeometry";

// A402 (SOUTH_L1 / SOUTH_L2 / SOUTH_L4 in plan.ts): the corrugated metal
// infill on its stone sills beside the Level 1 and 4 overhead doors and
// around door 205 on Level 2, and the black hollow metal doors 205 and 400.
// The masonry facades are open there (BRICK_FACADES); the overhead doors
// themselves are windows (Windows.tsx).
type Range = [number, number];
const L = SOUTH_L4;
// in each part's frame: the wall line (the core's face) at x = core, outside
// toward -x, along the wall z; wall S by default (OnWallW turns them onto the
// west wall)
const S_CORE = GX.g2;
const faceOf = (core: number) => core - DRAWING_PROUD; // the masonry face
// faces that would land in another part's plane are held off it by this
// much, so the two don't flicker
const GAP = 0.005;

// a corrugated infill panel between z[0] and z[1], on its stone sill (its
// top y[0]), up to y[1]; returns: whether a window's wall return reaches into
// the opening at that end (the J trim covers it); sillEnd: where the sill
// stops if short of z[1]; sillH: the sill's height if not STONE_SILL.h;
// door: an HM door's frame (z, and its head) cut through the panel and sill;
// sillBack: how far in the sill runs if not to the wall line (to a storefront
// frame set deeper)
export const CorrugatedInfill: React.FC<{
  z: Range;
  y: Range;
  returns: [boolean, boolean];
  sillEnd?: number;
  sillH?: number;
  door?: { z: Range; head: number };
  sillBack?: number;
  core?: number;
}> = ({ z, y: [sillTop, top], returns, sillEnd, sillH = STONE_SILL.h, door, sillBack, core = S_CORE }) => {
  const CORE = core;
  const FACE = faceOf(core);
  const C = CORRUGATED_INFILL;
  const J = C.jTrim;
  const y: Range = [sillTop + GAP, top];
  const back = CORE - 0.03;
  const r0 = returns[0] ? C.windowReturn : 0;
  const r1 = returns[1] ? C.windowReturn : 0;
  // a window's return face is CMU_BLOCK.mortarSet + 0.01 behind the masonry
  // face; the trims stand J.proud in front of that
  const jx: Range = [FACE + CMU_BLOCK.mortarSet + 0.01 - J.proud, back];
  const w0 = z[0] + r0 + J.face; // inside edge of the west trim
  const e0 = z[1] - r1 - J.face; // and of the east trim
  const ribs: number[] = [];
  for (let u = w0 + C.pitch / 2; u < e0 - C.rib / 2; u += C.pitch) ribs.push(u);
  // J trim also captures the panel along the door frame: its jambs (where
  // the frame isn't at the panel's end) and its head
  const dj: Range | undefined = door && [door.z[0] > w0 ? door.z[0] - J.face : door.z[0], door.z[1] < e0 ? door.z[1] + J.face : door.z[1]];
  const doorTop = door ? door.head + J.face : 0;
  // trims: [z, y]
  const trims: [Range, Range][] = [
    [[z[0] + GAP, w0], dj && dj[0] <= w0 ? [doorTop, top] : y], // west
    [[e0, z[1] - GAP], dj && dj[1] >= e0 ? [doorTop, top] : y], // east
    [[w0, e0], [top - J.face, top - GAP]], // head
  ];
  if (door && dj) {
    trims.push([[Math.max(dj[0], w0), Math.min(dj[1], e0)], [door.head + GAP, doorTop]]); // over the door
    if (dj[0] < door.z[0]) trims.push([[dj[0], door.z[0] - GAP], [y[0], door.head + GAP]]);
    if (dj[1] > door.z[1]) trims.push([[door.z[1] + GAP, dj[1]], [y[0], door.head + GAP]]);
  }
  // the panel and sill in pieces around the door: [z, y bottom]
  const inDoor = (u: number) => dj !== undefined && u > dj[0] - C.rib / 2 && u < dj[1] + C.rib / 2;
  const panelZ: Range = [z[0] + r0 + GAP, z[1] - r1 - GAP];
  const panels: [Range, number][] = door
    ? [
        [[panelZ[0], door.z[0]], y[0]],
        [[door.z[0], door.z[1]], door.head + GAP],
        [[door.z[1], panelZ[1]], y[0]],
      ]
    : [[panelZ, y[0]]];
  // (a door at the panel's end leaves nothing on that side)
  const wide = (r: Range) => r[1] - r[0] > GAP;
  const sillZ: Range = [z[0] + GAP, (sillEnd ?? z[1]) - GAP];
  const sills = (door ? ([[sillZ[0], door.z[0] - GAP], [door.z[1] + GAP, sillZ[1]]] as Range[]) : [sillZ]).filter(wide);
  return (
    <group>
      {panels.filter(([pz]) => wide(pz)).map(([pz, y0]) => (
        <BoxXYZ key={pz[0]} x={[back, CORE]} y={[y0, top]} z={pz} color={C.color} lineColor="none" />
      ))}
      {/* black J trim, its edges drawn so it reads against the panel */}
      {trims.map(([tz, ty]) => (
        <BoxXYZ key={`${tz[0]} ${ty[0]}`} x={jx} y={ty} z={tz} color={J.color} lineColor={J.edge} />
      ))}
      {ribs.map((u) => (
        <BoxXYZ
          key={u}
          x={[back - C.depth, back]}
          y={inDoor(u) ? [doorTop, top] : y}
          z={[u - C.rib / 2, u + C.rib / 2]}
          color={C.color}
          lineColor="#4a4641"
        />
      ))}
      {sills.map((sz) => (
        <BoxXYZ
          key={sz[0]}
          x={[FACE - STONE_SILL.proud, sillBack ?? CORE]}
          y={[sillTop - sillH, sillTop]}
          z={sz}
          color={STONE_SILL.color}
        />
      ))}
    </group>
  );
};

// HM_DOOR in an opening z u, from its sill y[0] to the frame's head y[1];
// hinge: the side the leaf hangs on, seen from outside (left is -z, west)
// fg: a full glass leaf (A910 type FG: stiles, top and bottom rails, glass
// between); transom: the jambs run on up to top, a bar of its own height over
// the leaf (head is the bar's top), glass above it; swing "in": the leaf at
// the frame's inside, hinges not seen from outside
type HMDoorProps = {
  u: Range;
  y: Range;
  hinge: "left" | "right";
  core?: number;
  fg?: { stile: number; top: number; bottom: number };
  transom?: { top: number; bar: number };
  swing?: "in" | "out";
};
const HMDoor: React.FC<HMDoorProps> = ({ u: [u0, u1], y: [y0, head], hinge, core = S_CORE, fg, transom, swing = "out" }) => {
  const FACE = faceOf(core);
  const D = HM_DOOR;
  const f = D.frame.face;
  const bar = transom ? transom.bar : f;
  const frameX: Range = [FACE, FACE + D.frame.depth];
  const lf = D.leaf;
  const leafX: Range =
    swing === "in" ? [FACE + D.frame.depth - lf.set - lf.t, FACE + D.frame.depth - lf.set] : [FACE + lf.set, FACE + lf.set + lf.t];
  const leaf = { z: [u0 + f + lf.clear, u1 - f - lf.clear] as Range, y: [y0 + lf.undercut, head - bar - lf.clear] as Range };
  const top = transom ? transom.top : head;
  const lk = D.lock;
  // the lock across from the hinges; its lever turned back toward them
  const toHinge = hinge === "left" ? -1 : 1;
  const lockZ = hinge === "left" ? leaf.z[1] - lk.backset : leaf.z[0] + lk.backset;
  const lockY = y0 + lk.y;
  const roseX = leafX[0] - lk.rose.t;
  const lv = lk.lever;
  const leverX: Range = [leafX[0] - lv.proj, leafX[0] - lv.proj + lv.t];
  const leverEnd = lockZ + toHinge * lv.len;
  const leverZ: Range = toHinge > 0 ? [lockZ, leverEnd] : [leverEnd, lockZ];
  // the Rhodes lever's end curls back toward the door
  const retZ: Range = toHinge > 0 ? [leverEnd - lv.t, leverEnd] : [leverEnd, leverEnd + lv.t];
  const hingeZ = hinge === "left" ? u0 + f : u1 - f;
  const ly: Range = [lockY - lv.h / 2, lockY + lv.h / 2];
  return (
    <group>
      {/* 2" x 4 1/2" frame: jambs to the sill, head */}
      <BoxXYZ x={frameX} y={[y0, top]} z={[u0, u0 + f]} color={D.color} />
      <BoxXYZ x={frameX} y={[y0, top]} z={[u1 - f, u1]} color={D.color} />
      <BoxXYZ x={frameX} y={[head - bar, head]} z={[u0 + f, u1 - f]} color={D.color} />
      {transom && (
        <>
          <BoxXYZ x={frameX} y={[top - f, top]} z={[u0 + f, u1 - f]} color={D.color} />
          <Glass x={[frameX[0] + D.frame.depth / 2 - 0.02, frameX[0] + D.frame.depth / 2 + 0.02]} y={[head, top - f]} z={[u0 + f, u1 - f]} />
        </>
      )}
      {fg ? (
        <>
          {/* full glass leaf: stiles, rails, the lite between */}
          <BoxXYZ x={leafX} y={leaf.y} z={[leaf.z[0], leaf.z[0] + fg.stile]} color={D.color} lineColor={D.edge} />
          <BoxXYZ x={leafX} y={leaf.y} z={[leaf.z[1] - fg.stile, leaf.z[1]]} color={D.color} lineColor={D.edge} />
          <BoxXYZ x={leafX} y={[leaf.y[1] - fg.top, leaf.y[1]]} z={[leaf.z[0] + fg.stile, leaf.z[1] - fg.stile]} color={D.color} lineColor={D.edge} />
          <BoxXYZ x={leafX} y={[leaf.y[0], leaf.y[0] + fg.bottom]} z={[leaf.z[0] + fg.stile, leaf.z[1] - fg.stile]} color={D.color} lineColor={D.edge} />
          <Glass
            x={[(leafX[0] + leafX[1]) / 2 - 0.02, (leafX[0] + leafX[1]) / 2 + 0.02]}
            y={[leaf.y[0] + fg.bottom, leaf.y[1] - fg.top]}
            z={[leaf.z[0] + fg.stile, leaf.z[1] - fg.stile]}
          />
        </>
      ) : (
        /* solid leaf, set back in the frame */
        <BoxXYZ x={leafX} y={leaf.y} z={leaf.z} color={D.color} lineColor={D.edge} />
      )}
      {/* hinge knuckles at the hinge jamb (inside on an in-swinging door) */}
      {swing === "out" && D.hinge.at.map((h) => (
        <mesh key={h} position={[leafX[0] - D.hinge.w / 2, y0 + h, hingeZ]}>
          <cylinderGeometry args={[D.hinge.w / 2, D.hinge.w / 2, D.hinge.h, 12]} />
          <meshLambertMaterial color={D.color} />
        </mesh>
      ))}
      {/* cylindrical lock (626 satin chrome): round rose, neck, Rhodes lever */}
      <mesh position={[(roseX + leafX[0]) / 2, lockY, lockZ]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[lk.rose.d / 2, lk.rose.d / 2, lk.rose.t, 28]} />
        <meshLambertMaterial color={lk.finish} />
      </mesh>
      <mesh position={[(leverX[1] + roseX) / 2, lockY, lockZ]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[lk.neck.d / 2, lk.neck.d / 2, roseX - leverX[1], 16]} />
        <meshLambertMaterial color={lk.finish} />
      </mesh>
      <BoxXYZ x={leverX} y={ly} z={leverZ} color={lk.finish} lineColor="none" />
      <BoxXYZ x={[leverX[1], leverX[1] + lv.ret]} y={ly} z={retZ} color={lk.finish} lineColor="none" />
    </group>
  );
};

// glass, unlit like the windows' (Windows.tsx), at their average tone
const GLASS_COLOR = new THREE.Color(WINDOW_COLORS.glass).multiplyScalar(0.92);
// the built levels' lites are clear, their insides built (MainInterior.tsx,
// WingInterior.tsx; Collin 2026-12-03). y is in the group's frame, Level 1 at 0
// in every caller.
const CLEAR_BELOW = MAIN_CLEAR_BELOW;
const Glass: React.FC<{ x: Range; y: Range; z: Range }> = ({ x, y, z }) => (
  <mesh position={[(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2]}>
    <boxGeometry args={[x[1] - x[0], y[1] - y[0], z[1] - z[0]]} />
    {y[0] < CLEAR_BELOW ? (
      <meshBasicMaterial color={GLASS_COLOR} transparent opacity={0.22} depthWrite={false} />
    ) : (
      <meshBasicMaterial color={GLASS_COLOR} />
    )}
  </mesh>
);

// a storefront door's leaf (STOREFRONT_DOOR) between frame faces z, its
// outer face at fx0, from the floor y0 to under the transom bar at doorTop
const DoorLeaf: React.FC<{ z: Range; y0: number; doorTop: number; hinge: "left" | "right"; fx0: number }> = ({
  z,
  y0,
  doorTop,
  hinge,
  fx0,
}) => {
  const S = STOREFRONT_DOOR;
  const frame = WINDOW_COLORS.frame;
  const lz: Range = [z[0] + S.clear, z[1] - S.clear];
  const ly: Range = [y0 + S.clear, doorTop - S.clear];
  const lx: Range = [fx0, fx0 + S.leafT];
  const st = S.stile;
  const pullZ = hinge === "right" ? lz[0] + st / 2 : lz[1] - st / 2;
  const pullX = lx[0] - S.pull.standoff;
  // the pull's two standoffs, a little in from its ends
  const pullEnd = (e: number) => y0 + S.pull.y + e * (S.pull.len / 2 - S.pull.d);
  return (
    <group>
      {/* the leaf: stiles, rails, its glass */}
      <BoxXYZ x={lx} y={ly} z={[lz[0], lz[0] + st]} color={frame} />
      <BoxXYZ x={lx} y={ly} z={[lz[1] - st, lz[1]]} color={frame} />
      <BoxXYZ x={lx} y={[ly[1] - S.topRail, ly[1]]} z={[lz[0] + st, lz[1] - st]} color={frame} />
      <BoxXYZ x={lx} y={[ly[0], ly[0] + S.bottomRail]} z={[lz[0] + st, lz[1] - st]} color={frame} />
      <Glass
        x={[lx[0] + S.leafT / 2 - 0.02, lx[0] + S.leafT / 2 + 0.02]}
        y={[ly[0] + S.bottomRail, ly[1] - S.topRail]}
        z={[lz[0] + st, lz[1] - st]}
      />
      {/* offset pull on the lock stile */}
      <mesh position={[pullX, y0 + S.pull.y, pullZ]}>
        <cylinderGeometry args={[S.pull.d / 2, S.pull.d / 2, S.pull.len, 16]} />
        <meshLambertMaterial color={S.pull.finish} />
      </mesh>
      {[-1, 1].map((e) => (
        <BoxXYZ
          key={e}
          x={[pullX, lx[0]]}
          y={[pullEnd(e) - S.pull.d / 2, pullEnd(e) + S.pull.d / 2]}
          z={[pullZ - S.pull.d / 2, pullZ + S.pull.d / 2]}
          color={S.pull.finish}
          lineColor="none"
        />
      ))}
    </group>
  );
};

// a storefront run (SF framing) filling a brick opening u from the floor
// y[0] to its head y[1]: perimeter frame, mullions at the centers given, a
// glazed bay between each; the bay between door[0] and door[1] (mullion
// centers) is a swing door with a transom bar at doorTop instead
const StorefrontRun: React.FC<{
  u: Range;
  y: Range;
  mullions: number[];
  door: Range;
  doorTop: number;
  hinge: "left" | "right";
  core: number;
}> = ({ u: [u0, u1], y: [y0, head], mullions, door, doorTop, hinge, core }) => {
  const FACE = faceOf(core);
  const sys = WINDOW_SYSTEMS.SF;
  const b = sys.border / 12;
  const sight = sys.sight / 12;
  const fx0 = FACE + WINDOW_SETTINGS.brick.setback;
  const fx: Range = [fx0, fx0 + sys.depth / 12];
  const frame = WINDOW_COLORS.frame;
  const glassX: Range = [(fx[0] + fx[1]) / 2 - 0.02, (fx[0] + fx[1]) / 2 + 0.02];
  const ms = [...mullions].sort((a, c) => a - c);
  // the bays between frame faces, and whether each is the door's
  const edges = [u0 + b, ...ms.flatMap((m) => [m - sight / 2, m + sight / 2]), u1 - b];
  const bays = ms.length + 1;
  const near = (a: number, c: number) => Math.abs(a - c) < 0.01;
  return (
    <group>
      {/* the wall returning behind the brick at the head */}
      <BoxXYZ x={[FACE + TAN_BRICK.mortarSet + 0.01, fx0]} y={[head + GAP, head + 0.25]} z={[u0, u1]} color={TAN_BRICK.mortar} lineColor="none" />
      {/* jambs, head, mullions */}
      <BoxXYZ x={fx} y={[y0, head]} z={[u0, u0 + b]} color={frame} />
      <BoxXYZ x={fx} y={[y0, head]} z={[u1 - b, u1]} color={frame} />
      <BoxXYZ x={fx} y={[head - b, head]} z={[u0 + b, u1 - b]} color={frame} />
      {ms.map((m) => (
        <BoxXYZ key={m} x={fx} y={[y0, head - b]} z={[m - sight / 2, m + sight / 2]} color={frame} />
      ))}
      {Array.from({ length: bays }, (_, i) => {
        const z: Range = [edges[2 * i], edges[2 * i + 1]];
        const isDoor = near(z[0], door[0] + sight / 2) && near(z[1], door[1] - sight / 2);
        return isDoor ? (
          <group key={i}>
            <BoxXYZ x={fx} y={[doorTop, doorTop + sight]} z={z} color={frame} />
            <Glass x={glassX} y={[doorTop + sight, head - b]} z={z} />
            <DoorLeaf z={z} y0={y0} doorTop={doorTop} hinge={hinge} fx0={fx0} />
          </group>
        ) : (
          <group key={i}>
            <BoxXYZ x={fx} y={[y0, y0 + b]} z={z} color={frame} />
            <Glass x={glassX} y={[y0 + b, head - b]} z={z} />
          </group>
        );
      })}
    </group>
  );
};

// a storefront door with a transom (STOREFRONT_DOOR) in a brick opening u,
// from its sill y[0] to the frame's head y[1]; the transom bar at doorTop;
// hinge: the side the leaf hangs on, seen from outside (left is -z, west);
// jambReturns: whether the wall returns tan at the jambs (not where the 3D
// brick's own ends show, under corrugated infill's metal returns)
const StorefrontDoor: React.FC<{
  u: Range;
  y: Range;
  doorTop: number;
  hinge: "left" | "right";
  jambReturns?: boolean;
  core?: number;
}> = ({ u: [u0, u1], y: [y0, head], doorTop, hinge, jambReturns = true, core = S_CORE }) => {
  const FACE = faceOf(core);
  const sys = WINDOW_SYSTEMS.SF;
  const b = sys.border / 12;
  const sight = sys.sight / 12;
  const fx0 = FACE + WINDOW_SETTINGS.brick.setback;
  const fx: Range = [fx0, fx0 + sys.depth / 12];
  const frame = WINDOW_COLORS.frame;
  const glassX: Range = [(fx[0] + fx[1]) / 2 - 0.02, (fx[0] + fx[1]) / 2 + 0.02];
  // the wall returning at the jambs and head, behind the brick's ends
  const rx: Range = [FACE + TAN_BRICK.mortarSet + 0.01, fx0];
  const rw = 0.25;
  return (
    <group>
      {jambReturns && (
        <>
          <BoxXYZ x={rx} y={[y0, head + rw]} z={[u0 - rw, u0 - GAP]} color={TAN_BRICK.mortar} lineColor="none" />
          <BoxXYZ x={rx} y={[y0, head + rw]} z={[u1 + GAP, u1 + rw]} color={TAN_BRICK.mortar} lineColor="none" />
        </>
      )}
      <BoxXYZ x={rx} y={[head + GAP, head + rw]} z={[u0, u1]} color={TAN_BRICK.mortar} lineColor="none" />
      {/* frame: jambs, head, transom bar */}
      <BoxXYZ x={fx} y={[y0, head]} z={[u0, u0 + b]} color={frame} />
      <BoxXYZ x={fx} y={[y0, head]} z={[u1 - b, u1]} color={frame} />
      <BoxXYZ x={fx} y={[head - b, head]} z={[u0 + b, u1 - b]} color={frame} />
      <BoxXYZ x={fx} y={[doorTop, doorTop + sight]} z={[u0 + b, u1 - b]} color={frame} />
      <Glass x={glassX} y={[doorTop + sight, head - b]} z={[u0 + b, u1 - b]} />
      <DoorLeaf z={[u0 + b, u1 - b]} y0={y0} doorTop={doorTop} hinge={hinge} fx0={fx0} />
    </group>
  );
};

// the west wall (A401, z = grid K, outside -z, u = x): the parts above,
// turned a quarter round so their frame's x is z and their z is -x (pass them
// -u, flipped; left and right as seen from outside stay put); core GZ.K
const OnWallW: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <group rotation={[0, -Math.PI / 2, 0]}>{children}</group>
);
const flip = ([a, b]: Range): Range => [-b, -a];

// A401 grid 1-3, Level 1 (WEST_L1): the storefront door between corrugated
// strips on stone sills, the overhead door (Windows.tsx) between them too
const W1 = WEST_L1;
const ohdW: Range = [W1.ohd.u - W1.ohd.w / 24, W1.ohd.u + W1.ohd.w / 24];
// the storefront frame's outer face (StorefrontDoor)
const sfFrameFace = (core: number) => faceOf(core) + WINDOW_SETTINGS.brick.setback;
const WestL1: React.FC = () => {
  const core = GZ.K;
  const door = flip(W1.door.u);
  const fx0 = sfFrameFace(core);
  const M = WEST_L1_RETURN;
  const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
  return (
    <OnWallW>
      <StorefrontDoor
        u={door}
        y={W1.door.y}
        doorTop={W1.door.doorTop}
        hinge={W1.door.hinge}
        jambReturns={false}
        core={core}
      />
      {W1.corrugated.map((u) => {
        const [z0, z1] = flip(u);
        // where the overhead door's jamb (its wall return) is at an end
        const atOhd = (v: number) => near(v, -ohdW[0]) || near(v, -ohdW[1]);
        const toDoor = near(z1, door[0]) || near(z0, door[1]);
        return (
          <CorrugatedInfill
            key={u[0]}
            z={[z0, z1]}
            y={[W1.sillTop, W1.head]}
            returns={[atOhd(z0), atOhd(z1)]}
            sillBack={toDoor ? fx0 : undefined}
            core={core}
          />
        );
      })}
      {/* brake metal returns at the door's jambs, from the corrugated back
          to the frame, on the sills (its edge just short of the panel's end
          face so the two don't share a plane) */}
      {[
        [door[0] - M.t, door[0] - GAP / 2],
        [door[1] + GAP / 2, door[1] + M.t],
      ].map((z) => (
        <BoxXYZ
          key={z[0]}
          x={[core - CORRUGATED_INFILL.depth / 2, fx0]}
          y={[W1.sillTop + GAP, W1.head]}
          z={z as Range}
          color={CORRUGATED_INFILL.color}
          lineColor={CORRUGATED_INFILL.jTrim.edge}
        />
      ))}
      {/* the slab carried in under both doors: the Level 1 deck stops at the
          wall line, short of their frames */}
      {[door, flip(ohdW)].map((z) => (
        <BoxXYZ
          key={z[0]}
          x={[core, core + W1.threshold]}
          y={[W1.y[0], 0]}
          z={z}
          color={PALETTE.deck}
          lineColor="none"
        />
      ))}
    </OnWallW>
  );
};

// A401 grid 4-5, Level 1 (WEST_L1_SF): the storefront from column to column,
// the slab carried in under it
const WestL1SF: React.FC = () => {
  const core = GZ.K;
  const F = WEST_L1_SF;
  return (
    <OnWallW>
      <StorefrontRun
        u={flip([F.u[0] + GAP, F.u[1] - GAP])}
        y={F.y}
        mullions={F.mullions.map((m) => -m)}
        door={flip(F.door.bay)}
        doorTop={F.door.doorTop}
        hinge={F.door.hinge}
        core={core}
      />
      <BoxXYZ
        x={[core, core + W1.threshold]}
        y={[W1.y[0], 0]}
        z={flip(F.u)}
        color={PALETTE.deck}
        lineColor="none"
      />
    </OnWallW>
  );
};

// A401 grid 1-3, Level 3 (WEST_L3): corrugated beside the overhead door's
// upper part (the door itself is a window, Windows.tsx)
const WestL3: React.FC = () => {
  const F = WEST_L3;
  const ohd: Range = [F.ohd.u - F.ohd.w / 24, F.ohd.u + F.ohd.w / 24];
  const near = (a: number, b: number) => Math.abs(a - b) < 0.05;
  return (
    <OnWallW>
      {F.corrugated.map((u) => (
        <CorrugatedInfill
          key={u[0]}
          z={flip(u)}
          y={[F.sillTop, F.head]}
          // the end at the overhead door: its jamb return reaches in there
          returns={[near(u[1], ohd[0]), near(u[0], ohd[1])]}
          core={GZ.K}
        />
      ))}
    </OnWallW>
  );
};

const L1 = SOUTH_L1;
const L2 = SOUTH_L2;
// the HM doors onto the west ramp's landing (WEST_HM_DOORS): ST4-1A in the
// New Precast Structure's west wall (GZ.K), 102A in the wing's oblique wall,
// set along it from its grid-9 end
const HD = WEST_HM_DOORS;
const WING_DIR = (() => {
  const dx = GX.g13 - GX.g9, dz = WING_WEST.z13 - WING_WEST.z9;
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l] as [number, number];
})();
const WestHMDoors: React.FC = () => {
  // along the wing wall from its grid-9 end, for an elevation x
  const s = (x: number) => (x - GX.g9) / WING_DIR[0];
  return (
    <group>
      <OnWallW>
        <HMDoor u={flip(HD.st41a.u)} y={HD.st41a.y} hinge={HD.st41a.hinge} core={GZ.K - HD.proud} />
      </OnWallW>
      <group position={[GX.g9, 0, WING_WEST.z9]} rotation={[0, -Math.atan2(WING_DIR[1], WING_DIR[0]), 0]}>
        {/* in the 3D CMU (WING_WEST_BRICK): its frame flush with the block face */}
        <OnWallW>
          <HMDoor u={flip([s(HD.d102a.u[0]), s(HD.d102a.u[1])])} y={HD.d102a.y} hinge={HD.d102a.hinge} core={0} />
        </OnWallW>
      </group>
    </group>
  );
};

// EAST_HM_DOOR in grid B's 3D brick (GZ.B, outside +z), its frame flush with
// the brick face: HMDoor turned so its outside (-x) faces +z, u along +x
const EastHMDoor: React.FC = () => (
  <group rotation={[0, Math.PI / 2, 0]}>
    <HMDoor u={EAST_HM_DOOR.u} y={EAST_HM_DOOR.y} hinge={EAST_HM_DOOR.hinge} core={-GZ.B} />
  </group>
);

// NORTH_PRECAST_DOORS on the New Precast Structure's north face (skin 0.1
// proud of grid 9, outside +x): HMDoor turned half round, so its outside (-x)
// faces +x and its u is -z
const NorthPrecastDoors: React.FC = () => {
  const N = NORTH_PRECAST_DOORS;
  const y0 = WING_ROOF.y;
  const head = y0 + N.leaf.h + HM_DOOR.leaf.clear + N.transomBar;
  return (
    <group rotation={[0, Math.PI, 0]}>
      {N.doors.map((d) => (
        <HMDoor
          key={d.tag}
          u={[-d.z[0], -d.z[1]]}
          y={[y0, head]}
          hinge={d.hinge}
          core={-(GX.g9 + NEW_PRECAST.skin) + DRAWING_PROUD}
          fg={N.fg}
          transom={{ top: N.transomTop, bar: N.transomBar }}
          swing="in"
        />
      ))}
    </group>
  );
};

// STAIR1_NORTH_DOOR on the Stair 1 tower's north face (outside +x): HMDoor
// turned half round like NorthPrecastDoors, its frame flush with the
// corrugated skin (cut back behind it, TOWER_POCKETS)
const Stair1NorthDoor: React.FC = () => (
  <group rotation={[0, Math.PI, 0]}>
    <HMDoor
      u={[-STAIR1_NORTH_DOOR.z[0], -STAIR1_NORTH_DOOR.z[1]]}
      y={STAIR1_NORTH_DOOR.y}
      hinge={STAIR1_NORTH_DOOR.hinge}
      core={-TOWER.x1 + DRAWING_PROUD}
    />
  </group>
);

export const SouthInfill: React.FC = () => (
  <group>
    {/* Level 4: overhead door to the column, down beside door 400 to a
        one-course stone sill */}
    <CorrugatedInfill
      z={[L.jamb, L.col]}
      y={[L.sillTop, L.ohd.y[1]]}
      returns={[true, false]}
      sillH={L.sillH}
      door={{ z: L.door.u, head: L.doorHead }}
    />
    <HMDoor u={L.door.u} y={[L.ohd.y[0], L.doorHead]} hinge={L.door.hinge} />
    {/* Level 2: door 205 through the corrugated and its sill */}
    <CorrugatedInfill
      z={L2.corrugated.z}
      y={L2.corrugated.y}
      returns={[false, false]}
      door={{ z: L2.door.u, head: L2.door.y[1] }}
    />
    <HMDoor u={L2.door.u} y={L2.door.y} hinge={L2.door.hinge} />
    {/* Level 1 under the open bays: the storefront door */}
    <StorefrontDoor
      u={SOUTH_L1_OPEN.door.u}
      y={SOUTH_L1_OPEN.door.y}
      doorTop={SOUTH_L1_OPEN.door.doorTop}
      hinge={SOUTH_L1_OPEN.door.hinge}
    />
    {/* Level 1: overhead door to W15 */}
    <CorrugatedInfill
      z={[L1.jamb, L1.w15.u - L1.w15.w / 24]}
      y={[L1.sillTop, L1.ohd.y[1]]}
      returns={[true, true]}
    />
    <WestL1 />
    <WestL1SF />
    <WestL3 />
    <WestHMDoors />
    <EastHMDoor />
    <NorthPrecastDoors />
    <Stair1NorthDoor />
    {/* type PM's gypsum board inside, in the PM bays (PM_BAYS) */}
    {PM_GYP_BOXES.map((b, i) => (
      <BoxXYZ key={"pm" + i} x={b.x} y={b.y} z={b.z} color={PM4.color} lineColor="none" />
    ))}
  </group>
);

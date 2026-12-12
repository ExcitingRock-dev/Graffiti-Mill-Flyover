import * as THREE from "three";
import { OHD_DETAIL as K, WINDOW_COLORS } from "./plan";
import { Box } from "./TanBrick";

// One overhead door per 4/A640 (OHD_DETAIL in plan.ts), in a wall's local
// frame: a along the wall, y up, d out from the wall line (outside +). The
// door's place comes from the wall's inside face (`inner`); the casing runs
// from the outside face back to it, so its depth is whatever the wall's is.

type Range = [number, number];
export const OHD_COL = {
  // exterior steel galvanized + painted, dark grey; lighter than the door's
  // rails so the casing and tubes read apart (Collin 2026-11-27)
  steel: "#6b6e71",
  doorFrame: "#2a2c2e", // the door's rails and muntins: dark
  glass: "#f2c48a", // the drawing windows' warm glass
  panel: WINDOW_COLORS.panel, // a solid bottom section
};
const c = (hex: string) => new THREE.Color(hex);
const box = (x: Range, y: Range, z: Range, color: string): Box => ({ x, y, z, color: c(color) });

export type OhdOpening = {
  a: Range; // clear opening along the wall
  y: Range; // floor, head
  face: number; // the wall's outside face
  inner: number; // the shell wall's inside face (the steel jamb stands on it)
  cols: number; // glazed columns
  rows?: number; // glazed sections (default: by section height)
  panel?: number; // a solid bottom section this tall
  header?: boolean; // a channel header on the face (the casing leg stops under it)
};
// the rough opening: the clear opening plus the casing plate each side and at the head
export const ohdRough = (a: Range, y: Range) => {
  const t = K.casing.t;
  return { a: [a[0] - t, a[1] + t] as Range, y: [y[0], y[1] + t] as Range };
};
// the door leaf's depth, out from the wall line
export const ohdDoorD = (inner: number): Range => {
  const tubeBack = inner - K.jambTube.d;
  return [tubeBack - K.door.back - K.door.t, tubeBack - K.door.back];
};

export const ohdBoxes = (o: OhdOpening): { boxes: Box[]; glass: Box[] } => {
  const boxes: Box[] = [];
  const glass: Box[] = [];
  const { t, leg, short } = K.casing;
  const r = ohdRough(o.a, o.y);
  const [x0, x1] = o.a;
  const [y0, y1] = o.y;
  const F = o.face;

  // 3/8" angle casing: jamb and head plates lining the wall from its face to
  // 1/2" short of the steel jamb, legs on the face
  const cd: Range = [o.inner + short, F];
  boxes.push(box([r.a[0], x0], [y0, r.y[1]], cd, OHD_COL.steel));
  boxes.push(box([x1, r.a[1]], [y0, r.y[1]], cd, OHD_COL.steel));
  boxes.push(box(r.a, [y1, r.y[1]], cd, OHD_COL.steel));
  const legTop = o.header ? r.y[1] : r.y[1] + leg;
  boxes.push(box([r.a[0] - leg, r.a[0]], [y0, legTop], [F, F + t], OHD_COL.steel));
  boxes.push(box([r.a[1], r.a[1] + leg], [y0, legTop], [F, F + t], OHD_COL.steel));
  if (!o.header) boxes.push(box([r.a[0] - leg, r.a[1] + leg], [r.y[1], r.y[1] + leg], [F, F + t], OHD_COL.steel));

  // the steel jamb and head (HSS) on the wall's inside face, the opening-side
  // face flush with the casing
  const { w, d } = K.jambTube;
  const tubeBack = o.inner - d;
  const tz: Range = [tubeBack, o.inner];
  boxes.push(box([x0 - w, x0], [y0, y1 + w], tz, OHD_COL.steel));
  boxes.push(box([x1, x1 + w], [y0, y1 + w], tz, OHD_COL.steel));
  boxes.push(box([x0 - w, x1 + w], [y1, y1 + w], tz, OHD_COL.steel));
  // the track, reverse-angle mounted on the jamb
  const doorD = ohdDoorD(o.inner);
  const trackZ: Range = [doorD[1], tubeBack];
  boxes.push(box([x0 - 0.12, x0 + 0.02], [y0, y1], trackZ, OHD_COL.steel));
  boxes.push(box([x1 - 0.02, x1 + 0.12], [y0, y1], trackZ, OHD_COL.steel));

  // the door, overlapping the clear opening 1" each side; its perimeter rails
  // show inside the opening at the muntin width, the bottom rail 1.5x
  // (Collin 2026-11-27), running on behind the jambs and head
  const dx: Range = [x0 - K.door.overlap, x1 + K.door.overlap];
  const fr = K.door.frame;
  const bot = fr * K.door.bottomRail;
  boxes.push(box([dx[0], x0 + fr], [y0, y1], doorD, OHD_COL.doorFrame));
  boxes.push(box([x1 - fr, dx[1]], [y0, y1], doorD, OHD_COL.doorFrame));
  boxes.push(box(dx, [y1 - fr, y1], doorD, OHD_COL.doorFrame));
  boxes.push(box(dx, [y0, y0 + bot], doorD, OHD_COL.doorFrame));
  const gu: Range = [x0 + fr, x1 - fr];
  // a solid bottom section: in the glass's plane, a rail over it
  let gv0 = y0 + bot;
  if (o.panel) {
    const top = y0 + o.panel;
    boxes.push(box(gu, [gv0, top], [doorD[0] + 0.04, doorD[1] - 0.04], OHD_COL.panel));
    boxes.push(box(gu, [top, top + fr], doorD, OHD_COL.doorFrame));
    gv0 = top + fr;
  }
  const gv: Range = [gv0, y1 - fr];
  const cols = o.cols;
  const rows = o.rows ?? Math.max(1, Math.round((y1 - y0) / K.door.section));
  const pw = (gu[1] - gu[0] - (cols - 1) * fr) / cols;
  const ph = (gv[1] - gv[0] - (rows - 1) * fr) / rows;
  for (let i = 1; i < cols; i++) {
    const u = gu[0] + i * pw + (i - 1) * fr;
    boxes.push(box([u, u + fr], gv, doorD, OHD_COL.doorFrame));
  }
  for (let j = 1; j < rows; j++) {
    const v = gv[0] + j * ph + (j - 1) * fr;
    boxes.push(box(gu, [v, v + fr], doorD, OHD_COL.doorFrame));
  }
  glass.push(box(gu, gv, [doorD[0] + 0.05, doorD[1] - 0.06], OHD_COL.glass));
  return { boxes, glass };
};

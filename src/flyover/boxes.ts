type Range = [number, number];
export type Box3 = { x: Range; y: Range; z: Range };
// box A minus box B, as up to six boxes
export const subtractBox = (A: Box3, B: Box3): Box3[] => {
  const cut = (a: Range, b: Range): Range => [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
  const ix = cut(A.x, B.x);
  const iy = cut(A.y, B.y);
  const iz = cut(A.z, B.z);
  if (ix[0] >= ix[1] || iy[0] >= iy[1] || iz[0] >= iz[1]) return [A];
  const out: Box3[] = [];
  if (A.x[0] < ix[0]) out.push({ ...A, x: [A.x[0], ix[0]] });
  if (ix[1] < A.x[1]) out.push({ ...A, x: [ix[1], A.x[1]] });
  if (A.y[0] < iy[0]) out.push({ x: ix, y: [A.y[0], iy[0]], z: A.z });
  if (iy[1] < A.y[1]) out.push({ x: ix, y: [iy[1], A.y[1]], z: A.z });
  if (A.z[0] < iz[0]) out.push({ x: ix, y: iy, z: [A.z[0], iz[0]] });
  if (iz[1] < A.z[1]) out.push({ x: ix, y: iy, z: [iz[1], A.z[1]] });
  return out;
};
export const subtractAll = (boxes: Box3[], holes: Box3[]) =>
  holes.reduce((acc, h) => acc.flatMap((b) => subtractBox(b, h)), boxes);

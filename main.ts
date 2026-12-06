// Rubik's Cube solver for make.fun rubiks-cube-solver-01-run-20261206.
//
// Strategy: Herbert Kociemba's two-phase algorithm (twophase.mjs, the kit's
// house-baseline core, MIT, see NOTICE) run in three whole-cube orientations
// (identity, and the two rotations that put a different axis on U/D), with a
// fixed node budget per orientation. The shortest solution over the three
// orientations wins. Budgets are counted in search nodes, never wall-clock
// time, so two runs on the same set write byte-identical output.
//
// Usage (as the grader runs it): node /bot/main.ts
//   reads  /input/<id>/cube.txt   (or $MAKEFUN_INPUT_DIR)
//   writes /output/<id>/solution.txt (or $MAKEFUN_OUTPUT_DIR)
// Local run on the practice set:
//   MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const FACES = 'URFDLB';
/** First-solution cap: God's number is 20, so a solution of at most 22 always exists. */
const FIRST_MAX = 22;
/** Improvement search nodes per orientation (7M x 3 orientations = 21M per cube). */
const NODES_PER_ORIENTATION = 6000000;

// ------------------------------------------------ whole-cube rotations
// A facelet is identified by its 3D position and its outward normal. A
// rotation maps (position, normal) -> (R(position), R(normal)); the facelet
// string of the rotated cube is s'[i] = s[R^-1(i)], then relabelled so the
// centres read U,R,F,D,L,B again (a pure colour rename, so the string stays a
// valid cube). A move found in the rotated frame maps back through fmap:
// rotated face f is the original face fmap[f], same power.
const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
function faceletCoord(face, r, c) {
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'F': return [c - 1, 1 - r, 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'L': return [-1, 1 - r, c - 1];
    case 'B': return [1 - c, 1 - r, -1];
    default: throw new Error('bad face ' + face);
  }
}
const KEY_TO_INDEX = new Map();
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      KEY_TO_INDEX.set(faceletCoord(FACES[f], r, c).join(',') + '|' + NORMALS[f].join(','), f * 9 + r * 3 + c);
    }
  }
}
/** Permutation of the 54 facelet positions for a rotation given by its inverse. */
function rotationPerm(inv) {
  const p = new Array(54);
  for (let f = 0; f < 6; f++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const i = f * 9 + r * 3 + c;
        p[i] = KEY_TO_INDEX.get(inv(faceletCoord(FACES[f], r, c)).join(',') + '|' + inv(NORMALS[f]).join(','));
      }
    }
  }
  return p;
}
function makeRotation(inv) {
  const perm = rotationPerm(inv);
  // fmap[new face] = old face shown there (from the centre facelets).
  const fmap = [];
  for (let f = 0; f < 6; f++) fmap.push((perm[f * 9 + 4] / 9) | 0);
  // rename[old face] = new face, so centres read U,R,F,D,L,B after rotating.
  const rename = new Array(6);
  for (let f = 0; f < 6; f++) rename[fmap[f]] = f;
  return { perm, fmap, rename };
}
// R(x,y,z) = (x,-z,y): U->F, F->D, D->B, B->U (new U/D axis is the old B/F axis).
// R(x,y,z) = (-y,x,z): U->L, L->D, D->R, R->U (new U/D axis is the old R/L axis).
const ROTATIONS = [
  { name: 'id', perm: null, fmap: [0, 1, 2, 3, 4, 5], rename: [0, 1, 2, 3, 4, 5] },
  makeRotation(([x, y, z]) => [x, z, -y]),
  makeRotation(([x, y, z]) => [y, -x, z]),
];
function rotateString(s, rot) {
  if (rot.perm === null) return s;
  let out = '';
  for (let i = 0; i < 54; i++) out += FACES[rot.rename[FACES.indexOf(s[rot.perm[i]])]];
  return out;
}

// ------------------------------------------------ the solve
/** Shortest solution (move numbers in the original frame) for one facelet string. */
function solveCube(facelets) {
  let best = null;
  for (const rot of ROTATIONS) {
    const cube = Cube.fromFacelets(rotateString(facelets, rot));
    if (cube === null) continue; // cannot happen: a rotation of a valid cube is valid
    let moves = solve(cube, { maxLength: FIRST_MAX, first: true }).moves;
    if (moves === null) continue;
    const improved = solve(cube, { maxLength: moves.length - 1, nodes: NODES_PER_ORIENTATION });
    if (improved.moves !== null) moves = improved.moves;
    if (best === null || moves.length < best.length) {
      // Map the rotated-frame moves back to the original frame.
      best = moves.map((m) => rot.fmap[(m / 3) | 0] * 3 + (m % 3));
    }
  }
  return best ?? [];
}

// ------------------------------------------------ entry point
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(facelets);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}

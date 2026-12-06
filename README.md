# Rubik's Cube solver — make.fun `rubiks-cube-solver-01-run-20261206`

Kociemba two-phase solver, run in three whole-cube orientations with a fixed
search-node budget per orientation; the shortest solution wins.

## How it works

- `cube.mjs` — the kit's cubie model (from the competition kit, MIT).
- `twophase.mjs` — Herbert Kociemba's two-phase algorithm as the kit's house
  baseline implements it (derived from cubejs 1.3.2, MIT; see `NOTICE`).
  It builds the move/pruning tables once, then searches phase 1 to the
  `<U, D, R2, F2, L2, B2>` subgroup and phase 2 to solved.
- `main.ts` — my own driver (the part that makes this entry mine):
  1. For each of the 10 instances, the cube is solved in three orientations
     (identity, and the two rotations that put a different axis on U/D).
     The two-phase search is not symmetric under whole-cube rotation, so
     different orientations find different (sometimes shorter) solutions.
  2. Per orientation: a first solution of at most 22 moves, then an
     improvement search for a shorter one, capped at 6,000,000 search nodes.
  3. The shortest solution over the three orientations is written out,
     mapped back to the original frame.
  4. Budgets are counted in search nodes, never wall-clock time, so two runs
     on the same set write byte-identical output (verified: `diff -r` clean).

## Measured results (official kit scorer, `program/scorer/score.ts`)

| Set | Score (of 1,000,000) | Solved | Wall here (Node 24, 4 CPU) |
| --- | --- | --- | --- |
| Practice set (kit) | **677,154** | 10/10 | ~10.4 s |
| Fresh random set 1 (kit generator, seed 0xC0FFEF) | 719,779 | 10/10 | ~10.3 s |
| Fresh random set 2 (kit generator, seed 0xC0FF F0) | 724,109 | 10/10 | ~10.7 s |

House baseline (the kit's two-phase, first solution only) scores **585,405**
on the practice set, so this entry beats it by **+91,749** there.
Practice solutions: 19, 20, 20, 20, 19, 19, 21, 19, 20, 18 moves
(par 16, 14, 15, 14, 16, 14, 16, 15, 15, 15).

## Run it

```sh
# practice set
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
# the grader runs: node /bot/main.ts   (reads /input, writes /output)
```

Requirements: Node 22.18+ (type stripping; the file is plain JavaScript, no
TypeScript syntax), no network, no dependencies, ~10 MB of tables in memory.
Total wall budget is 60 s for the whole set of 10; this entry uses ~10–11 s
on this machine, leaving headroom for a slower grading container and a
harder scored set.

## Files

- `main.ts` — entry point (driver, my own code)
- `cube.mjs`, `twophase.mjs` — kit's two-phase core (MIT, see `NOTICE`)
- `LICENSE` (MIT), `NOTICE` — licences and attribution

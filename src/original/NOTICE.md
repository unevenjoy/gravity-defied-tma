# Original physics engine

`engine.mjs` is a bundled, physics-only build of the GPL-2.0 browser port
[gravity-defied-web](https://github.com/yurkagon/gravity-defied-web), which is
itself based on the C++/SDL2 port [gravity_defied_cpp](https://github.com/rgimad/gravity_defied_cpp).

- Source revision: `aad47d0019b7d8feb4d71d1bdbdc9f3a200e243a` (2026-10-01)
- Files used: `GamePhysics.ts`, `LevelLoader.ts`, `GameLevel.ts`, `MathF16.ts`,
  `class_10.ts`, `cpp.ts`, `utils/FileStream.ts`
- Changes for this project: rendering/menu dependencies replaced by small stubs,
  the needed TypeScript modules bundled with esbuild into one ES module.
- License: GNU GPL v2.0. The full text is in `../../LICENSES/GPL-2.0.txt`.

The original engine and port are the work of their respective authors. See the
upstream repository for the full source and contributor list.

The corresponding unminified source files and build notes are in `upstream/`.

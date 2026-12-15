# Rebuilding the physics bundle

These are the unminified GPL-2.0 sources used for `../engine.mjs`, copied from
`gravity-defied-web` at commit `aad47d0019b7d8feb4d71d1bdbdc9f3a200e243a`.
`stubs/` contains the tiny replacements for the original menu/rendering
dependencies. `GamePhysics.ts` imports `./GameCanvas.ts` and `./Micro.ts`, so
the build copies the stubs into the same folder under those names.

```bash
npm install --no-save esbuild
cp stubs/GameCanvas.ts GameCanvas.ts
cp stubs/Micro.ts Micro.ts
cp stubs/TimerOrMotoPartOrMenuElem.ts TimerOrMotoPartOrMenuElem.ts
npx esbuild entry.ts --bundle --format=esm --platform=neutral --outfile=../engine.mjs
```

After building, add the attribution header at the top of `engine.mjs` again.

# Coldframe Three.js cloud render test

A 1080p, 30 FPS Three.js animation rendered on GitHub Actions with
[Coldframe](https://github.com/Razee4315/coldframe) and Remotion.

- **Composition:** `ThreeJsTest` — 1920×1080, 30 FPS, 1,200 frames (40 s)
- **Stack:** Remotion 4.0.551, `@remotion/three` 4.0.551, React Three Fiber 9.8.2,
  Three.js 0.188.0, React 19.3.1
- **Cloud setup:** public repository, Coldframe workflow with `chunks` defaulting to 20,
  software WebGL (`swangle`) on the CPU-only runners
- **Chunking:** 1,200 frames ÷ 20 workers = 20 chunks of 60 frames each

The scene is a rotating torus knot with three orbiting shapes, a warm studio backdrop,
and a frame/timecode/chunk overlay used to verify the distributed render.

## Commands

```powershell
npm install
npm run dev        # Remotion Studio
npm run typecheck  # tsc --noEmit
npm run build      # remotion bundle

# Cloud render (Coldframe starts the workflow, waits, and downloads the MP4)
npx github:Razee4315/coldframe render ThreeJsTest --chunks 20 --name threejs-test-20-workers

# Fetch a finished render later
npx github:Razee4315/coldframe download
```

The workflow is [`.github/workflows/coldframe.yml`](.github/workflows/coldframe.yml). It calls
Coldframe's shared `render.yml@v1` workflow. Local renders use ANGLE by default; Coldframe
passes `--gl=swangle` for the cloud run.

## Test run results

- **Workflow run:** [#1](https://github.com/nikhilmauryax/coldframe-threejs-test/actions/runs/51115887943) — success
- **Workers:** 20 chunk jobs, all successful (60 frames per chunk)
- **Cloud wall time:** 3 min 34 s from run creation to completion (214 s); Coldframe's
  in-workflow summary reports 3 min 22 s (202 s)
- **Effective end-to-end FPS:** **5.61 FPS** (1,200 frames ÷ 214 s)
  - Coldframe wall-clock basis: 5.94 FPS (1,200 ÷ 202 s)
  - Active chunk phase: 7.79 FPS (1,200 ÷ 154 s)
  - Per-worker `Render` step: 3.16–6.00 FPS, 4.22 FPS average (60 frames in 10–19 s)
- **Output:** `out/cloud/threejs-test-20-workers.mp4`
  - H.264 High, 1920×1080, yuv420p, 30/1 FPS, 1,200 frames, 40.000 s
  - 9,095,377 bytes (~8.67 MiB), SHA-256
    `054db6bad856f34a69d19e7242338a5b16930f05dbaaa80d6860a497ec55df1f`
  - Decodes cleanly with FFmpeg; no black frames detected
- **Frame checks:** extracted frames 0, 59, 60, 599, 600, 1,199 from the cloud MP4.
  The overlay advances cleanly across chunk boundaries (for example, frame 59 is
  `CHUNK 01 / 20` and frame 60 is `CHUNK 02 / 20`), and the progress bar completes all
  20 segments.

No credentials, API keys, or environment files are stored in this repository. The render
workflow uses GitHub's built-in `GITHUB_TOKEN` through Coldframe's shared workflow and
requires no repository secrets.

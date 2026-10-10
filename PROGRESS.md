# The Way of Git - Progress Notes

Interactive docs site teaching git via a real in-browser git engine (isomorphic-git +
lightning-fs) with a react-three-fiber 3D commit graph. Not a scripted fake: every
operation except network transport is real git (real SHA-1 objects, real merge/rebase/
cherry-pick). push/pull/fetch simulate the network by copying git objects directly
between two in-browser repos, since browsers can't open raw sockets.

## Current state (start here) - last updated 2026-10-10
- On GitHub: https://github.com/YahyaTAQSI/the-way-of-git (branch `main`, tracks
  `origin/main`). First commit `8d0ed24` contains the whole project.
- Everything works: all 15 lessons, 3D stories, live History/Files views, phone layout.
- Two themes with a switch at the bottom of the sidebar: "Toy world" (light, clay 3D) and
  "Night glass" (dark, neon glass 3D). See "Modern redesign" below.
- Live site: https://yahyataqsi.github.io/the-way-of-git (GitHub Pages, deployed by
  `.github/workflows/deploy.yml` on every push to main).
- 3D quality adjusts itself and a 2D view exists for devices without a GPU. See
  "Speed and the 2D view" below.
- `npm run check` passes: 252 tests, 100% statements/branches/functions/lines.
- Run it: `npm install`, then `npm run dev`, then open http://localhost:5173.
- Workflow for any change: edit, `npm run check`, look in the browser for visual changes,
  then commit and push. Never add Co-Authored-By or Claude-Session lines to commits
  (user rule). No em dashes and no code comments (user rules).
- The user prefers being asked a quick question when a real choice comes up.

## Speed and the 2D view (2026-10-10)
- Automatic quality: `store/quality-store.ts` keeps a level 0 to 3 (saved as
  `quality-level`). drei PerformanceMonitor (`QualityWatcher` in `scene3d/stage.tsx`)
  steps it down: 1 = dpr 1, 2 = no reflective floor and fewer particles, 3 = no shadows
  and no effects. Offscreen scenes stop drawing (IntersectionObserver sets frameloop).
- 2D view: the three views draw through a `SceneKit` (`components/scene-kit.ts`).
  `scene3d/kit.ts` is the 3D kit, `flat2d/` is the SVG kit. `components/lazy-3d.tsx`
  picks the kit from `store/view-mode-store.ts` and wraps it in `SceneBoundary`, which
  switches to 2D if the 3D view crashes.
- The view mode starts in 2D when WebGL is missing (`no-gpu`) or only software
  rendering exists (`slow-gpu`), otherwise 3D. A saved choice (`view-mode`) wins when
  WebGL exists. Sidebar has a 3D/2D switch (`layout/view-toggle.tsx`), and
  `layout/view-notice.tsx` explains automatic switches or suggests 2D when quality hits
  the bottom.
- In 2D, lines are drawn first so they sit under boxes, flag stems only go to the
  lowest flag, and the home diagram sits on the right 38% so it never covers the text.
- Story cards in 2D size themselves to the diagram, and commit names wrap onto two lines
  (`flat2d/label-text.ts`) instead of being cut.
- Screen readers: every scene (`Stage`, both kits) is `role="img"` with a written
  description from `components/describe.ts` (story step, live history, the three file
  places).
- In 2D, stories whose commits and files all sit inside areas are stacked vertically and
  widened (`concept3d/stack-zones.ts`) so text is about twice as big.
- Lesson progress (`store/progress-store.ts`, saved as `lesson-progress`): a lesson ticks
  itself when its story reaches the last step (ConceptScene `onFinish`) and a command has
  run in its sandbox (`sandbox-store` run calls `markTried`). "What is git?" and "Pull
  requests" tick when you follow their next-lesson link. Every lesson has a done box
  (`progress/lesson-done.tsx`), the sidebar shows ticks plus "Reset progress" with a
  confirm step (`progress/reset-progress.tsx`), and the home page offers "Continue".
  Unticking by hand sticks: auto-ticking only happens when a condition is newly met.
- Fixed with it: commits reachable only as a merge's second parent got no lane (NaN
  position). `lib/git/graph.ts` now gives them their own lane.

## Stack
Vite + React 19 + TypeScript, react-router 8 (not react-router-dom), Tailwind v4 via
`@tailwindcss/vite`, zustand, react-three-fiber + drei + three, isomorphic-git +
@isomorphic-git/lightning-fs.

## Modern redesign (2026-10-05)
Inspired by sites from awwwards Sites of the Year, mesh3d.gallery (Educational and
Interactive) and webgpu.com/showcase. Closest matches: Ancient Egypt in 3D (Expeditione),
Messenger (abeto), Igloo Inc, Xbox Museum, glucas.dev. The user approved a plan and a
prototype (home + Branches) before the rollout.
- Themes: tokens in `src/index.css` (`@theme` = light, `[data-theme='dark']` = dark). The
  theme is set before first paint by an inline script in `index.html` (localStorage key
  `theme`, else the OS preference) and changed through `src/store/theme-store.ts`.
  Accent buttons use `text-on-accent` (white in light, dark ink on dark's cyan).
  `glass` and `glow-ring` are Tailwind v4 `@utility` classes.
- 3D colors come from `useScenePalette()` in `scene3d/palette.ts` (per-theme lanes, tones,
  zone tints). `colorForLane(palette, lane)`. Platforms take a `tint`
  (folder/tray/vault/drawer), not a color.
- Primitives: clay blocks (light) or neon-edged glass with a glowing core (dark), gentle
  float plus hover lift; edges are curved `TubeGeometry` rebuilt only when endpoints move
  (drei `<Line>` did not render, so it was dropped) with a flowing light dot; platforms get
  models (folder cover + tab, open box, vault wall + door, drawer front).
- Floating labels: our own badge layer (`badge.tsx` + `badge-store.ts`). Badges register
  in a store from inside the 3D tree and a DOM layer over the canvas positions them each
  frame and scales them with distance. drei `<Html>` was removed because it threw
  "removeChild" errors in production on every page change. The HEAD badge is start-aligned
  to the right of its beacon so it never collides with branch badges on the left.
- Stage: sky gradient texture as background, Lightformer environment for reflections,
  light world (soft shadows, sparkles) or night world (reflective floor on wide screens,
  grid, stars, colored lights), Bloom + Vignette, slower camera fly-in, `headroom` prop to
  fit tall badge stacks.
- UI: floating glass sidebar and panels, drifting color blobs, `motion` page transitions,
  `Reveal` scroll fade-ins, story player with a progress timeline, terminal window chrome,
  full-screen hero (scene shifts right only on screens 1024px+, stacks below on phones).
- 3D views are lazy-loaded through `components/lazy-3d.tsx`: first download went from
  ~2 MB to ~740 KB; the 1.2 MB 3D chunk streams in after.
- Tests: GPU-only pieces (EffectComposer, Environment, MeshReflectorMaterial) are mocked
  in `scene3d.test.tsx`; `setup-ui.ts` adds IntersectionObserver, a 2D canvas context and
  `MotionGlobalConfig.skipAnimations`. Animated captions need `findBy*`, and fake timers
  need `shouldAdvanceTime: true` so waitFor still polls.

## Early status (first session, kept for history)
- Scaffolding, command interpreter, 3D graph, terminal UI: all built (~20 files).
- Topics covered: intro, init, staging-and-commits, branching, merging, merge-conflicts,
  rebasing, cherry-pick, reset-and-revert, stash, remotes, push-pull-fetch, tags,
  gitignore, pull-requests.
- `merging.tsx` is the only page fully exercised end-to-end in a live browser
  (localhost:5174/merging): branch creation, fast-forward merge, branch divergence, and
  a real three-way merge commit with two parents all confirmed correct in both the
  terminal output and the 3D graph.
- `npx tsc -b` and `npx oxlint src` both pass clean as of the last check.
- Debug instrumentation (window globals in main.tsx, a stray console.error in
  sandbox-store.ts) has been removed; main.tsx and sandbox-store.ts are clean.

## Bugs found and fixed so far
- `positional()` in `src/lib/git/commands.ts` was eating the branch name after `-b`/`-c`
  (treated like `-m`'s argument). Fixed.
- `git.commit()` needs `disallowEmpty: true` explicitly (isomorphic-git defaults to
  allowing empty commits, real git CLI doesn't). Fixed in `sandbox.ts`.
- Terminal `<input>` had `disabled={entry.busy}`, which force-blurs the input the
  instant busy toggles true/false, breaking focus after every command. Removed; the
  `run()` action's own busy check is the sole guard against double-submit.
- `reset()`/`run()` in `sandbox-store.ts` lacked try/catch, so an uncaught error could
  leave `busy: true` forever. Fixed.
- `Sandbox.wipe()` must generate a brand-new LightningFS database name every time
  (`git-sandbox:${id}:${Date.now()}`), never reuse the old name. LightningFS has no
  `close()`, and `indexedDB.deleteDatabase()` silently no-ops while any old connection to
  that name is open, so reusing the name leaves stale state after reset.
- Buffer polyfill (`src/polyfills.ts`, imported first in `main.tsx`) is required for
  isomorphic-git to run in the browser at all.
- Duplicate `'git status'` entry and a React key-collision risk (using the raw command
  string as `.map()` key) in `init.tsx`'s tryCommands array. Fixed.

## Redesign (2026-10-03)
Goal: make the site friendly for non-developers.
- Warm light theme (cream bg, ink text, teal `accent`, coral `accent-2`), tokens in
  `src/index.css`. Fonts: Fraunces (headings, Google Fonts) + Inter + JetBrains Mono.
- `src/components/scene3d/`: shared 3D kit. `Animated` in `registry.tsx` lerps objects to
  their target and records live positions in a per-canvas registry, so `Edge`, `Flag` and
  `HeadPin` can follow commits as they move. `Stage` = canvas, lights, grid, shadow floor,
  auto camera framing (`padding` prop: ~3.4 for scenes with flags, ~0.3 for zone scenes).
- 3D text uses the bundled `@fontsource/inter` .woff files (`scene3d/fonts.ts`). Without
  this, drei `Text` fetched a font from a CDN and the canvases stayed blank for seconds.
  The latin subset has no glyphs like `…`, so keep 3D labels plain ASCII.
- Live History view (`graph3d/commit-graph-canvas.tsx`): commits are snapshot blocks on a
  table, branches are flags, HEAD is a "YOU ARE HERE" pin.
- Live Files view (`areas3d/file-areas-canvas.tsx`): Your folder / Staging / Saved history
  platforms with file cards, fed by `lib/git/files.ts` (statusMatrix + isIgnored). Store
  entries now carry `files` and `initialized`.
- 3D step-by-step story on every lesson: data in `lib/concepts.ts`, player in
  `components/concept3d/concept-scene.tsx`. Objects with the same id animate between steps.
- Topic page: analogy callout, story, explanation, numbered "Try it yourself" checklist,
  next-lesson link, History/Files tabs. Intro page rebuilt (hero, three places, learning
  path, glossary).
- Fixed in `lib/git/graph.ts`: lanes were claimed in branch-name order, so a branch like
  `feature-login` stole main's older commits (wrong colors). Now main/lane order goes first.
- Verified live: branching, staging-and-commits, push-pull-fetch, merge-conflicts, stash
  story scenes and the live History/Files views. Not yet checked visually: phone width,
  and the remaining stories (init, merging, rebasing, cherry-pick, reset-and-revert,
  remotes, pull-requests, tags, gitignore).
- Note when testing with browser automation: Chrome throttles WebGL in a background tab,
  so canvases can look blank until a frame is forced. That is not an app bug.

## Bug sweep (2026-10-03, after the redesign)
Every lesson's "Try it" script was re-run in the browser after these fixes and gives the
right result.
- Merges (and pull) never updated the working files: isomorphic-git `merge` only moves the
  ref. A later `git add .` then silently deleted files from history. `performMerge()` in
  `commands.ts` now refuses when tracked files are dirty, then force-checks-out the branch.
- Merge conflicts: `MERGE_HEAD` is now written on conflict (`Sandbox.writeMergeHead`), and
  `git commit` makes a real two-parent merge commit from it. Added `git merge --abort`.
  The merge-conflicts lesson script never produced a conflict (branch-b was cut after
  branch-a was merged). Fixed. Conflict markers say `main`, not `HEAD`.
- `Sandbox.revParse()` understands `HEAD~1`, `name^`, short ids and tags. Used by reset,
  revert, cherry-pick, rebase, log <ref>, tag <name> <commit>, checkout <commit>.
- reset: `--mixed` now unstages (`git.resetIndex`), `--hard` force-checks-out. The reset
  lesson now seeds 5 commits so soft/mixed/hard/revert all have room.
- revert only undoes the target commit's own changes and refuses if a later commit touched
  the same file (it used to roll every file back to the parent).
- `git stash` crashed: no `user.name` in the repo config. `Sandbox.init()` and `stash()` now
  call `ensureIdentity()`. `stash list` handles the array isomorphic-git returns.
- Push now refuses when the remote has commits you don't have (`PushRejectedError` in
  `transfer.ts`), like real git. `simulate-teammate-push` used to delete every other file
  in the remote (it committed from an empty working dir). It now checks out first.
- Persistence: the LightningFS db name is stored in localStorage (`git-sandbox-db:<id>`).
  Before, a reload reopened the original pre-reset database. Remotes are stored in the
  repo's git config and rebuilt by `getRemote()`, so they survive a reload too.
- `git status` was rewritten: no more duplicate "Untracked" for staged new files, shows
  deletions, and lists "Unmerged paths" during a conflict.
- init, staging-and-commits and gitignore lessons now start from a plain folder
  (`seedEmptyFolder`), matching their text and their first command, `git init`.
- Pull requests page rebuilt in the new design with its 3D story.

## Automated tests: 100% coverage (2026-10-03)
`npm run check` = types + lint + all tests with coverage. It FAILS if statements, branches,
functions or lines drop below 100% (`thresholds: { 100: true }` in `vitest.config.ts`).
`npm test` runs tests + coverage only. About 11 s total. HTML report: `coverage/index.html`
(git-ignored).
- Two Vitest projects: `logic` (*.test.ts, Node) for the git engine, store and content, and
  `ui` (*.test.tsx, jsdom) for React screens and 3D components.
- 3D components run in `@react-three/test-renderer` (no GPU). `Stage` was split into the
  `<Canvas>` wrapper and `StageScene` so the scene, camera framing and controls are testable.
  Helpers: `src/test/three.ts`, `src/test/state-probe.tsx`.
- `src/test/setup-ui.ts` mocks troika `preloadFont`, adds a controllable
  `FakeResizeObserver` (`globalThis.FakeResizeObserver.instances.at(-1).resize(390)`) and
  stubs `Element.scrollTo`.
- Vitest clears mock call history before each test, so code that runs at import time must be
  imported inside the test after `vi.resetModules()` (see the fonts test).
- Racy-git gotcha: isomorphic-git decides "changed?" from size + mtime. Edits in the same
  millisecond with the same length look unchanged, so tests must change file length.
- Dead defensive branches were removed rather than tested around (casts like `as string`
  where a value is guaranteed). If a new guard is genuinely reachable, add a test for it.

Bugs the coverage push found and fixed:
- `git add <deleted file>` failed; it now stages the deletion.
- merge/rebase/revert/pull returned promises without `await` inside the command's
  try/catch, so unexpected errors skipped the friendly error path.
- Store `ensure()` could seed a lesson twice (React StrictMode runs effects twice), and a
  failing seed left the sandbox "busy" forever. Now guarded, and errors show in the terminal.
- Graph lane sorting used an asymmetric comparator, so `main` could lose lane 0
  depending on sort order.
- Commits made on a detached HEAD (and commits only a tag reaches) were missing from the
  3D history or drawn on top of other commits. HEAD is now walked too and gets its own lane.
  The HEAD pin sits low when the commit has no flags under it.
- The sidebar logo was a NavLink, so on the home page it was announced as the current page.

## Next steps (pick up here)
Last honest rating (2026-10-10): 8/10, up from 7. The user asked to remember these
points and continue later. Items 1, 3 and 4 would take it to about 9; item 2 is the
step to 10. Ask the user which to start with.
1. Load speed: main bundle ~740 KB (mostly isomorphic-git) plus ~1.2 MB 3D chunk. Slow
   first visit on phones. Ideas: lazy-load isomorphic-git and the sandbox until a lesson
   needs it, split three/drei further, check what else is in the main chunk.
2. Real beginners: nobody who does not know git has tried it. The user should watch two
   or three people use it without helping and note where they get stuck.
3. Phone layout not re-checked since the 2D view, story card sizing, stacked file areas,
   progress tracking (sidebar ticks, reset, done box) and the home Continue button. Check
   at phone width in both themes and both 3D and 2D.
4. Accessibility, partly done: scenes have screen reader descriptions. Missing: selecting
   a commit in the History view by keyboard, and announcing changes from commands (a
   polite live region, kept short).
5. Sandbox supports only part of git; other commands say "not supported". Known
   simplifications: cherry-pick and rebase cancel on conflict instead of stopping
   mid-way; reverting a merge commit is not supported.
6. Only Chrome has been checked. Test Safari, Firefox and a real phone.

## Tips for the next session
- Chrome renders 0 fps when its window is hidden. Ask the user to bring the window to the
  front before judging 3D animation in the browser.
- The user's own browser may still hold sandbox data from before the bug fixes. "Start
  over" on a lesson clears it. New visitors are not affected.
- Dev server: `npm run dev` (port 5173). Old servers from earlier sessions can be found with
  `netstat -ano | findstr :5173` and stopped with `taskkill /PID <pid> /F`.

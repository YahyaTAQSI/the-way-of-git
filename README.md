# the-way-of-git

An interactive, visual guide to git for people who have never used it.

Every lesson has a plain-English explanation, a step-by-step 3D story, and a live sandbox
with a real git engine running in your browser ([isomorphic-git](https://isomorphic-git.org)).
The commands you type create real commits, branches and merges, and two live 3D views show
what happened: your history as snapshot blocks with branch flags, and your files moving
between your folder, the staging area and saved history.

Two looks, with a switch in the sidebar: a bright "toy world" with soft clay 3D, and a dark
"night glass" theme with glowing glass blocks.

Nothing leaves your browser. Push, pull and fetch copy real git objects between two
repositories inside the page, because browsers cannot talk to a git server directly.

## Lessons

What is git, git init, staging and commits, branches, merging, merge conflicts, rebasing,
cherry-pick, reset vs revert, stash, remotes, push/pull/fetch, pull requests, tags and
.gitignore.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run check` | Types, lint and all tests. Fails below 100% coverage |
| `npm test` | Tests with coverage only |

## Built with

Vite, React 19, TypeScript, Tailwind CSS v4, react-three-fiber, drei and postprocessing,
motion, zustand,
isomorphic-git with LightningFS, and Vitest.

See `PROGRESS.md` for detailed development notes.

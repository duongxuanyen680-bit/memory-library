# Repository Guidelines

## Project Structure & Module Organization
This is a Vite + React + TypeScript photo wall app backed by Firebase.

- `src/main.tsx` mounts the React app.
- `src/App.tsx` owns auth state, layout, and modal routing.
- `src/components/` contains UI components such as `Bookshelf`, `UploadModal`, and `PhotoDetail`.
- `src/firebase.ts` initializes Firebase Auth and Firestore.
- `src/types.ts` stores shared TypeScript types.
- `src/index.css` contains global styling and Tailwind-related CSS.
- `assets/` is reserved for static project assets.
- Root config includes `vite.config.ts`, `tsconfig.json`, `firebase-*.json`, and `.env.example`.

## Build, Test, and Development Commands
Run commands from the repository root.

- `npm install` installs dependencies from `package-lock.json`.
- `npm run dev` starts the Vite development server on port `3000`.
- `npm run build` creates the production build in `dist/`.
- `npm run preview` serves the built app locally for a production-like check.
- `npm run lint` runs `tsc --noEmit` for TypeScript validation.
- `npm run clean` removes generated artifacts. On Windows, use a shell that supports `rm -rf`, or use the PowerShell equivalent.

## Coding Style & Naming Conventions
Use TypeScript and React function components. Keep component files in PascalCase, for example `UploadModal.tsx`, and keep shared types in `src/types.ts`. Use two-space indentation in JSX-heavy files, single quotes where practical, and explicit interfaces for component props. Prefer existing dependencies: `lucide-react` for icons, `motion/react` for animation, and Tailwind-style utility classes for styling.

## Testing Guidelines
No test framework or test directory is configured. Before submitting changes, run `npm run lint` and manually exercise Google sign-in, photo list display, upload submission, photo detail view, and sign-out. If tests are added later, place component tests near the relevant component or under `src/__tests__/`, and name them `*.test.tsx`.

## Commit & Pull Request Guidelines
This folder is not currently initialized as a Git repository, so no project-specific commit history is available. Use concise imperative commit messages such as `Add photo detail modal` or `Fix Firebase upload state`. Pull requests should include a short description, manual verification steps, linked issue if applicable, and screenshots or screen recordings for UI changes.

## Security & Configuration Tips
Keep local secrets out of version control. Copy `.env.example` to `.env.local` for local values such as `GEMINI_API_KEY` and `APP_URL`. Review Firebase configuration changes carefully because `src/firebase.ts` controls the live Auth and Firestore targets.

## Agent-Specific Instructions
只要用户点名某个 skill，先提取并执行它的硬性流程，不要只复用它的产物结构。
所有关于 UI、视觉风格、交互原型、设计探索、设计评审、动画 Demo、幻灯片视觉或 HTML 高保真产出的工作，都必须先使用 `huashu-design` skill，并按该 skill 的硬性流程执行。

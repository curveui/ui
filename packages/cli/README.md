# @curveui/cli

Add [Curve UI](https://curveui.com) components to a React project. The code is copied into your project, so you can edit it.

<a href="https://curveui.com"><img alt="Curve UI components in use" src="https://raw.githubusercontent.com/curveui/ui/main/.github/assets/demo-light.webp" width="100%"></a>

You need Node.js 20 or newer. You don't need Tailwind or shadcn set up first.

## Quick start

**1. Set up your project.** Run this in your app's folder, the one with `package.json`:

```sh
npx @curveui/cli init
```

No project yet? Run it in an empty folder and choose Next.js or Vite.

**2. Add a component:**

```sh
npx curveui add button
```

**3. Use it.** In Next.js, for example in `app/page.tsx`:

```tsx
import { Button } from "@/components/curve/button/button";

export default function Page() {
  return <Button>Save changes</Button>;
}
```

In Vite, for example in `src/App.tsx`, use a relative path:

```tsx
import { Button } from "./components/curve/button/button";

export default function App() {
  return <Button>Save changes</Button>;
}
```

That's it. Find more components at [curveui.com](https://curveui.com/components/button). The name to use is the last part of
the page's address: `curveui.com/components/date-picker` is `date-picker`.

## Commands

| I want to | Run |
|---|---|
| Set up the project I'm in | `npx @curveui/cli init` |
| Start a new Next.js project | `npx @curveui/cli init my-app --next` |
| Start a new Vite project | `npx @curveui/cli init my-app --vite` |
| Set up one app in a monorepo | `npx @curveui/cli init apps/web` |
| Add one component | `npx curveui add button` |
| Add several at once | `npx curveui add button dialog tabs` |
| Get the latest version of a component | `npx curveui add button --overwrite` |
| Sign in for Pro components | `npx @curveui/cli@latest login` |
| See the help | `npx curveui --help` |

`--overwrite` replaces your copy, including any changes you made to it. Commit your work first.

After `init my-app`, go into the new folder with `cd my-app` before you add components.

### With pnpm, Yarn or Bun

| | Set up | Add |
|---|---|---|
| pnpm | `pnpm dlx @curveui/cli init` | `pnpm curveui add button` |
| Yarn | `yarn dlx @curveui/cli init` | `yarn curveui add button` |
| Bun | `bunx @curveui/cli init` | `bunx curveui add button` |

### Without npx

Install it once on your computer, then use the short command in any project:

```sh
npm install -g @curveui/cli
curveui init
curveui add button
```

## What `init` changes

- **`components.json`**: adds the Curve UI registries, and creates the file if you don't have one.
- **`tsconfig.json`** or **`jsconfig.json`**: adds the `@/` import path, only if you have no path like it and no `components.json`.
- **`components/curve/foundation.css`**: adds the colours, spacing and motion that every component uses.
- **Your entry file**, such as `app/layout.tsx` or `src/main.tsx`: imports that CSS file.
- **`package.json`**: adds `@curveui/cli` to your dev dependencies, so `npx curveui` works for your whole team.

You can run it again safely. It leaves alone what is already set up.

Components go in `components/curve/`, or `src/components/curve/` if your project has a `src` folder.

## Dark mode and accent colour

Set them on the `<html>` element:

```html
<html data-theme="dark" data-accent="violet">
```

Accents: `neutral`, `blue`, `violet`, `rose`, `coral`, `orange`, `amber`, `green`. More in the
[theming guide](https://curveui.com/docs/theming).

## Pro components

1. Create a token under Plan in [your account](https://curveui.com/account?section=plan).
2. Sign in once on your computer, and paste the token when it asks:

   ```sh
   npx @curveui/cli@latest login
   ```

3. Add Pro components the same way, in any project: `npx curveui add kanban-board`

The token is saved in a private file on your computer (`~/.config/curveui/token`), not in your project.
`npx @curveui/cli logout` removes it.

**On a build server, or to use another token in one project,** set `CURVEUI_TOKEN` in the environment or in `.env.local`
instead. It is used before the saved one. Don't commit it.

## If something goes wrong

| Message | What to do |
|---|---|
| `Set up this project first` | Run `npx @curveui/cli init` in this folder. |
| `No package.json here, and the folder isn't empty` | Go to your app's folder first, or name a new one: `npx @curveui/cli init my-app`. |
| `This looks like the top of a monorepo` | Run `init` with one of the apps it lists. |
| `Not in the free library` | Check the spelling. If it's a Pro component, run `npx @curveui/cli@latest login` first. |
| `Unknown command: login` | This project has an older version. Update it: `npm install -D @curveui/cli@latest`. |
| `failed to resolve import "@/components/…"` in Vite | Use a relative path, as in step 3, or [set up `@/` in Vite](https://curveui.com/docs/installation#vite). |

Still stuck? [Open an issue](https://github.com/curveui/ui/issues).

## Good to know

It runs the [shadcn CLI](https://ui.shadcn.com/docs/cli) for you, so other options are passed to `shadcn add`.
It collects no data. MIT licensed.

# @curveui/cli

Sets up [Curve UI](https://curveui.com) in a React project and adds its components. It runs the
[shadcn CLI](https://ui.shadcn.com/docs/cli) for you, so the source lands in your project and is yours to edit.

```sh
npx @curveui/cli init        # once per project
npx curveui add button       # any time after that
```

<img alt="Curve UI components in use" src="https://raw.githubusercontent.com/curveui/ui/main/.github/assets/demo-light.webp" width="100%">

Use it often? Install it once with `npm install -g @curveui/cli`, then run `curveui init` and `curveui add button`.

## init

In an existing project, run it in the app's folder. It:

1. adds the `@curveui` and `@curveui-pro` registries to `components.json`, creating the file if there is none
   (and an `@/` path in `tsconfig.json`, which shadcn needs)
2. installs the design tokens and imports them in your app's entry file, before your own CSS
3. adds this package to your dev dependencies, so `npx curveui` works

You don't need Tailwind. Running it again changes nothing that is already set up.

To start a new project, run it in an empty folder and choose Next.js or Vite, or name a folder: `npx @curveui/cli init my-app --next` (or `--vite`).
In a monorepo, name the app: `npx @curveui/cli init apps/web`.

## add

`npx curveui add <name...>` installs components and blocks by name into `components/curve/`. Browse them at
[curveui.com](https://curveui.com/components/button). Other options go to `shadcn add`, such as `--overwrite`.

[Pro](https://curveui.com/pricing) components install the same way. Create a token in
[your account](https://curveui.com/account?section=plan) and put it in `.env.local` as `CURVEUI_TOKEN`.

MIT licensed. It collects no data.

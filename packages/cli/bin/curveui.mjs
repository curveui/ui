#!/usr/bin/env node
// Sets up Curve UI in a new or existing React project (init) and adds components by name (add), through the shadcn CLI.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { emitKeypressEvents } from "node:readline";

const SITE = "https://curveui.com";
const PACKAGE = "@curveui/cli";
const VERSION = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
const REGISTRIES = {
  "@curveui": `${SITE}/r/{name}.json`,
  "@curveui-pro": { url: `${SITE}/r/pro/{name}.json`, headers: { Authorization: "Bearer ${CURVEUI_TOKEN}" } },
};
// Where frameworks load global CSS, most specific first
const ENTRIES = ["app/layout", "src/app/layout", "app/root", "src/routes/__root", "pages/_app", "src/pages/_app", "src/main", "src/index"].flatMap((p) => [`${p}.tsx`, `${p}.jsx`, `${p}.ts`, `${p}.js`]);

// ─── Colour ───

const useColor = !process.env.NO_COLOR && (Boolean(process.env.FORCE_COLOR) || (process.stdout.isTTY && process.env.TERM !== "dumb"));
const paint = (open, close = 39) => (text) => (useColor ? `\x1b[${open}m${text}\x1b[${close}m` : text);
const bold = paint(1, 22);
const dim = paint(2, 22);
const red = paint(31);
const green = paint(32);
const yellow = paint(33);
const cyan = paint(36);
const violet = paint("38;5;141");
const mint = paint("38;5;79");

const HELP = `${bold(violet("Curve UI"))} ${dim(SITE)}

  ${cyan(`npx ${PACKAGE} init`)} [folder]   Set up a project. In an empty or new folder it creates one first:
                                   --next for Next.js, --vite for Vite
  ${cyan("npx curveui add")} <name...>        Add components or blocks, e.g. npx curveui add button dialog
  ${cyan("npx curveui login")}                Save your Pro token on this computer, for every project
  ${cyan("npx curveui logout")}               Remove it from this computer
`;

let cwd = process.cwd();
const at = (...p) => join(cwd, ...p);
const say = (text) => console.log(text.replace(/^✓/, green("✓")).replace(/^!/, yellow("!")));
const show = (file) => relative(cwd, file).split(sep).join("/");
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
function fail(text) {
  console.error(`${red("✗")} ${text}`);
  process.exit(1);
}

// ─── Running other tools ───

function run(cmd, args) {
  // Windows starts these through a shell, so only plain arguments may reach it
  const odd = args.find((a) => !/^[\w@/.:=,^-]+$/.test(a));
  if (odd !== undefined) fail(`Can't use this argument: ${odd}`);
  // The npx that started this passes its own --package and --call on, which would change what the inner one runs
  const env = { ...process.env };
  delete env.npm_config_package;
  delete env.npm_config_call;
  const { status, error } = spawnSync(cmd, args, { cwd, env, stdio: "inherit", shell: process.platform === "win32" });
  if (error) fail(`Couldn't run ${cmd}: ${error.message}`);
  return status === 0;
}

/** The project's package manager, from its lockfile here or in a folder above; for a new project, the one running this */
function packageManager() {
  for (let dir = cwd; ; dir = dirname(dir)) {
    const has = (f) => existsSync(join(dir, f));
    if (has("pnpm-lock.yaml")) return "pnpm";
    if (has("bun.lock") || has("bun.lockb")) return "bun";
    if (has("yarn.lock")) return "yarn";
    if (has("package-lock.json")) return "npm";
    if (dir === dirname(dir) || has(".git")) break;
  }
  return process.env.npm_config_user_agent?.match(/^(pnpm|bun|yarn)/)?.[1] ?? "npm";
}

function runPackage(name, ...args) {
  const pm = packageManager();
  const [cmd, ...pre] = pm === "pnpm" ? ["pnpm", "dlx"] : pm === "bun" ? ["bunx"] : ["npx", "--yes"];
  return run(cmd, [...pre, name, ...args]);
}
const shadcn = (...args) => runPackage("shadcn@latest", ...args);

// ─── Questions ───

/** A list to choose from with the arrow keys, a number or the first letter; Enter confirms. */
function choose(question, options) {
  const { stdin, stdout } = process;
  let active = 0;
  let drawn = 0;
  const draw = (lines) => {
    stdout.write(`${drawn ? `\x1b[${drawn}A` : ""}\x1b[J${lines.join("\n")}\n`);
    drawn = lines.length;
  };
  const list = () =>
    draw([
      `${violet("◆")} ${bold(question)}`,
      ...options.map((o, i) => `${violet("│")}  ${i === active ? `${o.color("●")} ${bold(o.color(o.label))}  ${dim(o.hint)}` : dim(`○ ${o.label}`)}`),
      `${violet("└")}  ${dim("↑/↓ to move, Enter to choose")}`,
    ]);
  return new Promise((done) => {
    const finish = (chosen) => {
      stdin.off("keypress", onKey);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\x1b[?25h");
      if (chosen) draw([`${green("✓")} ${question} ${bold(chosen.color(chosen.label))}`, ""]);
      done(chosen?.value ?? null);
    };
    const onKey = (text, key) => {
      if ((key.ctrl && key.name === "c") || key.name === "escape") return finish(null);
      if (key.name === "return" || key.name === "enter") return finish(options[active]);
      const picked = options.findIndex((o, i) => text === String(i + 1) || text?.toLowerCase() === o.label[0].toLowerCase());
      if (picked >= 0) active = picked;
      else if (["up", "left", "k"].includes(key.name)) active = (active + options.length - 1) % options.length;
      else if (["down", "right", "j", "tab"].includes(key.name)) active = (active + 1) % options.length;
      else return;
      list();
    };
    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("keypress", onKey);
    stdout.write("\x1b[?25l");
    list();
  });
}

/** One hidden line: typed or pasted. Null when cancelled. */
function askSecret(question) {
  const { stdin, stdout } = process;
  let value = "";
  const draw = () => stdout.write(`\r\x1b[K${violet("◆")} ${bold(question)} ${"•".repeat(Math.min(value.length, 24))}`);
  return new Promise((done) => {
    const finish = (result) => {
      stdin.off("keypress", onKey);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      done(result);
    };
    const onKey = (text, key) => {
      if ((key.ctrl && key.name === "c") || key.name === "escape") return finish(null);
      if (key.name === "return" || key.name === "enter") return finish(value);
      if (key.name === "backspace") value = value.slice(0, -1);
      else if (key.ctrl && key.name === "u") value = "";
      else if (text && !key.ctrl && !key.meta && text >= " ") value += text;
      draw();
    };
    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("keypress", onKey);
    draw();
  });
}

// ─── The Pro token ───

const TOKENS_PAGE = `${SITE}/account?section=plan`;
const TOKEN_FILE = join(process.env.XDG_CONFIG_HOME || (process.platform === "win32" && process.env.APPDATA) || join(homedir(), ".config"), "curveui", "token");

const savedToken = () => (existsSync(TOKEN_FILE) ? readFileSync(TOKEN_FILE, "utf8").trim() : "");
/** Set in the shell or in the project's env files, which shadcn reads by itself. It wins over the saved one. */
const projectToken = () => Boolean(process.env.CURVEUI_TOKEN) || [".env.local", ".env", ".env.development", ".env.development.local"].some((f) => existsSync(at(f)) && /^\s*(export\s+)?CURVEUI_TOKEN=/m.test(readFileSync(at(f), "utf8")));

/** Asks the Pro registry for a name it doesn't have: 404 means the token was accepted. */
async function checkToken(token) {
  const res = await fetch(`${SITE}/r/pro/login-check.json`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (res?.status === 404) return;
  if (res?.status === 401) fail(`That token doesn't work. Create a new one at ${TOKENS_PAGE}`);
  if (res?.status === 403) fail(`That account has no active Pro plan. See ${SITE}/pricing`);
  fail(`Couldn't check the token with ${SITE}. Check your connection and try again.`);
}

async function login(args) {
  // Not as an argument: it would stay in the shell's history
  if (args.length) fail("Run login on its own, then paste the token when it asks.");
  let answer;
  if (process.stdin.isTTY && process.stdout.isTTY) {
    say(`Create a token under Plan in your account: ${violet(TOKENS_PAGE)}\n`);
    answer = await askSecret("Paste your token:");
    if (answer === null) fail("Nothing was saved.");
  } else answer = readFileSync(0, "utf8");
  // Copied with its name from the account page, or on its own
  const token = answer.trim().replace(/^(export\s+)?CURVEUI_TOKEN=/, "").replace(/^["']|["']$/g, "");
  if (!/^cui_[0-9a-f]{48}$/.test(token)) fail(`That isn't a Curve UI token. It starts with cui_. Copy it again, or create a new one at ${TOKENS_PAGE}`);
  await checkToken(token);
  mkdirSync(dirname(TOKEN_FILE), { recursive: true, mode: 0o700 });
  writeFileSync(TOKEN_FILE, `${token}\n`, { mode: 0o600 });
  chmodSync(TOKEN_FILE, 0o600);
  say(`✓ Signed in on this computer. Pro components now install in every project.\n\n  ${cyan("npx curveui add kanban-board")}`);
  if (projectToken()) say("\n! CURVEUI_TOKEN is also set in your shell or in this project, and is used instead here.");
}

function logout() {
  if (!savedToken()) return say("You aren't signed in on this computer.");
  rmSync(TOKEN_FILE);
  say(`✓ Removed the token from this computer. To stop it working everywhere, delete it at ${TOKENS_PAGE}`);
}

// ─── New projects ───

async function createProject(flags) {
  let kind = flags.includes("--next") ? "next" : flags.includes("--vite") ? "vite" : null;
  if (!kind) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) fail(`There's no project here. To create one, add --next or --vite: npx ${PACKAGE} init my-app --next`);
    kind = await choose("No project here yet. Create one with", [
      { value: "next", label: "Next.js", hint: "App Router and TypeScript", color: cyan },
      { value: "vite", label: "Vite", hint: "React and TypeScript", color: mint },
    ]);
    if (!kind) fail("Nothing was created.");
  }
  mkdirSync(cwd, { recursive: true });
  const pm = packageManager();
  const made = kind === "next" ? runPackage("create-next-app@latest", ".", "--ts", "--app", "--yes", `--use-${pm}`) : runPackage("create-vite@latest", ".", "--template", "react-ts", "--no-interactive") && run(pm, ["install"]);
  if (!made || !existsSync(at("package.json"))) fail("The project wasn't created. Fix the problem above, then run this again.");
}

/** At the top of a monorepo: the React apps inside it, so the message can name them */
function workspaceApps() {
  const found = [];
  for (const area of ["apps", "packages", "sites", "."]) {
    if (!existsSync(at(area))) continue;
    for (const e of readdirSync(at(area), { withFileTypes: true })) {
      const dir = join(area, e.name);
      if (!e.isDirectory() || e.name === "node_modules" || !existsSync(at(dir, "package.json"))) continue;
      if (ENTRIES.some((p) => existsSync(at(dir, p)))) found.push(dir.split(sep).join("/"));
    }
  }
  return [...new Set(found)];
}

// ─── components.json ───

/** tsconfig and jsconfig allow comments and trailing commas */
function parseLoose(text) {
  const plain = text.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, string) => string ?? "").replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (_, string) => string ?? "");
  return JSON.parse(plain);
}

/** The project's import alias for its source folder, such as "@" for src/, following local "extends" */
function findAlias(file, depth = 0) {
  if (depth > 4 || !existsSync(file)) return null;
  let config;
  try {
    config = parseLoose(readFileSync(file, "utf8"));
  } catch {
    return fail(`${show(file)} couldn't be read. Fix it, then run this again.`);
  }
  for (const [key, targets] of Object.entries(config.compilerOptions?.paths ?? {})) {
    // "@/*" → "./src/*"; not aliases for one package, like "@acme/ui/*"
    if (/^[@~#$]\/\*$/.test(key) && /^(\.\/)?((src|app)\/)?\*$/.test(targets?.[0] ?? "")) return key.slice(0, -2);
  }
  for (const parent of [config.extends ?? []].flat()) {
    if (!parent.startsWith(".")) continue;
    const found = findAlias(resolve(dirname(file), parent.endsWith(".json") ? parent : `${parent}.json`), depth + 1);
    if (found) return found;
  }
  return null;
}

/** Adds "@/*" to tsconfig.json as text, which keeps its comments and formatting. */
function addAlias(file, base) {
  const entry = `"@/*": ["./${base}*"]`;
  if (!existsSync(file)) return writeFileSync(file, `{\n  "compilerOptions": {\n    "paths": { ${entry} }\n  }\n}\n`);
  const text = readFileSync(file, "utf8");
  const options = parseLoose(text).compilerOptions;
  const [open, added] = options?.paths ? [/"paths"\s*:\s*\{/, entry] : options ? [/"compilerOptions"\s*:\s*\{/, `"paths": { ${entry} }`] : [/\{/, `"compilerOptions": {\n    "paths": { ${entry} }\n  }`];
  const found = text.match(open);
  const end = found.index + found[0].length;
  const comma = /^\s*\}/.test(text.slice(end)) ? "" : ",";
  writeFileSync(file, `${text.slice(0, end)}\n${options ? "    " : "  "}${added}${comma}${text.slice(end)}`);
}

/** What shadcn needs to know about a project that has never used it. Its own init would ask for Tailwind, which Curve UI doesn't need. */
function writeConfig(entry) {
  const typescript = existsSync(at("tsconfig.json"));
  const file = at(typescript ? "tsconfig.json" : "jsconfig.json");
  const base = existsSync(at("src")) ? "src/" : "";
  let alias = findAlias(file);
  if (!alias) {
    addAlias(file, base);
    alias = "@";
    say(`✓ Added the "@/" path to ${show(file)}`);
  }
  const css = entry && readFileSync(at(entry), "utf8").match(/import\s+["'](\.[^"']+\.css)["']/)?.[1];
  const config = {
    $schema: "https://ui.shadcn.com/schema.json",
    style: "new-york",
    rsc: /(^|\/)app\/layout\./.test(entry ?? ""),
    tsx: typescript,
    tailwind: { config: "", css: css ? show(resolve(dirname(at(entry)), css)) : `${base}index.css`, baseColor: "neutral", cssVariables: true },
    aliases: { components: `${alias}/components`, utils: `${alias}/lib/utils`, ui: `${alias}/components/ui`, lib: `${alias}/lib`, hooks: `${alias}/hooks` },
  };
  writeFileSync(at("components.json"), `${JSON.stringify(config, null, 2)}\n`);
  say("✓ Created components.json");
}

function addRegistries() {
  const text = readFileSync(at("components.json"), "utf8");
  let config;
  try {
    config = JSON.parse(text);
  } catch {
    fail("components.json isn't valid JSON. Fix it, then run this again.");
  }
  const missing = Object.keys(REGISTRIES).filter((name) => !config.registries?.[name]);
  if (!missing.length) return false;
  config.registries = { ...config.registries, ...Object.fromEntries(missing.map((name) => [name, REGISTRIES[name]])) };
  const indent = text.match(/^([ \t]+)"/m)?.[1] ?? "  ";
  writeFileSync(at("components.json"), `${JSON.stringify(config, null, indent)}\n`);
  return true;
}

// ─── Design tokens ───

/** The installed tokens file. Where it lands depends on the project's aliases, so look for it. */
function findFoundation(dir = cwd, depth = 0) {
  if (depth > 6) return null;
  const direct = join(dir, "curve", "foundation.css");
  if (existsSync(direct)) return direct;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith(".") || ["node_modules", "dist", "build", "out", "public"].includes(e.name)) continue;
    const found = findFoundation(join(dir, e.name), depth + 1);
    if (found) return found;
  }
  return null;
}

/** Adds the import before the entry's first import, so the project's own CSS still wins. */
function importFoundation(file, entry) {
  if (!entry) return say(`! Import this once where your app loads its CSS: ${show(file)}`);
  const code = readFileSync(at(entry), "utf8");
  if (code.includes("curve/foundation.css")) return say(`✓ ${entry} already imports the design tokens`);
  const line = `import "${importPath(entry, file)}";`;
  const first = code.search(/^import\b/m);
  if (first < 0) return say(`! Add this at the top of ${entry}: ${line}`);
  const eol = code.includes("\r\n") ? "\r\n" : "\n";
  writeFileSync(at(entry), code.slice(0, first) + line + eol + code.slice(first));
  say(`✓ Imported the design tokens in ${entry}`);
}

function importPath(from, file) {
  const rel = relative(dirname(at(from)), file).split(sep).join("/");
  return rel.startsWith(".") ? rel : `./${rel}`;
}

const findEntry = () => ENTRIES.find((p) => existsSync(at(p)));

function setUpTokens() {
  let foundation = findFoundation();
  if (!foundation) {
    if (!shadcn("add", "@curveui/curve-foundation", "--yes")) fail("Couldn't install the design tokens. Fix the problem above, then run this again.");
    foundation = findFoundation();
    if (!foundation) fail("The design tokens were installed, but not where this could find them. Import curve/foundation.css in your app's entry file.");
  }
  importFoundation(foundation, findEntry());
  return foundation;
}

// ─── Commands ───

async function init(args) {
  const flags = args.filter((a) => a.startsWith("-"));
  const [folder, extra] = args.filter((a) => !a.startsWith("-"));
  const unknown = extra ?? flags.find((f) => !["--next", "--vite"].includes(f));
  if (unknown) fail(`Unknown option: ${unknown}\n\n${HELP}`);
  if (folder) cwd = resolve(cwd, folder);

  if (!existsSync(at("package.json"))) {
    const files = existsSync(cwd) ? readdirSync(cwd).filter((f) => ![".git", ".DS_Store"].includes(f)) : [];
    if (files.length) fail("No package.json here, and the folder isn't empty. Run this in your project's folder, or name a new one: npx @curveui/cli init my-app");
    await createProject(flags);
  }

  const pkg = readJson(at("package.json"));
  const uses = (name) => ["dependencies", "devDependencies", "peerDependencies"].some((k) => pkg[k]?.[name]);
  const entry = findEntry();
  if (!entry && !existsSync(at("components.json"))) {
    const apps = workspaceApps();
    if (apps.length) fail(`This looks like the top of a monorepo. Set up one app at a time:\n${apps.map((a) => `  npx ${PACKAGE} init ${a}`).join("\n")}`);
    if (!uses("react")) fail("This project doesn't use React, which Curve UI needs.");
  }

  if (!existsSync(at("components.json"))) writeConfig(entry);
  say(addRegistries() ? "✓ Added the Curve UI registries to components.json" : "✓ components.json already has the Curve UI registries");
  const foundation = setUpTokens();

  // In the project, so "npx curveui add" works here and for everyone who installs it
  const pm = packageManager();
  let short = uses(PACKAGE);
  if (!short) {
    say(`Adding ${PACKAGE} to the project's dev dependencies.`);
    short = run(pm, [pm === "npm" ? "install" : "add", "-D", `${PACKAGE}@^${VERSION}`]);
  }
  const add = short ? { npm: "npx curveui", pnpm: "pnpm curveui", yarn: "yarn curveui", bun: "bunx curveui" }[pm] : `npx ${PACKAGE}`;
  const button = join(dirname(foundation), "button", "button");
  say(`\n${bold(green("Ready."))}${folder ? ` Go to the project first: ${cyan(`cd ${folder}`)}` : ""}\n\n  ${cyan(`${add} add button`)}${entry ? `\n  import { Button } from "${importPath(entry, button)}";   ${dim(`in ${entry}`)}` : ""}\n\nBrowse components: ${violet(`${SITE}/components/button`)}`);
}

async function add(args) {
  const names = args.filter((a) => !a.startsWith("-"));
  const flags = args.filter((a) => a.startsWith("-"));
  if (!names.length) fail("Name at least one component, e.g. npx curveui add button");
  const wrong = names.find((n) => !/^[a-z0-9-]+$/.test(n));
  if (wrong) fail(`"${wrong}" isn't a component name. Use the name from its page, e.g. button`);
  if (!existsSync(at("components.json"))) fail(`Set up this project first: npx ${PACKAGE} init`);
  addRegistries();
  const res = await fetch(`${SITE}/r/registry.json`, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!res?.ok) fail(`Couldn't reach ${SITE}. Check your connection and try again.`);
  const free = new Set((await res.json()).items.map((i) => i.name));
  // Not free: Pro. The Pro registry checks the token and says so when there's no such component.
  const pro = names.filter((n) => !free.has(n));
  if (pro.length && !projectToken()) {
    const saved = savedToken();
    if (saved) process.env.CURVEUI_TOKEN = saved;
  }
  if (pro.length && !projectToken()) {
    fail(`Not in the free library: ${pro.join(", ")}\nCheck the spelling. If it's a Pro component, sign in once on this computer: npx ${PACKAGE} login`);
  }
  if (!findFoundation()) setUpTokens();
  if (!shadcn("add", ...names.map((n) => `${free.has(n) ? "@curveui" : "@curveui-pro"}/${n}`), ...flags)) process.exit(1);
}

const [command, ...args] = process.argv.slice(2);
if (command === "init") await init(args);
else if (command === "add") await add(args);
else if (command === "login") await login(args);
else if (command === "logout") logout();
else if (!command || ["help", "--help", "-h"].includes(command)) say(HELP);
else if (["--version", "-v"].includes(command)) say(VERSION);
else fail(`Unknown command: ${command}\n\n${HELP}`);

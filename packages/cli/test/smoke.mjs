// Runs the command the way a person would, in empty folders: creates a project, adds a component, builds it,
// then signs in and out. CI runs it on Windows, macOS and Linux.
//   node packages/cli/test/smoke.mjs [next|vite|login ...]      PM=pnpm|yarn|bun picks the package manager
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CLI = fileURLToPath(new URL("../bin/curveui.mjs", import.meta.url));
const windows = process.platform === "win32";
const pm = process.env.PM || "npm";
const root = mkdtempSync(join(tmpdir(), "curveui smoke ")); // a space in the path, as in many Windows user folders
// What the package manager would report; create-next-app writes the version into the project
const version = spawnSync(pm, ["--version"], { encoding: "utf8", shell: windows }).stdout.trim();
const env = { ...process.env, npm_config_user_agent: `${pm}/${version} node`, XDG_CONFIG_HOME: join(root, "config") };
delete env.CURVEUI_TOKEN;

const node = (args, options = {}) => spawnSync(process.execPath, args, { env, encoding: "utf8", ...options });
const steps = {
  next: () => project("next", "app/page.tsx"),
  vite: () => project("vite", "src/App.tsx"),
  login,
};

function project(kind, page) {
  const dir = join(root, kind);
  const made = node([CLI, "init", kind, `--${kind}`], { cwd: root, stdio: ["ignore", "inherit", "inherit"] });
  assert.equal(made.status, 0, "init failed");
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  assert.ok(pkg.devDependencies["@curveui/cli"], "the command wasn't added to the project");
  console.log("saved as", pkg.devDependencies["@curveui/cli"]);
  assert.equal(node([CLI, "add", "button"], { cwd: dir, stdio: ["ignore", "inherit", "inherit"] }).status, 0, "add failed");

  const button = ["", "src/"].map((d) => `${d}components/curve/button/button`).find((f) => existsSync(join(dir, `${f}.tsx`)));
  assert.ok(button, "button.tsx wasn't written");
  const from = kind === "next" ? `../${button}` : `./${button.replace("src/", "")}`;
  writeFileSync(join(dir, page), `import { Button } from "${from}";\nexport default function Page() {\n  return <Button>Save</Button>;\n}\n`);
  const built = spawnSync(pm, ["run", "build"], { cwd: dir, env, stdio: "inherit", shell: windows });
  assert.equal(built.status, 0, "the project doesn't build");
}

function login() {
  const token = `cui_${"ab".repeat(24)}`;
  const run = (args, input, status) => {
    const stub = join(root, "stub.mjs");
    writeFileSync(stub, `globalThis.fetch = async () => ({ status: ${status} });`);
    return node(["--import", pathToFileURL(stub).href, CLI, ...args], { cwd: root, input });
  };
  const file = join(env.XDG_CONFIG_HOME, "curveui", "token");
  assert.match(run(["login"], "nope", 404).stderr, /isn't a Curve UI token/);
  assert.match(run(["login"], token, 401).stderr, /doesn't work/);
  assert.match(run(["login"], token, 403).stderr, /no active Pro plan/);
  assert.equal(existsSync(file), false, "a refused token was saved");
  const ok = run(["login"], `CURVEUI_TOKEN=${token}\r\n`, 404);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(readFileSync(file, "utf8").trim(), token);
  if (!windows) assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.equal(run(["logout"], "", 404).status, 0);
  assert.equal(existsSync(file), false, "logout left the token");
}

const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(steps)) {
  console.log(`\n── ${name} (${process.platform}, ${pm})`);
  steps[name]();
  console.log(`✓ ${name}`);
}

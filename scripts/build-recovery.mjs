import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
const manifest = JSON.parse(
  fs.readFileSync("recovery/.openai/hosting.json", "utf8"),
);
if (
  manifest.project_id ===
  JSON.parse(fs.readFileSync("production/.openai/hosting.json", "utf8"))
    .project_id
)
  throw Error("Recovery must use a separate Site");
const origin =
  "https://make-enterprise-recovery-phlppgdfry.kippieg.chatgpt.site";
fs.mkdirSync("recovery/dist/server", { recursive: true });
fs.mkdirSync("recovery/dist/.openai", { recursive: true });
await build({
  entryPoints: ["recovery/src/worker.js"],
  outfile: "recovery/dist/server/index.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  define: {
    __RECOVERY_ORIGIN__: JSON.stringify(origin),
    __SOURCE_COMMIT__: JSON.stringify(
      execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    ),
  },
  minify: true,
});
fs.copyFileSync(
  "recovery/.openai/hosting.json",
  "recovery/dist/.openai/hosting.json",
);
console.log(
  "Built isolated recovery Worker without production integration credentials.",
);

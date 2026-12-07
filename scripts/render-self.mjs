#!/usr/bin/env node
/**
 * Render the self-hosted provider roots (`.claude/` and `.opencode/`) from the
 * canonical `harness/` source. Hooks, settings and the OpenCode plugin are
 * install-time only; `design-harness init` materializes them in a target.
 *
 * Usage:
 *   node scripts/render-self.mjs           # write changed files
 *   node scripts/render-self.mjs --check   # fail on drift
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPolicy } from "../harness/runtime/policy.mjs";
import {
  checkConfigs,
  checkMirror,
  renderConfigs,
  renderMirror,
  MIRROR_ENGINES,
} from "../harness/runtime/mirror.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const policy = loadPolicy(ROOT);

if (process.argv.includes("--check")) {
  const result = checkMirror({ root: ROOT, source: ROOT, policy, engines: MIRROR_ENGINES });
  const configs = checkConfigs({ root: ROOT, policy });
  const problems = [...result.problems, ...configs.problems];
  if (!result.ok || !configs.ok) {
    console.error(`self-host: FAIL (${problems.length} problem(s))`);
    for (const problem of problems) console.error(`  ${problem}`);
    console.error("run: node scripts/render-self.mjs");
    process.exitCode = 1;
  } else {
    console.log(`self-host: PASS (${result.checked + configs.checked} files)`);
  }
} else {
  const result = renderMirror({ root: ROOT, source: ROOT, policy, engines: MIRROR_ENGINES });
  const configs = renderConfigs({ root: ROOT, policy });
  console.log(`self-host: ${result.written.length + configs.written.length} written, ${result.unchanged.length + configs.unchanged.length} unchanged, ${result.removed.length} removed`);
  for (const file of [...result.written, ...configs.written]) console.log(`  ${file}`);
  for (const file of result.removed) console.log(`  removed ${file}`);
}

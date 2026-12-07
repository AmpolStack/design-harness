import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPolicy } from "../harness/runtime/policy.mjs";
import { doctorExitCode, runDoctor } from "../harness/runtime/doctor.mjs";
import { install, uninstall } from "../harness/runtime/install.mjs";

const SOURCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("install materializes both engines and doctor passes", () => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), "design-harness-"));
  try {
    const result = install({ target, source: SOURCE, engines: ["claude", "opencode"] });
    assert.deepEqual(result.engines, ["claude", "opencode"]);
    assert.deepEqual(result.skipped, []);

    for (const file of [
      ".design-harness/policy.json",
      ".design-harness/runtime/guard.mjs",
      ".mcp.json",
      ".claude/agents/design-specifier.md",
      ".claude/commands/design-extract-devtools.md",
      ".claude/commands/design-lint.md",
      ".claude/skills/design-extract/SKILL.md",
      ".claude/skills/design-extract-devtools/SKILL.md",
      ".claude/hooks/design-hook.mjs",
      ".claude/settings.json",
      ".opencode/agents/design-specifier.md",
      ".opencode/commands/design-extract-devtools.md",
      ".opencode/commands/design-lint.md",
      ".opencode/skills/design-extract/SKILL.md",
      ".opencode/skills/design-extract-devtools/SKILL.md",
      ".opencode/plugins/design-harness.js",
      ".opencode/opencode.json",
      "design/.tools/devtools-collect.js",
    ]) {
      assert.ok(fs.existsSync(path.join(target, file)), file);
    }

    const settings = JSON.parse(fs.readFileSync(path.join(target, ".claude", "settings.json"), "utf8"));
    assert.match(JSON.stringify(settings), /design-hook\.mjs/);
    const config = JSON.parse(fs.readFileSync(path.join(target, ".opencode", "opencode.json"), "utf8"));
    assert.ok(config.permissions.some((rule) => rule.resource === ".design-harness/state/**"));
    assert.equal(config.mcp.servers["chrome-devtools"].type, "local");
    const mcp = JSON.parse(fs.readFileSync(path.join(target, ".mcp.json"), "utf8"));
    assert.equal(mcp.mcpServers["chrome-devtools"].command, "npx");
    assert.ok(mcp.mcpServers["chrome-devtools"].args.includes("--no-usage-statistics"));
    assert.ok(mcp.mcpServers["chrome-devtools"].args.includes("--categoryNetwork=false"));
    assert.ok(mcp.mcpServers["chrome-devtools"].args.includes("--workspace=${CLAUDE_PROJECT_DIR:-.}"));
    assert.equal(config.mcp.servers["chrome-devtools"].cwd, ".");
    assert.ok(config.mcp.servers["chrome-devtools"].command.includes("--workspace=."));

    const checks = runDoctor({ root: target, policy: loadPolicy(target), target });
    assert.equal(doctorExitCode(checks), 0, checks.filter((check) => check.status === "FAIL").map((check) => check.detail).join("\n"));
  } finally {
    fs.rmSync(target, { recursive: true, force: true });
  }
});

test("single-engine installs pass doctor", () => {
  for (const engine of ["claude", "opencode"]) {
    const target = fs.mkdtempSync(path.join(os.tmpdir(), `design-harness-${engine}-`));
    try {
      install({ target, source: SOURCE, engines: [engine] });
      const checks = runDoctor({ root: target, policy: loadPolicy(target), target });
      assert.equal(
        doctorExitCode(checks),
        0,
        checks.filter((check) => check.status === "FAIL").map((check) => check.detail).join("\n"),
      );
    } finally {
      fs.rmSync(target, { recursive: true, force: true });
    }
  }
});

test("uninstall removes managed files but keeps the design artifacts", () => {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), "design-harness-"));
  try {
    install({ target, source: SOURCE, engines: ["claude"] });
    fs.writeFileSync(path.join(target, "DESIGN.md"), "# Kept\n", "utf8");
    fs.mkdirSync(path.join(target, "design"), { recursive: true });
    fs.writeFileSync(path.join(target, "design", "tokens.json"), "{}\n", "utf8");

    uninstall({ target });

    assert.ok(fs.existsSync(path.join(target, "DESIGN.md")));
    assert.ok(fs.existsSync(path.join(target, "design", "tokens.json")));
    assert.equal(fs.existsSync(path.join(target, ".design-harness")), false);
    assert.equal(fs.existsSync(path.join(target, ".claude", "agents", "design-specifier.md")), false);
    const mcp = JSON.parse(fs.readFileSync(path.join(target, ".mcp.json"), "utf8"));
    assert.equal(mcp.mcpServers["chrome-devtools"], undefined);
  } finally {
    fs.rmSync(target, { recursive: true, force: true });
  }
});

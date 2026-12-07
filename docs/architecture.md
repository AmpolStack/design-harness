# Arquitectura

## Una fuente, dos materializaciones

`design-harness` define el agente una sola vez:

```text
harness/
├─ policy.json
├─ agents/design-specifier.md      cuerpo Markdown, sin frontmatter
├─ skills/<id>/SKILL.md            estándar SKILL.md
├─ commands/<id>.md                frontmatter canónico
└─ scripts/devtools-collect.js     collector para evaluate_script
```

`harness/runtime/render.mjs` traduce esa definición a cada motor:

```text
Claude Code                         OpenCode
─────────────────────────────       ─────────────────────────────
tools: ..., mcp__chrome-devtools__* permissions:
disallowedTools: Agent, Task          - action: edit
mcpServers: [chrome-devtools]         - action: shell
model / effort / maxWords             - action: chrome-devtools_*
skills: [...]                         - action: subagent
```

Las skills son idénticas en ambos motores porque ambos leen `SKILL.md`. Los
comandos comparten cuerpo y solo cambian el frontmatter de binding. El MCP se
declara una vez en `policy.json` y se materializa como `.mcp.json` (Claude) y
`mcp.servers` (OpenCode).

## Flujo de materialización

```text
harness/policy.json
        │
        ▼
scripts/render-self.mjs ──► .claude/{agents,skills,commands}
        │                ├─► .opencode/{agents,skills,commands}
        │                ├─► .mcp.json
        │                └─► .opencode/opencode.json
        │
        └─ design-harness init ──► target/
                                   ├─ .design-harness/{policy,runtime,state}
                                   ├─ .mcp.json
                                   ├─ .claude/{agents,skills,commands,hooks,settings.json}
                                   ├─ .opencode/{agents,skills,commands,plugins,opencode.json}
                                   └─ design/.tools/devtools-collect.js
```

Los roots self-hosted se versionan para que el repositorio sea una fuente
importable sin build. Hooks, settings y plugin se instalan solo con `init`,
porque dependen de rutas del proyecto destino.

## Capas de aplicación

| Capa | Claude Code | OpenCode |
|---|---|---|
| Declarativa | frontmatter `tools` / `disallowedTools` / `mcpServers` | frontmatter `permissions` |
| Dinámica | `design-hook.mjs` | `design-harness.js` |
| MCP | `.mcp.json` + hook `pre-mcp` | `mcp.servers` + `execute.before` |
| Código compartido | `guard.mjs` | `guard.mjs` |

Ambos adaptadores llaman a `evaluateToolCall`, `evaluateMcp` y
`evaluateDelegation`. Un denial incluye `code`, `reason` y `advice`; nunca
depende de que el modelo obedezca.

## Publicación

El flujo separa borrador y publicado:

```text
https://...                (design-extract-devtools)
        │ Chrome DevTools MCP
        ▼
design/evidence/*.json     computed styles + variables + fonts
design/evidence/*.png      screenshots
        │
        ▼
design/DESIGN.draft.md     (design-extract / normalization)
        │
        ▼
designmd lint ...          (design-lint)
        │ errors == 0
        ▼
DESIGN.md                  (publicado)
        │
        ▼
design/tokens.json         (design-generate)
design/tailwind.theme.json
design/variables.css
```

`design-lint` escribe `.design-harness/state/lint.json` con el comando, el exit
code y los conteos. Antes de un `Write` o `Edit` sobre `DESIGN.md`, el guard lee
ese archivo. Si `errors > 0`, devuelve `LINT_BLOCKED`. No hay un Gatekeeper de
fases: esta es la única condición de publicación.

## MCP de Chrome DevTools

`policy.json` declara el servidor una sola vez:

```json
"mcp": {
  "chrome-devtools": {
    "type": "stdio",
    "command": "npx",
    "args": ["-y", "chrome-devtools-mcp@latest", "--isolated", "--no-usage-statistics", "--categoryPerformance=false", "--categoryNetwork=false", "--categoryMemory=false", "--categoryPwa=false"],
    "workspace": {
      "claude": "${CLAUDE_PROJECT_DIR:-.}",
      "opencode": "."
    }
  }
}
```

`get_css_styles` devuelve la cascada ganadora y los valores computados.
`evaluate_script` ejecuta `devtools-collect.js` para censar tokens y muestras.
`emulate` y `resize_page` cubren light/dark y breakpoints; `hover`, `click` y
`focus()` cubren estados. El guard `mcp-allowlist` limita las herramientas y
obliga a que `filePath` quede bajo `design/**`, `sourcePath` bajo
`design/.tools/` y las URLs sean http(s).

## Diferencias entre motores

| Preocupación | Claude Code | OpenCode |
|---|---|---|
| Herramienta de delegación | `Agent` / `Task` | `task` / `subagent` |
| Nombres de escritura | `Write`, `Edit`, `MultiEdit` | `write`, `edit`, `patch` |
| Restricción de rutas | hook | frontmatter + plugin |
| MCP | `.mcp.json` + `mcpServers` | `mcp.servers` + `chrome-devtools_*` |
| Config | `.claude/settings.json` | `.opencode/opencode.json` |
| Descubrimiento | `.claude/agents` | `.opencode/agents` |
| Selector | agentes con frontmatter | oculta `mode: subagent`; se usa `all` |

## Reglas de diseño

1. Los permisos viven en la política y en código determinista, no solo en el
   prompt.
2. Cada guardrail declara un hook.
3. El agente no delega: es una hoja del árbol.
4. Solo escribe `DESIGN.md` y `design/**`.
5. Solo ejecuta la allowlist de shell.
6. `DESIGN.md` no se publica con errores de lint.
7. El MCP solo expone herramientas de extracción; performance, red, memoria,
   extensiones y mocks están fuera.
8. Las skills y los agentes siguen el contrato portable que verifica `doctor`.

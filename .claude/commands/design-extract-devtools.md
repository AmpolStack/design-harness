---
description: "Extract computed styles and component anatomy from a live page through Chrome DevTools MCP."
argument-hint: "<url>"
disable-model-invocation: true
context: fork
agent: design-specifier
background: false
---

Extract high-fidelity styles from: $ARGUMENTS

Load the `design-extract-devtools` skill. Open the page with `new_page`, capture
desktop/mobile and light/dark evidence, inspect representative components with
`get_css_styles`, and run `evaluate_script` with
`design/.tools/devtools-collect.js`. Save evidence under `design/evidence/**`
and write the normalized draft to `design/DESIGN.draft.md`. Do not publish it;
`/design-lint` decides that.

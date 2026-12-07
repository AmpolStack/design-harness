---
name: design-extract-devtools
description: Extract computed styles and component anatomy through Chrome DevTools MCP.
agent: design-specifier
skill: design-extract-devtools
usage: <url>
---

Extract high-fidelity styles from: $ARGUMENTS

Load the `design-extract-devtools` skill. Open the page with `new_page`, capture
desktop/mobile and light/dark evidence, inspect representative components with
`get_css_styles`, and run `evaluate_script` with
`design/.tools/devtools-collect.js`. Save evidence under `design/evidence/**`
and write the normalized draft to `design/DESIGN.draft.md`. Do not publish it;
`/design-lint` decides that.

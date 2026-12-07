---
name: design-extract-devtools
description: Use when a live page must be copied with high fidelity and Chrome DevTools MCP is available. Reads computed styles, cascade, CSS variables, fonts, pseudo-elements and responsive states from real Chrome. Not for Figma-only, existing DESIGN.md updates, token generation, linting or UI implementation.
metadata:
  type: reference
  maxWords: 500
---

# Extract with Chrome DevTools MCP

## Why this path

`get_css_styles` returns the winning cascade, computed longhands, inherited
values and resolved `var()` tokens. `evaluate_script` reads the whole document.
This is more faithful than HTTP or heuristic extraction because Chrome has
already applied stylesheets, media queries, fonts and the cascade.

## Workflow

1. `new_page` with the URL. Use `list_pages` to get `pageId`.
2. `wait_for` a stable heading, then `take_snapshot`.
3. For each breakpoint (`1440x900`, `768x1024`, `390x844`), call `resize_page`
   and `emulate` for light and dark. Snapshot again after each change.
4. For representative elements (body, nav, headings, paragraph, link, button,
   input, card, table, alert), call `get_css_styles` with `computedProperties`:
   `display, position, color, background-color, font-family, font-size,
   font-weight, line-height, letter-spacing, padding, margin, gap, border,
   border-radius, box-shadow, opacity, transition, transform, z-index`.
5. Run `evaluate_script` with
   `sourcePath: "design/.tools/devtools-collect.js"`, `format: "function"` and
   `filePath: "design/evidence/devtools-<viewport>.json"`. If the path is not
   found, read the script and pass it as `function`.
6. Use `hover`, `click` and `evaluate_script` (`el.focus()`) to capture hover,
   active and focus states; inspect them with `get_css_styles`.
7. Take screenshots of the viewport and key components into
   `design/evidence/**` as a visual cross-check.
8. Normalize the evidence into `design/DESIGN.draft.md`. Cite the evidence
   files and list every gap.

## Fidelity rules

- Computed values beat authored CSS, screenshots and guessed values.
- Preserve the resolved value of `var(--token)` and the token name.
- Capture `::before` and `::after` when they carry layout or decoration.
- Do not invent a token that the evidence does not contain.
- Keep raw evidence; do not overwrite a previous capture.

## Output

`design/evidence/devtools-*.json`, screenshots and
`design/DESIGN.draft.md`.

## Before declaring done

- [ ] At least desktop and mobile evidence exist under `design/evidence/`.
- [ ] Every component style comes from `get_css_styles` or `evaluate_script`.
- [ ] Light and dark states were checked or explicitly marked as unavailable.
- [ ] Gaps are listed instead of guessed.

If any item fails, fix it and re-run the whole list.

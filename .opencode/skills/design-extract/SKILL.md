---
name: design-extract
description: Use when a project needs a DESIGN.md extracted or refreshed from a live page, a URL, a Figma export or an existing design document. Prefer design-extract-devtools when Chrome DevTools MCP is available. Not for generating tokens, linting, or implementing UI.
metadata:
  type: behavior
  maxWords: 200
---

# Extract a DESIGN.md draft

## Source priority

1. **Live page + Chrome DevTools MCP**: use `design-extract-devtools`. It reads
   computed styles, the cascade and CSS variables from Chrome.
2. **URL fallback**: run `npx brandmd <url> -o design/DESIGN.draft.md`. If the
   page is blocked, retry with `npx designlang <url>` and normalize the output.
3. **Figma export**: read the exported JSON or Figma MCP dump. Map variables
   and text styles; never guess missing values.
4. **Existing DESIGN.md**: preserve valid tokens and update only the named
   sections.

## Process

1. Identify the source and write the draft to `design/DESIGN.draft.md`.
2. Normalize to the DESIGN.md schema: `version`, `name`, `colors`,
   `typography`, `spacing`, `rounded`, `components`.
3. Keep color and dimension formats valid CSS values.
4. List unread sources under `Gaps`.
5. Never promote the draft to `DESIGN.md`; that is `design-lint`'s decision.

## Output

`design/DESIGN.draft.md` plus a short list of sources and gaps.

## Before declaring done

- [ ] The draft exists at `design/DESIGN.draft.md`.
- [ ] Every token came from the source or is explicitly marked as a gap.
- [ ] `DESIGN.md` was not created or overwritten in this step.

If any item fails, fix it and re-run the whole list.

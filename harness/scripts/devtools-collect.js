/**
 * Chrome DevTools MCP collector.
 *
 * Pass this file to `evaluate_script` with `format: "function"`. It returns a
 * JSON-serializable census of computed styles, CSS variables, fonts, pseudo
 * elements and representative component samples.
 *
 * The MCP server runs it inside the live page, so every value is the browser's
 * computed result, not the authored stylesheet.
 */
() => {
  const PROPS = [
    "display",
    "position",
    "color",
    "background-color",
    "background-image",
    "font-family",
    "font-size",
    "font-weight",
    "line-height",
    "letter-spacing",
    "text-transform",
    "text-decoration-line",
    "border-top-width",
    "border-top-style",
    "border-top-color",
    "border-radius",
    "box-shadow",
    "opacity",
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "margin-top",
    "margin-right",
    "margin-bottom",
    "margin-left",
    "gap",
    "width",
    "height",
    "max-width",
    "min-height",
    "transition-duration",
    "transition-timing-function",
    "transform",
    "z-index",
  ];

  const MAX_ELEMENTS = 2500;
  const MAX_SAMPLES = 120;
  const MAX_VARIABLES = 500;

  const rootStyle = getComputedStyle(document.documentElement);
  const rootVariables = {};
  for (let index = 0; index < rootStyle.length; index += 1) {
    const name = rootStyle[index];
    if (name.startsWith("--")) rootVariables[name] = rootStyle.getPropertyValue(name).trim();
  }

  const cssVariables = [];
  const walkRules = (rules) => {
    for (const rule of Array.from(rules ?? [])) {
      if (cssVariables.length >= MAX_VARIABLES) return;
      if (rule.cssRules) {
        walkRules(rule.cssRules);
        continue;
      }
      if (!rule.style) continue;
      for (let index = 0; index < rule.style.length; index += 1) {
        const name = rule.style[index];
        if (!name.startsWith("--")) continue;
        cssVariables.push({
          selector: rule.selectorText ?? rule.conditionText ?? "",
          name,
          value: rule.style.getPropertyValue(name).trim(),
        });
      }
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      walkRules(sheet.cssRules);
    } catch {
      // Cross-origin stylesheets are not readable; computed styles still are.
    }
  }

  const SELECTOR = [
    "body", "header", "nav", "main", "section", "article", "aside", "footer",
    "h1", "h2", "h3", "h4", "h5", "h6", "p", "a", "button", "input", "select",
    "textarea", "label", "table", "thead", "tbody", "tr", "th", "td", "ul", "ol",
    "li", "img", "svg", "figure", "figcaption", "form", "[role]", "[class]",
  ].join(",");

  const isVisible = (element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return (
      rect.width > 0
      && rect.height > 0
      && style.display !== "none"
      && style.visibility !== "hidden"
      && style.opacity !== "0"
    );
  };

  const selectorOf = (element) => {
    const tag = element.tagName.toLowerCase();
    const id = element.id ? `#${CSS.escape(element.id)}` : "";
    const classes = Array.from(element.classList)
      .slice(0, 2)
      .map((name) => `.${CSS.escape(name)}`)
      .join("");
    return `${tag}${id}${classes}`;
  };

  const maps = Object.fromEntries(PROPS.map((property) => [property, new Map()]));
  const samples = [];
  const pseudo = [];

  for (const element of Array.from(document.querySelectorAll(SELECTOR)).slice(0, MAX_ELEMENTS)) {
    if (!isVisible(element)) continue;
    const style = getComputedStyle(element);
    const sample = {
      tag: element.tagName.toLowerCase(),
      selector: selectorOf(element),
      role: element.getAttribute("role") ?? null,
      text: (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 80),
    };
    for (const property of PROPS) {
      const value = style.getPropertyValue(property);
      if (!value || value === "none" || value === "normal" || value === "auto" || value === "0px") continue;
      const map = maps[property];
      map.set(value, (map.get(value) ?? 0) + 1);
      sample[property] = value;
    }
    samples.push(sample);

    if (samples.length <= 300) {
      for (const which of ["::before", "::after"]) {
        const computed = getComputedStyle(element, which);
        if (!computed || ["none", "normal", "''", '""'].includes(computed.content)) continue;
        pseudo.push({
          selector: sample.selector,
          which,
          content: computed.content,
          color: computed.color,
          backgroundColor: computed.backgroundColor,
          fontFamily: computed.fontFamily,
          fontSize: computed.fontSize,
          width: computed.width,
          height: computed.height,
          borderRadius: computed.borderRadius,
        });
      }
    }
    if (samples.length >= MAX_SAMPLES) break;
  }

  const rank = (property) => Array.from(maps[property].entries())
    .sort((left, right) => right[1] - left[1])
    .slice(0, 40)
    .map(([value, count]) => ({ value, count }));

  const sides = (prefix) => ["top", "right", "bottom", "left"]
    .flatMap((side) => rank(`${prefix}-${side}`));

  return {
    url: location.href,
    title: document.title,
    capturedAt: new Date().toISOString(),
    viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
    prefers: {
      colorScheme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    },
    rootVariables,
    cssVariables,
    fonts: Array.from(document.fonts ?? []).map((font) => ({
      family: font.family,
      weight: font.weight,
      style: font.style,
      status: font.status,
    })),
    tokens: {
      color: rank("color"),
      backgroundColor: rank("background-color"),
      backgroundImage: rank("background-image"),
      borderColor: rank("border-top-color"),
      borderWidth: rank("border-top-width"),
      borderStyle: rank("border-top-style"),
      fontFamily: rank("font-family"),
      fontSize: rank("font-size"),
      fontWeight: rank("font-weight"),
      lineHeight: rank("line-height"),
      letterSpacing: rank("letter-spacing"),
      textTransform: rank("text-transform"),
      textDecoration: rank("text-decoration-line"),
      padding: sides("padding"),
      margin: sides("margin"),
      gap: rank("gap"),
      borderRadius: rank("border-radius"),
      boxShadow: rank("box-shadow"),
      opacity: rank("opacity"),
      transitionDuration: rank("transition-duration"),
      transitionTimingFunction: rank("transition-timing-function"),
      transform: rank("transform"),
      zIndex: rank("z-index"),
      width: rank("width"),
      height: rank("height"),
      maxWidth: rank("max-width"),
      minHeight: rank("min-height"),
    },
    pseudo,
    samples,
  };
}

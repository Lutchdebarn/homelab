type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string>;

/** Small helper to build DOM nodes without innerHTML. */
export function h(tag: string, attrs: Attrs = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") el.className = value;
    else el.setAttribute(key, value);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child);
  }
  return el;
}

export function externalLink(label: string, href: string, cls = ""): HTMLElement {
  return h("a", { href, class: cls, target: "_blank", rel: "noopener noreferrer" }, label);
}

function downloadBlob(fileName: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };

function inlineToMarkdown(html: string): string {
  return html
    .replace(/<\/?p>/gi, "") // TipTap wraps each <li>'s text in its own <p>
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(strong|b)>/gi, "**")
    .replace(/<\/?(em|i)>/gi, "*")
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ENTITIES[name])
    .trim();
}

// shortcut: doesn't escape literal *_`[] in the source text, since the editor has no way
// to type raw Markdown syntax today; revisit if plain-text paste starts preserving it.
export function htmlToMarkdown(html: string): string {
  const blocks: string[] = [];
  const blockRe = /<(h1|h2|h3|ul|ol|p)>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = blockRe.exec(html))) {
    const [, tag, inner] = match;
    if (tag === "ul" || tag === "ol") {
      const items = [...inner.matchAll(/<li>([\s\S]*?)<\/li>/gi)].map((m) => inlineToMarkdown(m[1]));
      blocks.push(items.map((item, i) => (tag === "ul" ? `- ${item}` : `${i + 1}. ${item}`)).join("\n"));
    } else {
      const prefix = tag === "h1" ? "# " : tag === "h2" ? "## " : tag === "h3" ? "### " : "";
      blocks.push(prefix + inlineToMarkdown(inner));
    }
  }
  return blocks.join("\n\n").trim();
}

export function downloadMarkdown(fileName: string, html: string) {
  downloadBlob(`${fileName}.md`, "text/markdown", htmlToMarkdown(html));
}

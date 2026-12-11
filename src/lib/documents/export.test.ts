import { describe, expect, it } from "vitest";
import { htmlToMarkdown } from "./export";

describe("htmlToMarkdown", () => {
  it("converts the editor's fixed tag set (headings, lists, bold/italic, underline)", () => {
    const html =
      "<h1>Title</h1><p>Some <strong>bold</strong> and <em>italic</em> and <u>underlined</u> text.</p>" +
      "<ul><li><p>one</p></li><li><p>two</p></li></ul><ol><li><p>first</p></li><li><p>second</p></li></ol>";
    expect(htmlToMarkdown(html)).toBe(
      "# Title\n\n" +
        "Some **bold** and *italic* and <u>underlined</u> text.\n\n" +
        "- one\n- two\n\n" +
        "1. first\n2. second"
    );
  });
});

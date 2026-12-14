import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { renderReport } from "./render.ts";

describe("renderReport", () => {
  describe("with a package group", () => {
    let html: string;

    beforeEach(() => {
      html = renderReport("acme", [
        {
          ecosystem: "npm",
          name: "lodash",
          urls: [
            "https://github.com/o/a/security/dependabot/1",
            "https://github.com/o/b/security/dependabot/2",
          ],
          severities: { critical: 1, high: 0, medium: 0, low: 1 },
          repos: [
            {
              name: "o/a",
              severities: { critical: 1, high: 0, medium: 0, low: 0 },
            },
            {
              name: "o/b",
              severities: { critical: 0, high: 0, medium: 0, low: 1 },
            },
          ],
        },
      ]);
    });

    it("includes the package name", () => {
      assert.match(html, /lodash/);
    });

    it("includes the count of each severity", () => {
      assert.match(html, /\b1 critical\b/);
      assert.match(html, /\b0 high\b/);
      assert.match(html, /\b0 medium\b/);
      assert.match(html, /\b1 low\b/);
    });

    it("includes the alert count", () => {
      assert.match(html, /\b2 alerts\b/);
    });

    it("includes the urls as a newline separated list to copy", () => {
      assert.ok(
        html.includes(
          "https://github.com/o/a/security/dependabot/1\nhttps://github.com/o/b/security/dependabot/2",
        ),
      );
    });

    it("makes the package expandable", () => {
      assert.match(html, /<details[^>]*>\s*<summary/);
    });

    it("lists each repo with its severity counts when expanded", () => {
      const details = html.slice(html.indexOf("<details"));
      assert.match(
        details,
        /o\/a<\/span>.*?1 critical.*?0 high.*?0 medium.*?0 low/s,
      );
      assert.match(
        details,
        /o\/b<\/span>.*?0 critical.*?0 high.*?0 medium.*?1 low/s,
      );
    });

    it("includes a theme toggle", () => {
      assert.match(html, /<button[^>]*data-theme-toggle[^>]*>/);
    });

    it("includes a copy button", () => {
      assert.match(html, /<button[^>]*>Copy URLs<\/button>/);
    });
  });

  describe("with a package name containing html", () => {
    let html: string;

    beforeEach(() => {
      html = renderReport("acme", [
        { ecosystem: "npm", name: "<script>", urls: ["https://x/1"],
          severities: { critical: 0, high: 0, medium: 0, low: 1 },
          repos: [],
        },
      ]);
    });

    it("escapes it", () => {
      assert.ok(html.includes("&lt;script&gt;"));
      assert.ok(!html.includes("<script>"));
    });
  });
});

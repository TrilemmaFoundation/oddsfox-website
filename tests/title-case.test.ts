import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { scanTitleCase, toChicagoTitleCase } from "../scripts/check-title-case.mjs";

describe("Chicago title case", () => {
  it("capitalizes major words and lowercases minor words", () => {
    expect(toChicagoTitleCase("How to read the figures")).toBe("How to Read the Figures");
    expect(toChicagoTitleCase("Download and verify the data")).toBe("Download and Verify the Data");
    expect(toChicagoTitleCase("Who loses money on prediction markets")).toBe(
      "Who Loses Money on Prediction Markets",
    );
    expect(toChicagoTitleCase("Returns by trade size")).toBe("Returns by Trade Size");
  });

  it("capitalizes auxiliary verbs and four-plus-letter prepositions", () => {
    expect(toChicagoTitleCase("How fees are estimated")).toBe("How Fees Are Estimated");
    expect(toChicagoTitleCase("How trade size is used")).toBe("How Trade Size Is Used");
    expect(toChicagoTitleCase("What we know about people")).toBe("What We Know About People");
    expect(toChicagoTitleCase("Limits of the data")).toBe("Limits of the Data");
    expect(toChicagoTitleCase("Fees turned a profit into a loss")).toBe(
      "Fees Turned a Profit into a Loss",
    );
  });

  it("always capitalizes the first and last word", () => {
    expect(toChicagoTitleCase("the price per")).toBe("The Price Per");
    expect(toChicagoTitleCase("Page not found")).toBe("Page Not Found");
    expect(toChicagoTitleCase("methods")).toBe("Methods");
  });

  it("capitalizes the first word after a colon", () => {
    expect(toChicagoTitleCase("methods: the data by venue")).toBe("Methods: The Data by Venue");
    expect(toChicagoTitleCase("Methods: 2026 FIFA World Cup")).toBe("Methods: 2026 FIFA World Cup");
    expect(toChicagoTitleCase('"Limits:" of the Data')).toBe('"Limits:" Of the Data');
  });

  it("preserves proper nouns, acronyms, digits, and amounts", () => {
    expect(toChicagoTitleCase("Why OddsFox exists")).toBe("Why OddsFox Exists");
    expect(toChicagoTitleCase("2026 FIFA World Cup report")).toBe("2026 FIFA World Cup Report");
    expect(toChicagoTitleCase("What the result per $100 means")).toBe(
      "What the Result per $100 Means",
    );
    expect(toChicagoTitleCase("OddsFox by Trilemma Foundation")).toBe(
      "OddsFox by Trilemma Foundation",
    );
  });

  it("lowercases wrongly capitalized minor words", () => {
    expect(toChicagoTitleCase("Returns By Trade Size")).toBe("Returns by Trade Size");
    expect(toChicagoTitleCase("Code Of Conduct")).toBe("Code of Conduct");
  });

  it("handles hyphenated compounds part by part", () => {
    expect(toChicagoTitleCase("a state-of-the-art method")).toBe("A State-of-the-Art Method");
  });

  it("leaves compliant titles unchanged", () => {
    for (const title of ["Statistical Evidence", "Correlations", "Wallet Counts", "Set Up"]) {
      expect(toChicagoTitleCase(title)).toBe(title);
    }
  });
});

describe("title case scan", () => {
  it("finds no violations in the repository", () => {
    expect(scanTitleCase(process.cwd())).toEqual([]);
  });

  function scanFixture(files: Record<string, string>): string[] {
    const root = mkdtempSync(join(tmpdir(), "oddsfox-titlecase-"));
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), content);
    }
    return scanTitleCase(root).map((finding) => finding.text);
  }

  it("checks literal heading text around expressions and skips pure-expression headings", () => {
    expect(
      scanFixture({
        "src/components/a.tsx": `export const A = () => <h1>how to read the figures {suffix}</h1>;`,
      }),
    ).toEqual(["how to read the figures"]);
    expect(
      scanFixture({
        "src/components/a.tsx": `export const A = () => <h1>{figure} lost</h1>;`,
      }),
    ).toEqual(["lost"]);
    expect(
      scanFixture({
        "src/components/a.tsx": `export const A = () => <h3>{VENUES[venue].name}</h3>;`,
      }),
    ).toEqual([]);
  });

  it("handles > inside heading attributes", () => {
    expect(
      scanFixture({
        "src/components/a.tsx": `export const A = () => <h2 onClick={() => track()}>how to read the figures</h2>;`,
      }),
    ).toEqual(["how to read the figures"]);
  });

  it("scans title literals in backtick, single-quote, quoted-key, and .ts forms", () => {
    for (const source of [
      "export const m = { title: `how to read the figures` };",
      "export const m = { 'title': 'how to read the figures' };",
      `export const m = { "title": "how to read the figures" };`,
      "export const A = () => <Page title='how to read the figures' />;",
      "export const A = () => <Page title={`how to read the figures`} />;",
    ]) {
      const ext = source.includes("<Page") ? "tsx" : "ts";
      expect(scanFixture({ [`src/app/a.${ext}`]: source })).toEqual(["how to read the figures"]);
    }
  });

  it("does not flag comparison operands, comments, or data-title attributes", () => {
    expect(
      scanFixture({
        "src/app/a.tsx": `export const A = () => <Finding title={kind === ("split end") ? "done deal" : "other one"} />;`,
      }).sort(),
    ).toEqual(["done deal", "other one"]);
    expect(
      scanFixture({
        "src/components/a.tsx": `// <h1>how to read the figures</h1>\nexport const A = () => <div data-title="how to read the figures" />;`,
      }),
    ).toEqual([]);
  });

  it("ignores fenced code in Markdown and strips closing hashes", () => {
    expect(scanFixture({ "README.md": "# Top\n\n```\n# how to read the figures\n```\n\n## Traveling Of #\n" })).toEqual([]);
    expect(scanFixture({ "README.md": "## how to read the figures ##\n" })).toEqual(["how to read the figures"]);
  });

  it("does not desync on regex literals or JSX apostrophes", () => {
    expect(
      scanFixture({
        "src/app/a.ts": `const re = /\\/\\//; export const m = { title: "how to read the figures" };`,
      }),
    ).toEqual(["how to read the figures"]);
    expect(
      scanFixture({
        "src/components/a.tsx": `const re = /"/;\n// <h1>how to read the figures</h1>\nexport const s = "later string";`,
      }),
    ).toEqual([]);
    expect(
      scanFixture({
        "src/components/a.tsx": `export const A = () => <p>trader's guide</p>;\n// <h1>how to read the figures</h1>\nexport const B = () => <p>investor's hub</p>;`,
      }),
    ).toEqual([]);
    expect(
      scanFixture({
        "src/app/a.tsx": String.raw`export const A = () => <Page title={/\/}/.test(x) ? "how to read the figures" : "done deal now"} />;`,
      }).sort(),
    ).toEqual(["done deal now", "how to read the figures"]);
  });

  it("skips nested template literals and decodes entities and mid-word span splits", () => {
    expect(
      scanFixture({
        "src/app/a.tsx": "export const A = () => <Page title={cond ? `how ${`nested`} read the figures` : 'plain title here'} />;",
      }),
    ).toEqual(["plain title here"]);
    expect(scanFixture({ "src/components/a.tsx": `export const A = () => <h2>Fish &amp; Chips Forever</h2>;` })).toEqual([]);
    expect(
      scanFixture({
        "src/app/a.tsx": `export const A = () => <Page title={<>How to Read the <span>Fig</span>ures</>} />;`,
      }),
    ).toEqual([]);
  });

  it("ignores Markdown link targets and info-string fence lines", () => {
    expect(scanFixture({ "README.md": "# [How to Read the Figures](https://example.com/how-to-read)\n" })).toEqual([]);
    expect(scanFixture({ "README.md": "```md\n```js\n# how to read the figures\n```\n" })).toEqual([]);
  });

  it("extracts Limitations labels after a parameter rename and fails loudly on a shape change", () => {
    const renamed = [
      "const groups = Object.groupBy(rows, (row) => {",
      '  if (row) return "limits of the data";',
      '  return "who traded";',
      "});",
    ].join("\n");
    expect(scanFixture({ "src/components/world-cup-methods.tsx": renamed }).sort()).toEqual([
      "limits of the data",
      "who traded",
    ]);
    expect(() => scanFixture({ "src/components/world-cup-methods.tsx": "export const x = 1;" })).toThrow(
      /Limitations groupBy shape changed/,
    );
  });
});

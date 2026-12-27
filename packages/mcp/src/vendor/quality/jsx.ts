// GENERATED — copy of packages/quality/src/jsx.ts. Edit the original, then run: node scripts/sync-quality-vendor.mjs
// A small, dependency-free TSX scanner — enough structure for design-quality checks, nothing more.
//
// Why not regex: JSX text ("We'll send a code") contains quotes that derail any string-aware regex.
// Why not the TypeScript compiler: it is ~9MB, and this engine must also run inside the Cloudflare
// Worker that serves the remote MCP (`review_code`). So: a context-aware scanner that walks
// JS ↔ JSX-tag ↔ JSX-children modes, skipping strings, templates, comments and regex literals.

export type AttrValue =
  | { kind: "string"; value: string }
  | { kind: "expr"; text: string }
  | { kind: "bool" }
  | { kind: "spread"; text: string };

export type Attr = { name: string; value: AttrValue; line: number };

export type JsxElement = {
  id: number;
  name: string; // "" for fragments
  attrs: Attr[];
  parent: number | null;
  /** True when this element sits inside a `{…}` expression of its parent (conditional/mapped). */
  viaExpr: boolean;
  /** Direct JSX text children, whitespace-collapsed. */
  text: string[];
  /** String literals that are the whole of a direct `{"…"}` / `{`…`}` child expression. */
  childStrings: string[];
  selfClosing: boolean;
  line: number;
  start: number;
  end: number;
};

export type Comment = { text: string; line: number; end: number };

export type ParsedFile = { elements: JsxElement[]; comments: Comment[]; imports: Map<string, { imported: string; source: string }>; error?: string };

const ID_START = /[A-Za-z_$]/;
const ID_CHAR = /[A-Za-z0-9_$]/;

export function parseTsx(src: string): ParsedFile {
  const elements: JsxElement[] = [];
  const comments: Comment[] = [];
  let i = 0;

  // Line lookup — computed lazily from a prefix table.
  const lineStarts = [0];
  for (let k = 0; k < src.length; k++) if (src[k] === "\n") lineStarts.push(k + 1);
  const lineAt = (pos: number) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= pos) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };

  const fail = (msg: string): never => {
    throw new Error(`${msg} at line ${lineAt(i)}`);
  };

  function skipString(quote: string) {
    i++; // opening quote
    while (i < src.length && src[i] !== quote) {
      if (src[i] === "\\") i++;
      else if (src[i] === "\n" && quote !== "`") break; // unterminated — bail gracefully
      i++;
    }
    i++;
  }

  function skipTemplate() {
    i++; // `
    while (i < src.length && src[i] !== "`") {
      if (src[i] === "\\") i += 2;
      else if (src[i] === "$" && src[i + 1] === "{") {
        i += 2;
        parseJs(true, null, false);
        i++; // }
      } else i++;
    }
    i++;
  }

  const commentStartByEnd = new Map<number, number>(); // so look-behind can step over comments

  function skipComment(): boolean {
    if (src[i] === "/" && src[i + 1] === "/") {
      const s = i;
      while (i < src.length && src[i] !== "\n") i++;
      comments.push({ text: src.slice(s, i), line: lineAt(s), end: i });
      commentStartByEnd.set(i, s);
      return true;
    }
    if (src[i] === "/" && src[i + 1] === "*") {
      const s = i;
      const e = src.indexOf("*/", i + 2);
      i = e === -1 ? src.length : e + 2;
      comments.push({ text: src.slice(s, i), line: lineAt(s), end: i });
      commentStartByEnd.set(i, s);
      return true;
    }
    return false;
  }

  function prevSignificant(pos: number): { ch: string; word: string } {
    let k = pos - 1;
    for (;;) {
      while (k >= 0 && /\s/.test(src[k])) k--;
      const start = commentStartByEnd.get(k + 1);
      if (start === undefined) break;
      k = start - 1; // a comment is whitespace to the grammar: `return ( // note \n <div>` is still JSX
    }
    const ch = k >= 0 ? src[k] : "";
    let w = "";
    if (ID_CHAR.test(ch)) {
      let s = k;
      while (s >= 0 && ID_CHAR.test(src[s])) s--;
      w = src.slice(s + 1, k + 1);
    }
    return { ch, word: w };
  }

  const JSX_AFTER_WORD = new Set(["return", "yield", "await", "default", "case", "in", "of", "typeof", "void", "else", "do"]);

  function looksLikeJsx(pos: number): boolean {
    const next = src[pos + 1];
    if (!(next === ">" || (next && ID_START.test(next)))) return false;
    const { ch, word } = prevSignificant(pos);
    if (ch === "") return true;
    if (word) return JSX_AFTER_WORD.has(word);
    if (ch === ")" || ch === "]") return false;
    return "({[,=>?:&|;!}+-*%".includes(ch);
  }

  function looksLikeRegex(pos: number): boolean {
    const { ch, word } = prevSignificant(pos);
    if (word) return JSX_AFTER_WORD.has(word);
    return ch === "" || "(,=:[!&|?{};+-*%<>~^".includes(ch);
  }

  function skipRegex() {
    i++;
    let inClass = false;
    while (i < src.length && src[i] !== "\n") {
      const c = src[i];
      if (c === "\\") i++;
      else if (c === "[") inClass = true;
      else if (c === "]") inClass = false;
      else if (c === "/" && !inClass) break;
      i++;
    }
    i++;
    while (i < src.length && /[a-z]/i.test(src[i])) i++;
  }

  /** Walks JS until an unmatched `}` (when stopAtBrace) or EOF. Nested JSX gets `parent`. */
  function parseJs(stopAtBrace: boolean, parent: number | null, viaExpr: boolean) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (skipComment()) continue;
      if (c === '"' || c === "'") skipString(c);
      else if (c === "`") skipTemplate();
      else if (c === "/" && looksLikeRegex(i)) skipRegex();
      else if (c === "{" || c === "(" || c === "[") {
        depth++;
        i++;
      } else if (c === "}" || c === ")" || c === "]") {
        if (depth === 0 && stopAtBrace && c === "}") return;
        depth = Math.max(0, depth - 1);
        i++;
      } else if (c === "<" && looksLikeJsx(i) && !/^<[A-Za-z_$][\w$]*\s*(,|extends\b)/.test(src.slice(i, i + 64))) parseElement(parent, viaExpr);
      // ↑ `<T,>(…) =>` and `<T extends X>(…)` are TSX generic arrows, not elements.
      else i++;
    }
  }

  function readName(): string {
    const s = i;
    while (i < src.length && /[A-Za-z0-9_$.:-]/.test(src[i])) i++;
    return src.slice(s, i);
  }

  function skipWs() {
    while (i < src.length) {
      if (/\s/.test(src[i])) i++;
      else if (!skipComment()) break;
    }
  }

  function readExprText(owner: number | null): string {
    // at "{"
    const s = ++i;
    parseJs(true, owner, true);
    const text = src.slice(s, i);
    i++; // }
    return text;
  }

  function parseElement(parent: number | null, viaExpr: boolean): number {
    const start = i;
    const line = lineAt(i);
    i++; // <
    const name = src[i] === ">" ? "" : readName();
    const el: JsxElement = { id: elements.length, name, attrs: [], parent, viaExpr, text: [], childStrings: [], selfClosing: false, line, start, end: start };
    elements.push(el);

    // Attributes
    for (;;) {
      skipWs();
      if (i >= src.length) fail(`unterminated <${name}>`);
      if (src[i] === "/" && src[i + 1] === ">") {
        i += 2;
        el.selfClosing = true;
        el.end = i;
        return el.id;
      }
      if (src[i] === ">") {
        i++;
        break;
      }
      if (src[i] === "{") {
        const aline = lineAt(i);
        const text = readExprText(el.id).trim();
        el.attrs.push({ name: "...", value: { kind: "spread", text: text.replace(/^\.\.\./, "") }, line: aline });
        continue;
      }
      const aline = lineAt(i);
      const an = readName();
      if (!an) fail(`unexpected "${src[i]}" in <${name}>`);
      skipWs();
      if (src[i] === "=") {
        i++;
        skipWs();
        if (src[i] === '"' || src[i] === "'") {
          const q = src[i];
          const s = i + 1;
          i = src.indexOf(q, s);
          if (i === -1) fail("unterminated attribute string");
          el.attrs.push({ name: an, value: { kind: "string", value: src.slice(s, i) }, line: aline });
          i++;
        } else if (src[i] === "{") {
          el.attrs.push({ name: an, value: { kind: "expr", text: readExprText(el.id).trim() }, line: aline });
        } else fail(`unsupported value for ${an}`);
      } else el.attrs.push({ name: an, value: { kind: "bool" }, line: aline });
    }

    // Children
    let textStart = i;
    const flushText = () => {
      const t = src.slice(textStart, i).replace(/\s+/g, " ").trim();
      if (t) el.text.push(t);
    };
    while (i < src.length) {
      const c = src[i];
      if (c === "<") {
        flushText();
        if (src[i + 1] === "/") {
          const close = src.indexOf(">", i);
          i = close + 1;
          el.end = i;
          return el.id;
        }
        parseElement(el.id, false);
        textStart = i;
      } else if (c === "{") {
        flushText();
        const expr = readExprText(el.id);
        const lit = expr.trim().match(/^(["'`])([\s\S]*)\1$/);
        if (lit && !lit[2].includes("${")) el.childStrings.push(lit[2]);
        else if (lit) el.childStrings.push(lit[2].replace(/\$\{[^}]*\}/g, "{x}"));
        textStart = i;
      } else i++;
    }
    fail(`unclosed <${name}>`);
    return el.id;
  }

  let error: string | undefined;
  try {
    parseJs(false, null, false);
  } catch (e) {
    error = (e as Error).message;
  }

  // Imports: import { A, B as C } from "x";
  const imports = new Map<string, { imported: string; source: string }>();
  for (const m of src.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    if (/^\s*import\s+type/.test(m[0])) continue;
    for (const part of m[1].split(",")) {
      const p = part.trim().replace(/^type\s+/, "");
      if (!p) continue;
      const [imported, local] = p.split(/\s+as\s+/).map((s) => s.trim());
      imports.set(local ?? imported, { imported, source: m[2] });
    }
  }

  return { elements, comments, imports, error };
}

/** String literal values an expression can evaluate to, when it is only literals/ternaries/conditions. */
export function literalOptions(expr: string): string[] | null {
  const t = expr.trim();
  if (!/^["'`]|\?/.test(t)) return null;
  // Only accept "simple" expressions: identifiers, comparisons, ternaries and literals. Calls or
  // template interpolations mean we can't know the value statically.
  if (/\(|\$\{/.test(t.replace(/"[^"]*"|'[^']*'/g, ""))) return null;
  const branches = t.includes("?") ? t.split(/[?:]/).slice(1) : [t];
  const lits = branches.map((b) => b.trim().match(/^(["'`])(.*)\1$/)?.[2]);
  return lits.every((l) => l !== undefined) ? (lits as string[]) : null;
}

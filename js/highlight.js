// Tiny syntax highlighter (no dependencies). Output is HTML-escaped, so it is safe to inject.
// Token classes: k keyword, s string, t tag, a attribute/key, c comment, n number.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const STR = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/y;
const TPL = /`(?:[^`\\]|\\.)*`/y;

const RULES = {
  tsx: [
    ["c", /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
    ["s", STR],
    ["s", TPL],
    ["t", /<\/?[A-Z][\w.]*|<\/?[a-z][\w-]*/y],
    ["k", /\b(?:import|from|export|function|return|const|let|type|interface|extends|default|as)\b/y],
    ["n", /\b\d+(?:\.\d+)?\b/y],
    ["a", /[A-Za-z_][\w-]*(?==)/y],
  ],
  html: [
    ["c", /<!--[\s\S]*?-->/y],
    ["s", STR],
    ["t", /<\/?[a-zA-Z][\w-]*/y],
    ["a", /[a-zA-Z_:@][\w:.-]*(?==)/y],
  ],
  css: [
    ["c", /\/\*[\s\S]*?\*\//y],
    ["s", STR],
    ["k", /@[\w-]+/y],
    ["n", /#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:rem|em|px|%|vh|vw|s|ms|fr|deg)?\b/y],
    ["t", /\.[A-Za-z_][\w-]*|:{1,2}[a-z][\w-]*/y],
    ["a", /--[\w-]+|[a-z-]+(?=\s*:)|[a-z-]+(?==)/y],
  ],
  json: [
    ["a", /"(?:[^"\\\n]|\\.)*"(?=\s*:)/y],
    ["s", STR],
    ["k", /\b(?:true|false|null)\b/y],
    ["n", /-?\b\d+(?:\.\d+)?\b/y],
  ],
};

export function highlight(code, lang) {
  const rules = RULES[lang];
  if (!rules) return esc(code);
  let out = "";
  let i = 0;
  while (i < code.length) {
    let hit = null;
    for (const [cls, re] of rules) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m[0].length) {
        hit = [cls, m[0]];
        break;
      }
    }
    if (hit) {
      out += `<span class="hl-${hit[0]}">${esc(hit[1])}</span>`;
      i += hit[1].length;
    } else {
      out += esc(code[i]);
      i += 1;
    }
  }
  return out;
}

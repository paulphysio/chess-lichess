/** Read a single header value out of a PGN string. */
export function pgnHeader(pgn: string, key: string): string | undefined {
  const m = pgn.match(new RegExp(`\\[${key} "([^"]*)"\\]`));
  return m?.[1];
}

/**
 * Pull the SAN move list out of a PGN without a full parser.
 * Strips headers, {comments}, (variations), $NAGs, move numbers and the result token.
 */
export function pgnMoves(pgn: string): string[] {
  let body = pgn.replace(/^\s*\[[^\]]*\]\s*$/gm, "");
  body = body.replace(/\{[^}]*\}/g, " ");
  // strip nested variations
  let prev: string;
  do {
    prev = body;
    body = body.replace(/\([^()]*\)/g, " ");
  } while (body !== prev);
  body = body.replace(/\$\d+/g, " ");
  body = body.replace(/\d+\.(\.\.)?/g, " ");
  body = body.replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, " ");
  return body
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => s && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(s));
}

/** Turn a chess.com ECO URL slug into a readable opening name. */
export function openingFromEcoUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const slug = url.split("/openings/")[1];
  if (!slug) return undefined;
  let name = decodeURIComponent(slug)
    .replace(/-/g, " ")
    // trailing move sequences like "...3.Nc3" or "4...Nf6"
    .replace(/\s*\.{3}.*$/, "")
    .replace(/\s+\d+\.?\s*[A-Za-z].*$/, "")
    .replace(/(\s+\d+)+$/, "")
    .trim();
  name = name.replace(/\s+/g, " ");
  return name || undefined;
}

/** The opening "family": the part before the first colon / variation marker. */
export function openingFamily(name: string): string {
  if (name.includes(":")) return name.split(":")[0].trim();
  const base = name.split(":")[0].split(",")[0].trim();
  // chess.com slugs have no colon: cut at common variation words
  const cut = base.match(
    /^(.*?(Defense|Defence|Opening|Gambit|Game|Attack|System|Countergambit))\b/,
  );
  return (cut ? cut[1] : base).trim();
}

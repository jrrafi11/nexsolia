/**
 * Pure search utility functions for fuzzy matching and Elasticsearch-grade ranking.
 * Safe to import in both Client and Server components.
 */

export function cleanQuery(raw: string): string {
  return raw.replace(/[^\w\s\-\u0980-\u09FF]/gi, ' ').trim();
}

export function computeBigrams(str: string): string[] {
  const s = str.toLowerCase();
  const set: string[] = [];
  for (let i = 0; i < s.length - 1; i++) {
    set.push(s.slice(i, i + 2));
  }
  return set;
}

export function diceCoefficient(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bgA = computeBigrams(a);
  const bgB = computeBigrams(b);
  let intersection = 0;
  const bPool = [...bgB];
  for (const bg of bgA) {
    const idx = bPool.indexOf(bg);
    if (idx !== -1) {
      intersection++;
      bPool.splice(idx, 1);
    }
  }
  return (2 * intersection) / (bgA.length + bgB.length);
}

export function maxWordSimilarity(token: string, text: string): number {
  const words = text
    .toLowerCase()
    .split(/[\s\-_\/,\.\(\)\[\]]+/)
    .filter((w) => w.length >= 2);
  let max = 0;
  for (const w of words) {
    if (w === token) return 1;
    if (w.includes(token) && token.length >= 3) {
      max = Math.max(max, token.length / w.length);
    } else {
      const sim = diceCoefficient(token, w);
      if (sim > max) max = sim;
    }
  }
  return max;
}


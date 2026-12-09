import type { SearchField } from "./search.types";

import { normalizeSearchText } from "./searchText";

const SCORE = {
  exact: 100,
  prefix: 75,
  word: 50,
  substring: 25,
} as const;

const WORD_SEPARATOR = /[^\p{L}\p{N}]+/u;

function scoreToken(value: string, token: string): number {
  if (value === token) {
    return SCORE.exact;
  }

  if (value.startsWith(token)) {
    return SCORE.prefix;
  }

  if (value.split(WORD_SEPARATOR).includes(token)) {
    return SCORE.word;
  }

  if (value.includes(token)) {
    return SCORE.substring;
  }

  return 0;
}

export function rankSearchFields(
  fields: readonly SearchField[],
  tokens: readonly string[],
): number | null {
  if (tokens.length === 0) {
    return null;
  }

  const normalizedFields = fields
    .map((field) => ({
      value: normalizeSearchText(field.value),
      weight: field.weight,
    }))
    .filter((field) => field.value.length > 0);

  let total = 0;

  for (const token of tokens) {
    let best = 0;

    for (const field of normalizedFields) {
      const score = scoreToken(field.value, token) * field.weight;

      best = Math.max(best, score);
    }

    if (best === 0) {
      return null;
    }

    total += best;
  }

  return total;
}

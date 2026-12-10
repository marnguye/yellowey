export const EVENT_HINT_ALPHABET = "asdfghjklqwertyuiopzxcvbnm";

export function createEventHintLabels(count: number): string[] {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError("Invalid event hint count");
  }

  if (count === 0) {
    return [];
  }

  const base = EVENT_HINT_ALPHABET.length;
  let length = 1;

  while (base ** length < count) {
    length += 1;
  }

  return Array.from({ length: count }, (_, index) => {
    let value = index;
    let label = "";

    for (let position = 0; position < length; position += 1) {
      label = EVENT_HINT_ALPHABET[value % base] + label;
      value = Math.floor(value / base);
    }

    return label;
  });
}

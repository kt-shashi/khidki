import { stemmer } from 'stemmer';

const WORD = /[\p{L}\p{M}\p{N}+#]+/gu;
/** Accents on Latin letters. Signs that belong to a word, as in Hindi, are left alone. */
const ACCENTS = /[\u0300-\u036f]/g;

/** Most titles are plain English, and those can be read several times faster. */
const PLAIN = /^[ -~]*$/;
const PLAIN_WORD = /[a-z0-9+#]+/g;

/** Stands between two texts, so that no phrase can run from one into the next. */
const BREAK = -1;

/** Every word of a text in small letters, without accents or punctuation. */
export function wordsOf(text: string): string[] {
  if (PLAIN.test(text)) return text.toLowerCase().match(PLAIN_WORD) ?? [];
  return text.normalize('NFKD').replace(ACCENTS, '').toLowerCase().match(WORD) ?? [];
}

/**
 * Turns words into numbers, because numbers are far quicker to compare. Words
 * with the same stem share a number: "Analysts" and "analyst" are alike.
 */
export class Lexicon {
  readonly #byWord = new Map<string, number>();
  readonly #byStem = new Map<string, number>();

  /** The numbers of every word, giving new ones to words not met before. */
  learn(...texts: string[][]): number[] {
    const numbers: number[] = [];
    for (const words of texts) {
      if (numbers.length > 0) numbers.push(BREAK);
      for (const word of words) numbers.push(this.#numberOf(word));
    }
    return numbers;
  }

  /** The numbers of a phrase, or null when it holds a word that no text has. */
  find(phrase: string): number[] | null {
    const numbers = wordsOf(phrase).map((word) => this.#byWord.get(word) ?? this.#byStem.get(stemmer(word)));
    return numbers.length > 0 && numbers.every((number) => number !== undefined) ? numbers : null;
  }

  startingWith(prefix: string): Set<number> {
    const matches = new Set<number>();
    for (const [word, id] of this.#byWord) {
      if (word.startsWith(prefix)) matches.add(id);
    }
    return matches;
  }

  #numberOf(word: string): number {
    const known = this.#byWord.get(word);
    if (known !== undefined) return known;
    const stem = stemmer(word);
    const number = this.#byStem.get(stem) ?? this.#byStem.size;
    this.#byStem.set(stem, number);
    this.#byWord.set(word, number);
    return number;
  }
}

/** Whether the words of `phrase` stand side by side somewhere in `text`. */
export function includes(text: readonly number[], phrase: readonly number[]): boolean {
  const [first] = phrase;
  if (first === undefined) return false;
  for (let at = text.indexOf(first); at !== -1; at = text.indexOf(first, at + 1)) {
    if (phrase.every((word, offset) => text[at + offset] === word)) return true;
  }
  return false;
}

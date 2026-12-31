import { findCity, marketName, marketOf, roleName, type JobCard, type Role } from '@khidki/core/browser';
import { Lexicon, includes, wordsOf } from './lexicon.ts';
import { expandQuery } from './synonyms.ts';

/** How much a match counts, by where it is found. */
const WEIGHT = { title: 10, role: 7, company: 6, skill: 3, place: 1 } as const;

/** What people type for a role, whatever the employer calls it. Other roles go by their name. */
const ROLE_WORDS: Partial<Record<Role, string[]>> = {
  backend: ['backend developer', 'backend engineer', 'back end software'],
  frontend: ['frontend developer', 'frontend engineer', 'front end software', 'web developer'],
  fullstack: ['full stack developer', 'full stack engineer', 'fullstack software'],
  mobile: ['mobile app developer', 'mobile engineer'],
  devops: ['devops engineer', 'cloud engineer'],
  qa: ['qa engineer', 'software tester'],
  security: ['cyber security engineer', 'security analyst'],
  it: ['technical support engineer', 'it support'],
  'data-science': ['data scientist', 'data science'],
  ai: ['ai engineer', 'machine learning engineer'],
  service: ['customer support executive', 'customer success'],
  accounts: ['accountant', 'accounts'],
  recruiting: ['recruiter'],
};

/** Words that say nothing about which job someone wants. */
const FILLER = new Set([
  'job',
  'jobs',
  'vacancy',
  'vacancies',
  'opening',
  'openings',
  'in',
  'at',
  'for',
  'the',
  'a',
  'and',
  'or',
  'of',
  'near',
  'me',
  'india',
]);

/** Texts that many jobs share, such as a company's name, so that each is compared only once per search. */
class SharedTexts {
  readonly #lexicon: Lexicon;
  readonly #places = new Map<string, number>();
  readonly texts: number[][] = [];

  constructor(lexicon: Lexicon) {
    this.#lexicon = lexicon;
  }

  /** Where the text for a key is kept, if it is known already. */
  find(key: string): number | undefined {
    return this.#places.get(key);
  }

  add(key: string, wording: string[]): number {
    this.#places.set(key, this.texts.length);
    return this.texts.push(this.#lexicon.learn(...wording.map(wordsOf))) - 1;
  }
}

interface Entry {
  title: number[];
  /** The title's words as they are written, to tell "Accounting" from "Account". */
  written: string[];
  role: number;
  company: number;
  skills: number[];
  places: number[];
}

/** Finds jobs by words, and says how well each one fits. */
export class TextIndex {
  readonly #lexicon = new Lexicon();
  readonly #companies = new SharedTexts(this.#lexicon);
  readonly #skills = new SharedTexts(this.#lexicon);
  readonly #places = new SharedTexts(this.#lexicon);
  readonly #roles = new SharedTexts(this.#lexicon);
  readonly #entries: Entry[];
  /** Which titles have a word, by the word's number. Made when first needed. */
  #titlesWith: number[][] | undefined;

  constructor(jobs: readonly JobCard[]) {
    this.#entries = jobs.map((job) => this.#read(job));
  }

  /** From 0 to 1, how far each title is made of the same words as the title of one job. */
  titlesLike(row: number): Float32Array {
    const alike = new Float32Array(this.#entries.length);
    const words = new Set(this.#entries[row]?.title);
    this.#titlesWith ??= titlesByWord(this.#entries);
    for (const word of words) {
      for (const other of this.#titlesWith[word] ?? []) {
        // A shared word counts over the length of both titles, so a long one gains nothing by being long.
        const length = words.size + (this.#entries[other]?.title.length ?? 0);
        alike[other] = (alike[other] ?? 0) + 2 / length;
      }
    }
    return alike;
  }

  /**
   * A score for every job that has all the words, by its place in the list.
   * Any spelling of a word will do. Null when there is nothing to look for.
   */
  match(query: string, partial = false): Map<number, number> | null {
    const terms = expandQuery(query).filter(([word]) => !FILLER.has(word ?? ''));
    if (terms.length === 0) return null;

    let scores: Map<number, number> | null = null;
    for (const spellings of terms) {
      const found = this.#score(spellings, partial && spellings === terms.at(-1));
      if (scores) {
        for (const [row, score] of found) {
          const before = scores.get(row);
          if (before === undefined) found.delete(row);
          else found.set(row, before + score);
        }
      }
      scores = found;
    }

    const typed = wordsOf(query).filter((word) => !FILLER.has(word));
    for (const [row, score] of scores ?? []) {
      scores?.set(row, score * (1 + likeness(typed, this.#entries[row]?.written ?? [])));
    }
    return scores;
  }

  /** Jobs that have at least one of the spellings. All spellings count alike, however rare each is. */
  #score(spellings: readonly string[], partial: boolean): Map<number, number> {
    const found = new Map<number, number>();
    for (const spelling of spellings) {
      const phrase = this.#lexicon.find(spelling);
      if (!phrase) continue;
      for (const [row, weight] of this.#weigh((text) => includes(text, phrase)))
        found.set(row, Math.max(weight, found.get(row) ?? 0));
    }
    // Keep exact words and synonyms ahead of prefix matching (Java is not JavaScript).
    if (partial && !found.size && spellings.length === 1) {
      const words = wordsOf(spellings[0] ?? '');
      if (words.length === 1) {
        const ids = this.#lexicon.startingWith(words[0] ?? '');
        if (ids.size) return this.#weigh((text) => text.some((id) => ids.has(id)));
      }
    }
    // A word that nearly every job has says little, so it counts for little.
    const rarity = Math.log(1 + this.#entries.length / Math.max(1, found.size));
    for (const [row, weight] of found) found.set(row, weight * rarity);
    return found;
  }

  /** How much a phrase says about each job that has it. */
  #weigh(matches: (text: number[]) => boolean): Map<number, number> {
    const companies = this.#companies.texts.map(matches);
    const roles = this.#roles.texts.map(matches);
    const skills = this.#skills.texts.map(matches);
    const places = this.#places.texts.map(matches);

    const found = new Map<number, number>();
    this.#entries.forEach((entry, row) => {
      const weight =
        (matches(entry.title) ? WEIGHT.title : 0) +
        (roles[entry.role] ? WEIGHT.role : 0) +
        (companies[entry.company] ? WEIGHT.company : 0) +
        (entry.skills.some((skill) => skills[skill]) ? WEIGHT.skill : 0) +
        (entry.places.some((place) => places[place]) ? WEIGHT.place : 0);
      if (weight > 0) found.set(row, weight);
    });
    return found;
  }

  #read(job: JobCard): Entry {
    const written = wordsOf(job.title);
    const { slug, name } = job.company;
    const mode = `${job.workMode} ${job.scope}`;
    const places = job.cities.map(
      (city) => this.#places.find(city) ?? this.#places.add(city, cityWords(city)),
    );
    places.push(this.#places.find(mode) ?? this.#places.add(mode, modeWords(job)));
    return {
      title: this.#lexicon.learn(written),
      written,
      role:
        this.#roles.find(job.role) ?? this.#roles.add(job.role, ROLE_WORDS[job.role] ?? [roleName(job.role)]),
      company: this.#companies.find(slug) ?? this.#companies.add(slug, [name]),
      skills: job.skills.map((skill) => this.#skills.find(skill) ?? this.#skills.add(skill, [skill])),
      places,
    };
  }
}

function titlesByWord(entries: readonly Entry[]): number[][] {
  const titles: number[][] = [];
  entries.forEach(({ title }, row) => {
    for (const word of new Set(title)) (titles[word] ??= []).push(row);
  });
  return titles;
}

/**
 * From 0 to 1, how closely a title follows what was typed: half for the same
 * words, half for the same words side by side. "Data Analyst" beats "Data
 * Migration Analyst" for someone who typed "data analyst".
 */
function likeness(typed: readonly string[], title: readonly string[]): number {
  const words = typed.filter((word) => title.includes(word)).length / Math.max(1, typed.length);
  if (typed.length < 2) return words;
  const pairs = typed.slice(1).filter((word, before) => {
    const at = title.indexOf(word);
    return at > 0 && title[at - 1] === typed[before];
  });
  return (words + pairs.length / (typed.length - 1)) / 2;
}

/** Everything people type for a city: old names, its state and the wider region. */
function cityWords(slug: string): string[] {
  const city = findCity(slug);
  if (!city) return [slug];
  return [...new Set([city.name, ...(city.aliases ?? []), city.state, marketName(marketOf(city))])];
}

function modeWords({ workMode, scope }: JobCard): string[] {
  return [
    ...(workMode === 'remote' ? ['remote', 'work from home', 'wfh'] : []),
    ...(workMode === 'hybrid' ? ['hybrid'] : []),
    ...(scope === 'remote-worldwide' ? ['worldwide'] : []),
  ];
}

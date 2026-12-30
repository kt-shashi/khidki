/**
 * Terms Indian job seekers type, mapped to the words employers write.
 * Each group is interchangeable: searching any one of them finds all.
 */
const GROUPS: readonly (readonly string[])[] = [
  ['sde', 'software development engineer', 'software engineer', 'software developer', 'swe'],
  ['sdet', 'software engineer in test', 'test automation engineer'],
  ['qa', 'quality assurance', 'test engineer', 'tester'],
  ['frontend', 'front end', 'front-end'],
  ['backend', 'back end', 'back-end'],
  ['fullstack', 'full stack', 'full-stack'],
  ['devops', 'site reliability', 'sre', 'platform engineer'],
  ['ml', 'machine learning'],
  ['ai', 'artificial intelligence', 'genai'],
  ['pm', 'product manager'],
  ['apm', 'associate product manager'],
  ['tpm', 'technical program manager'],
  ['bde', 'business development executive', 'business development'],
  ['bda', 'business development associate'],
  ['sdr', 'sales development representative', 'bdr', 'business development representative'],
  ['csm', 'customer success manager'],
  ['ca', 'chartered accountant'],
  ['cs', 'company secretary'],
  ['hr', 'human resources', 'people operations'],
  ['ta', 'talent acquisition', 'recruiter'],
  ['ui', 'user interface'],
  ['ux', 'user experience', 'product designer'],
  ['reactjs', 'react.js', 'react'],
  ['nodejs', 'node.js', 'node'],
  ['js', 'javascript'],
  ['ts', 'typescript'],
  ['golang', 'go'],
  ['k8s', 'kubernetes'],
  ['dotnet', '.net'],
  ['fresher', 'freshers', 'graduate', 'entry level', 'trainee'],
  ['internship', 'intern'],
  ['wfh', 'work from home', 'remote'],
];

const INDEX = new Map<string, readonly string[]>();
for (const group of GROUPS) for (const term of group) INDEX.set(term, group);
const LONGEST_TERM = Math.max(...[...INDEX.keys()].map((term) => term.split(' ').length));

/**
 * Split a search into terms, each with its alternatives.
 * "sde bangalore" gives [["sde", "software engineer", ...], ["bangalore"]].
 */
export function expandQuery(query: string): string[][] {
  const words = query
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}+#.\s-]/gu, ' ')
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));

  const terms: string[][] = [];
  for (let at = 0; at < words.length;) {
    let taken = 1;
    let group: readonly string[] | undefined;
    // Longest phrase first, so "full stack" is one idea and not two.
    for (let size = Math.min(LONGEST_TERM, words.length - at); size >= 1; size--) {
      group = INDEX.get(words.slice(at, at + size).join(' '));
      if (group) {
        taken = size;
        break;
      }
    }
    terms.push(group ? [...group] : [words[at] as string]);
    at += taken;
  }
  return terms;
}

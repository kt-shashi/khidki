/**
 * Jobs that are advertised in India but done on site in another country.
 *
 * The Emigration Act, 1983 regulates recruiting for work abroad, down to the
 * advertisement, and fake overseas jobs are a common fraud. Khidki leaves all
 * of them out.
 */
// prettier-ignore
const DESTINATIONS = [
  'saudi arabia', 'ksa', 'kingdom of saudi arabia', 'riyadh', 'jeddah', 'dammam', 'jubail', 'uae',
  'united arab emirates', 'dubai', 'abu dhabi', 'sharjah', 'qatar', 'doha', 'kuwait', 'oman', 'muscat', 'bahrain',
  'iraq', 'israel', 'singapore', 'malaysia', 'kuala lumpur', 'japan', 'tokyo', 'germany', 'romania', 'croatia',
  'serbia', 'maldives', 'mauritius', 'seychelles', 'nigeria', 'kenya', 'tanzania', 'ghana', 'angola',
  'mozambique', 'zambia', 'uganda',
].join('|');

/**
 * "Machinist (Saudi Arabia)" and "Chef | Dubai Restaurant" name a workplace.
 * "Recruiter - Singapore Market" names the customers of a job done in India.
 */
const IN_TITLE = new RegExp(
  `(?<![\\p{L}])(?:${DESTINATIONS})(?:\\s+(?:restaurant|hotel|site|project|based|location|on-?site))?[\\s)\\].!-]*$`,
  'iu',
);

const IN_TEXT = new RegExp(
  `\\b(?:relocat(?:e|ion|ing)|based|located|stationed|deployed|join (?:our|a) (?:client|team))\\b[^.\\n]{0,40}\\b(?:to|in|at)\\s+(?:the\\s+)?(?:${DESTINATIONS})(?![\\p{L}])`,
  'iu',
);

export function isWorkAbroad(title: string, description: string): boolean {
  return IN_TITLE.test(title) || IN_TEXT.test(description);
}

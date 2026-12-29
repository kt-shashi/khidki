/**
 * Words that place a job outside India. They stop "Hyderabad, Pakistan" from
 * counting as India and "Anywhere in the US" from counting as worldwide.
 */
// prettier-ignore
const COUNTRIES = [
  'argentina', 'armenia', 'australia', 'austria', 'bahrain', 'bangladesh', 'belgium', 'brazil', 'bulgaria',
  'canada', 'chile', 'china', 'colombia', 'costa rica', 'croatia', 'cyprus', 'czech republic', 'czechia',
  'denmark', 'egypt', 'estonia', 'finland', 'france', 'georgia', 'germany', 'ghana', 'greece', 'hong kong',
  'hungary', 'iceland', 'indonesia', 'ireland', 'israel', 'italy', 'japan', 'jordan', 'kenya', 'korea',
  'kuwait', 'latvia', 'lithuania', 'luxembourg', 'malaysia', 'malta', 'mexico', 'morocco', 'nepal',
  'netherlands', 'new zealand', 'nigeria', 'norway', 'oman', 'pakistan', 'peru', 'philippines', 'poland',
  'portugal', 'qatar', 'romania', 'russia', 'saudi arabia', 'serbia', 'singapore', 'slovakia', 'slovenia',
  'south africa', 'spain', 'sri lanka', 'sweden', 'switzerland', 'taiwan', 'thailand', 'tunisia', 'turkey',
  'türkiye', 'ukraine', 'united arab emirates', 'united kingdom', 'united states', 'uruguay', 'vietnam',
];

// prettier-ignore
const REGIONS = [
  'america', 'americas', 'north america', 'south america', 'latin america', 'latam', 'emea', 'europe',
  'european union', 'eu', 'eea', 'mena', 'middle east', 'africa', 'nordics', 'dach', 'benelux', 'oceania',
  'anz', 'gcc',
];

// prettier-ignore
const US_STATES = [
  'alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado', 'connecticut', 'delaware', 'florida',
  'hawaii', 'idaho', 'illinois', 'indiana', 'iowa', 'kansas', 'kentucky', 'louisiana', 'maine', 'maryland',
  'massachusetts', 'michigan', 'minnesota', 'mississippi', 'missouri', 'montana', 'nebraska', 'nevada',
  'new hampshire', 'new jersey', 'new mexico', 'new york', 'north carolina', 'north dakota', 'ohio',
  'oklahoma', 'oregon', 'pennsylvania', 'rhode island', 'south carolina', 'south dakota', 'tennessee',
  'texas', 'utah', 'vermont', 'virginia', 'washington', 'wisconsin', 'wyoming',
];

// prettier-ignore
const CITIES = [
  'san francisco', 'bay area', 'santa clara', 'san jose', 'palo alto', 'mountain view', 'sunnyvale', 'menlo park',
  'los angeles', 'san diego', 'seattle', 'bellevue', 'austin', 'dallas', 'houston', 'denver', 'chicago', 'boston',
  'atlanta', 'miami', 'philadelphia', 'toronto', 'vancouver', 'montreal', 'ottawa', 'london', 'manchester',
  'cambridge', 'edinburgh', 'dublin', 'paris', 'berlin', 'munich', 'hamburg', 'amsterdam', 'brussels', 'zurich',
  'geneva', 'madrid', 'barcelona', 'lisbon', 'milan', 'rome', 'vienna', 'stockholm', 'copenhagen', 'oslo',
  'helsinki', 'warsaw', 'krakow', 'prague', 'budapest', 'bucharest', 'belgrade', 'athens', 'istanbul', 'tel aviv',
  'dubai', 'abu dhabi', 'riyadh', 'doha', 'cairo', 'lagos', 'nairobi', 'cape town', 'johannesburg',
  'kuala lumpur', 'jakarta', 'bangkok', 'manila', 'makati', 'ho chi minh', 'hanoi', 'shanghai', 'beijing',
  'shenzhen', 'taipei', 'tokyo', 'osaka', 'seoul', 'sydney', 'melbourne', 'brisbane', 'auckland', 'sao paulo',
  'são paulo', 'mexico city', 'buenos aires', 'bogota', 'santiago', 'dhaka', 'karachi', 'lahore', 'colombo',
  'kathmandu',
];

/** Match any of the words, as whole words, in any script. */
function anyOf(words: string[]): RegExp {
  const longestFirst = words.toSorted((a, b) => b.length - a.length).join('|');
  return new RegExp(`(?<![\\p{L}])(?:${longestFirst})(?![\\p{L}])`, 'iu');
}

const COUNTRY_OR_CITY = anyOf([...COUNTRIES, ...US_STATES, ...CITIES]);
const REGION = anyOf(REGIONS);
/** Abbreviations are matched in capitals only, so "us" the pronoun is left alone. */
const ABBREVIATION = /\b(?:USA?|UK|UAE|KSA|CET|CEST|GMT|EST|EDT|PST|PDT|CST|MST)\b|\bU\.S\.(?:A\.)?|\bU\.K\./;

/** Names a country or city outside India in full. Abbreviations are too often a market or a time zone. */
export const namesForeignCountry = (text: string) => COUNTRY_OR_CITY.test(text);

export function namesForeignPlace(text: string): boolean {
  return namesForeignCountry(text) || ABBREVIATION.test(text) || REGION.test(text);
}

const WORLDWIDE =
  /\b(?:world[- ]?wide|anywhere|global(?:ly)?|international|all countries|any (?:country|location)|no location restrictions?)\b/i;
const APAC = /\b(?:apac|asia[- ]?pacific|asia|south asia|apj|japac|sapac)\b/i;

/** True for "Worldwide" and "Anywhere", false for "Anywhere in the US". */
export function meansWorldwide(text: string): boolean {
  return WORLDWIDE.test(text) && !namesForeignPlace(text);
}

/** True for "APAC", false for "APAC - Singapore", where the country narrows the region. */
export function meansAsiaPacific(text: string): boolean {
  return APAC.test(text) && !namesForeignCountry(text) && !ABBREVIATION.test(text);
}

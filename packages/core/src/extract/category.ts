import type { Category } from '../vocabulary.ts';

/** First match wins, so narrow crafts come before the broad ones that share their words. */
// prettier-ignore
const RULES: readonly [Category, RegExp][] = [
  ['legal', /\b(?:legal|counsel|lawyer|attorney|paralegal|compliance|company secretary|contracts? manager)\b/i],
  ['design', /\b(?:designer|design lead|ux|ui\/ux|user experience|illustrator|animator|motion graphics|(?:visual|concept|technical|graphic|3d|qc|vfx) artist|retoucher|creative director|art director)\b/i],
  ['data', /\b(?:data(?! cent(?:er|re))|analytics|machine learning|ml|ai|artificial intelligence|deep learning|nlp|llm|business intelligence|bi developer|statistician|applied scientist|research scientist|quant(?:itative)?)\b/i],
  ['sales', /\b(?:sales|account executive|account manager|business development|bdr|sdr|pre-?sales|solutions? consultant|solutions? engineer|tele-?sales|telecaller|partnerships?|key account|inside sales|revenue|go[- ]to[- ]market|gtm|relationship manager|field executive)\b/i],
  ['product', /\b(?:product (?:manager|owner|lead|analyst|operations|specialist|head|director)|head of product|(?:vp|director),? (?:of )?product|program manager|project manager|technical program|scrum master|apm|business analyst|project coordinator|engagement manager)\b/i],
  ['engineering', /\b(?:engineer(?:ing)?|developer|programmer|software|sde|sdet|swe|devops|sre|architect|full[- ]?stack|front[- ]?end|back[- ]?end|android|ios|qa|test(?:er|ing)?|automation|firmware|embedded|security|cyber|infrastructure|platform|cloud|network|database|dba|system administrator|sysadmin|technical lead|tech lead|cto|verification|vlsi|asic|rtl|hardware|mechanical|electrical|civil|technical consultant|functional consultant|servicenow|it (?:specialist|executive|technician|administrator)|technician)\b/i],
  ['marketing', /\b(?:marketing|seo|sem|content|copywriter|writer|editor|brand|growth|social media|community|public relations|communications?|pr manager|performance marketer|video editor|influencer|pr executive|media (?:planner|buyer|analyst))\b/i],
  ['support', /\b(?:customer (?:support|success|service|experience|care)|support|help ?desk|service desk|technical account|implementation|onboarding|call cent(?:er|re)|bpo|csm|client (?:services?|success|partner|director))\b/i],
  ['finance', /\b(?:finance|financial|account(?:s|ant|ing)|audit(?:or)?|tax(?:ation)?|payroll|treasury|controller|fp&a|billing|chartered|credit|risk|underwrit(?:er|ing)|investment|actuar(?:y|ial)|procure to pay|accounts payable)\b/i],
  ['people', /\b(?:hr|human resources?|recruit(?:er|ing|ment)|talent|people (?:operations|partner|ops|success)|hrbp|learning (?:and|&) development|l&d|employee experience|sourcer)\b/i],
  ['operations', /\b(?:operations?|supply chain|logistics|warehouse|procurement|purchase|fulfil?lment|vendor|fleet|administrat(?:or|ive|ion)|office manager|executive assistant|store manager|category manager|inventory|quality|facilities|delivery|hub|driver|rider|founder['’]?s office|chief of staff|strategy|planner|scheduler)\b/i],
];

export function readCategory(title: string, department?: string | null): Category {
  const byTitle = RULES.find(([, pattern]) => pattern.test(title));
  if (byTitle) return byTitle[0];
  const byDepartment = department ? RULES.find(([, pattern]) => pattern.test(department)) : undefined;
  return byDepartment?.[0] ?? 'other';
}

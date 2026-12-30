import type { Role } from '../roles.ts';
import type { Category } from '../vocabulary.ts';

/** Names that settle it on their own. First match wins, so exact names come before the broad words they share. */
// prettier-ignore
const NAMED: readonly [Role, RegExp][] = [
  // Names that would mislead the rules below them
  ['service', /\b(?:customer (?:success|support|care|adoption|onboarding)|call cent(?:er|re))\b(?!.*\bengineer)/i],
  ['sales', /\b(?:admissions? counsell?or|sales (?:trainer|engineer(?=.*territory))|account executive|key accounts?|kam\b|(?:partner|channel|territory|area|regional|zonal) (?:sales|account|business)|\basm\b|merchants? (?:qr|business)|\bmmb\b|\bqr\b.*(?:manager|lead|asm)|(?:manager|lead|asm).*\bqr\b)/i],
  ['teach', /\b(?:teacher|tutor|instructor|faculty|lecturer|professor|academic|curriculum|math(?:s|ematics)? (?:expert|problem)|stem expert|(?<!ai )trainer)\b/i],
  ['health', /\b(?:nurse|nursing|doctor|physician|pharmac(?:y|ist|ovigilance)|clinical|medical|psycholog(?:y|ist)|counsell?or|therap(?:y|ist)|radiolog\w*|dental|dentist|physio\w*|dietic?ian|health coach|laboratory|formulation)\b/i],
  ['hospitality', /\b(?:chef|commis|cook|kitchen|barista|housekeep\w*|front office|guest (?:service|relations?|experience)|(?<!data )steward|waiter|bartender|food (?:and|&) beverage|f&b|hostess|spa)\b/i],
  ['legal', /\b(?:legal|counsel|lawyer|attorney|paralegal|compliance|company secretary|contracts? (?:manager|specialist|analyst))\b/i],

  // Product and projects, before the technology they are about
  ['product', /\b(?:product (?:manager|owner|lead|head|director|management|strategy)|head of product\b(?! marketing)|(?:vp|director),? (?:of )?product\b(?! marketing)|\bapm\b|group product)\b/i],
  ['project', /\b(?:(?:technical )?pro(?:gram|ject)(?:me)?s? (?:manag\w*|lead|coordinator|director|head|analyst|officer|specialist)|scrum master|agile coach|pmo|delivery (?:manager|lead|head)|release manager|engagement manager|\btpm\b)\b/i],
  ['analyst', /\b(?:business (?:systems? )?analyst|systems? analyst|\bba\b(?=\s*[-–])|requirements? analyst|business analysis)\b/i],

  // Managing people who build software
  ['lead', /\b(?:(?<!\b(?:ai|ml|data|civil|mechanical|electrical|hardware|manufacturing) )engineering (?:manager|lead|director|head)|(?:manager|director|head|vp|vice president),? ?(?:of )?(?:software )?engineering\b(?! .*hardware)|software (?:engineering|development) (?:manager|director)|technical lead manager|cto|chief technology)\b/i],

  // Testing, before the languages it is done in
  ['qa', /\b(?:sdet|qa|aqa|quality assurance|quality analyst|(?:software|engineer|developer),? (?:in )?test|test(?:er|ing)?|automation test\w*|software quality|quality engineering)\b(?!.*(?:battery|charger|vehicle|chassis))|\b(?:technical staff|software)\b.*\bquality\b/i],

  // Said outright, whatever the product is about
  ['backend', /\bback[- ]?end (?:\w+ )?(?:engineer|developer|dev|architect|sde)\b|\b(?:engineer\w*|developer|sde|technical staff)\b[^(|]{0,12}[(,–-]? ?back[- ]?end\b(?!.*full)/i],

  // Other engineering, before anything that only says "engineer"
  ['embedded', /\b(?:embedded|firmware|bsp|device drivers?|rtos|autosar|broadcom)\b/i],
  ['chip', /\b(?:vlsi|asic|rtl|dft|physical design|soc(?! (?:lead|analyst|manager|l\d))|silicon|analog|mixed[- ]signal|(?<!(?:background|insurance|identity|income|address|benefits?|eligibility|document) )verification|fpga|pcb|circuit|semiconductor|layout engineer|hardware design|board design|signal integrity|cad\b.*(?:verification|flow))\b/i],
  ['electrical', /\b(?:electrical|electronics?|power systems?|high voltage|substation|instrumentation|wiring harness engineer|electrician)\b/i],
  ['civil', /\b(?:civil|structural|quantity survey\w*|bim|urban planner|interior design\w*|landscape|site engineer|highway|geotech\w*|building services|design coordination)\b/i],
  ['mechanical', /\b(?:mechanical|hvac|piping|cad\b|catia|solidworks|autocad|creo|interiors|thermal|automotive|chassis|powertrain|fluid mechanics|machin(?:e design|ist)|tool design|product development engineer|cfd|fea)\b/i],
  ['core', /\b(?:manufacturing|production (?:engineer|supervisor|manager|planning engineer)|engineer,? production|fabrication|lab technician|process engineer|industrial engineer|maintenance (?:engineer|technician)|field service|service engineer|chemical|metallurg\w*|materials? engineer|aerospace (?:engineer|technician)|space systems|optic(?:s|al)|npi|apqp|build quality|quality (?:engineer|inspector|control)|engineer,? quality|launch m(?:gmt|anagement)|commissioning|environmental engineer|hse|ehs|safety (?:engineer|officer)|plant (?:engineer|manager|head)|hardware engineering|field applications?|hrsg|mining|petroleum|validation (?:engineer|lead))\b/i],

  ['enterprise', /\b(?:sap|salesforce|sfmc|servicenow|netsuite|oracle\b(?!.*(?:cloud infra|database|\bdba\b))|workday|guidewire|dynamics|d365|peoplesoft|pega|mulesoft|sharepoint|power (?:platform|apps|automate)|odoo|zoho|hubspot developer|gainsight|kyriba|erp|crm (?:developer|consultant|functional)|functional consultant|life ?400|mainframe|cobol|abap|finance systems|murex|temenos|finacle|coupa|boomi|netcool|slack|teamcenter|plm|anaplan|veeva|kinaxis)\b/i],

  // Security, unless the job is watching people or buildings
  ['security', /\b(?:cyber\s?security|info\s?sec|security engineering|(?:information|cloud|application|app|network|product|ai|endpoint|infrastructure|data|offensive|it) security|security (?:engineer|analyst|architect|consultant|research\w*|operations|specialist|lead|manager|products?|intern|administrator)|threat|penetration|pentest\w*|vapt|soc (?:lead|analyst|manager|l\d)|siem|grc|iam (?:engineer|analyst|architect|specialist|consultant|lead)|iga|identity (?:architect|engineer|and access)|ping identity|appsec|devsecops|container security|vulnerability|incident response|cyber)\b/i],

  // Data and AI
  ['data-engineer', /\b(?:dataops|data (?:platform|warehouse?|warehousing|infra\w*|pipeline|migration|integration|architect\w*|manager|model(?:l)?er|governance|quality|steward)|(?:big )?data,? (?:&|and) ai engineer|(?:big )?data engineer\w*|data(?! cent(?:er|re)) .*engineer|engineer,? data|analytics engineer|etl|elt|databricks|snowflake|pyspark|spark developer|hadoop|informatica|palantir|database (?:engineer|developer|architect))\b/i],
  ['data-science', /\b(?:data scien(?:ce|tists?)|statistic(?:s|ian|al)|quant(?:itative)? (?:research\w*|analyst|model\w*)|decision scien\w*|applied scientist|operations research|econometric\w*)\b/i],
  ['ai', /\b(?:ai|a\.i\.|ml|mlops|llm\w*|genai|gen ai|machine learning|deep learning|nlp|computer vision|artificial intelligence|agentic|prompt engineer|speech|asr|perception)\b(?=.*\b(?:engineer\w*|developer|architect|research\w*|scientist|specialist|lead|expert|consultant|manager|intern|train\w*|staff|head|director|solutions?)\b)|\b(?:engineer|developer|architect|researcher|scientist|manager|director|lead)\b.*\b(?:ai|ml|genai|machine learning|llms?)\b/i],
  ['data-analyst', /\b(?:data (?:analyst|analysis|analytics|visuali[sz]ation|specialist|associate|operations)|analytics|business intelligence|bi (?:developer|analyst|engineer|lead|specialist|consultant)|product data analyst|power bi|tableau|reporting\b(?=.*\b(?:analyst|engineer|developer|specialist)\b)|mis (?:executive|analyst)|insights? analyst|product analyst|marketing analyst|web analyst)\b/i],

  // Software by its stack
  ['fullstack', /\bfull[- ]?stack\b|\bmern\b|\bmean stack\b|\b(?:java|python|node(?:\.?js)?|\.net|c#|go(?:lang)?|php)\b.*\b(?:react(?:\.?js)?|angular(?:js)?|vue)\b|\b(?:react(?:\.?js)?|angular(?:js)?|vue)\b.*\b(?:java|python|node(?:\.?js)?|\.net|c#|golang|php)\b/i],
  ['mobile', /\b(?:android|ios|mobile|flutter|react native|swift|kotlin)\b(?=.*\b(?:engineer|developer|lead|architect|sde|intern|programmer|dev)\b)|\b(?:engineer|developer|lead|sde|architect)\b.*\b(?:android|ios|mobile|flutter|react native)\b/i],
  ['frontend', /\bfront[- ]?end\b|\bui (?:engineer|developer|lead|architect)\b|\b(?:react(?:\.?js)?|angular(?:js)?|vue(?:\.?js)?|next\.?js|javascript|typescript|web) (?:engineer|developer|lead)\b|\b(?:engineer|developer)\b.*\b(?:react(?:\.?js)?|angular(?:js)?|vue(?:\.?js)?)\b/i],
  ['backend', /\bback[- ]?end\b|\((?:be)\)/i],
  ['devops', /\b(?:devops|dev ops|sre|site reliability|reliability engineer|platform (?:engineer\w*|reliability|operations)|cloud (?:platform|engineer\w*|architect|infrastructure|operations|administrator|consultant|specialist|developer|support)|infrastructure (?:engineer\w*|architect|lead|specialist)|engineer\w*,? .*\b(?:infrastructure|ci\/cd|kubernetes|cloud)|ci\/cd|ml infrastructure|kubernetes|openshift|terraform|aws engineer|azure engineer|build (?:and|&) release|build engineer|virtuali[sz]ation|vmware|vcf|finops)\b/i],
  ['it', /\b(?:technical support|tech support|product support engineer|support engineer|(?:technical|professional|designated) services engineer|applications? support|production support|it support|desktop support|help ?desk|service desk|it (?:specialist|executive|technician|administrator|manager|operations|analyst|infrastructure|engineer|asset)|system(?:s)? administrator|sysadmin|networking|network (?:voice |support |security )?(?:engineer|administrator|specialist|analyst|architect|operations)|noc|data cent(?:er|re) (?:operations|technician|engineer)|dba|database administrator|l[123] support|workspace one|end user computing|linux administrator|implementation engineer|technician)\b/i],
  ['presales', /\b(?:pre-?sales|solutions? (?:engineer|consultant|architect|specialist)|sales engineer|customer engineer\w*|deployment strategist|forward deploy(?:ed|ment)|technical account manager)\b/i],

];

/** Names that a software job may carry too: a "Python Finance Developer" is a developer. */
// prettier-ignore
const BUSINESS: readonly [Role, RegExp][] = [
  ['ux', /\b(?:ux|ui\/ux|ui|user experience|product design(?:er)?|interaction design\w*|design systems?|design (?:lead|manager|director|head)|(?:web|visual|digital|experience|service) designer|user research\w*)\b/i],
  ['graphic', /\b(?:graphic|illustrat\w*|animat\w*|motion|video|3d|vfx|artist|photograph\w*|creative (?:director|lead|designer)|art director|designer|retoucher|audio|sound)\b/i],
  ['marketing', /\b(?:performance market\w*|marketing|marketer|seo|sem)\b/i],
  ['content', /\b(?:writer|copy\s?writ\w*|copy\b|editor|content|journalist|translat\w*|transcri\w*|linguist\w*|proofread\w*|scriptwriter|technical writing)\b/i],
  ['marketing', /\b(?:marketing|marketer|seo|sem|growth|brand\w*|social media|campaign|public relations|\bpr\b|communications?|community|influencer|media (?:planner|buyer|analyst)|programmatic|events?|demand generation|affiliate)\b/i],
  ['recruiting', /\b(?:recruit\w*|ta (?:consultant|specialist|partner|manager|lead)|talent (?:acquisition|sourc\w*|partner)|sourcer|staffing)\b/i],
  ['hr', /\b(?:hr|hrbp|human resources?|people (?:operations|partner|ops|success|experience|business)|compensation|total rewards|learning (?:and|&) development|l&d|employee (?:experience|relations|engagement)|talent)\b/i],
  ['service', /\b(?:customer (?:support|success|service|experience|care|onboarding|relations?)|call cent(?:er|re)|bpo|csm|client (?:services?|success|support|partner|engagement|onboarding)|support (?:specialist|associate|agent|executive|representative|lead|manager|analyst)|player support|onboarding|implementation (?:manager|specialist|consultant)|chat support|voice process)\b/i],
  ['accounts', /\b(?:account(?:s|ant|ancy|ing)|\ba[rp] analyst|tax\w*|payroll|bookkeep\w*|billing|invoic\w*|chartered|gst|record to report|r2r|procure to pay|p2p|order to cash|o2c)\b/i],
  ['finance', /\b(?:financ\w*|audit\w*|treasury|controller\w*|revenue assurance|fp&a|credit|risk|underwrit\w*|investment|actuar\w*|m&a|equity|portfolio|wealth|fund|valuation|fraud|claims?|insurance|banking|trad(?:er|ing)|hedge|aml|kyc|loans?|collections?)\b/i],
  ['sales', /\b(?:sales|business development|bdr|sdr|bde|bdm|tele-?sales|tele-?call\w*|partnerships?|revenue|go[- ]to[- ]market|gtm (?!tech)|gtm$|relationship (?:manager|officer|executive)|account manager|account director|field executive|alliances?)\b/i],
  ['supply', /\b(?:supply chain|logistics?|warehouse|procure\w*|purchas\w*|sourcing|buyer|fulfil?lment|inventory|fleet|driver|rider|delivery (?:partner|executive|associate|boy)|last mile|hub|shipping|import|export|scm|vendor|dispatch|material(?:s)? (?:manager|planner))\b/i],
  ['admin', /\b(?:administrat(?:or|ive|ion)|office (?:manager|assistant|coordinator)|executive assistant|personal assistant|receptionist|data entry|facilit(?:y|ies)|workplace|secretary|back office|virtual assistant)\b/i],
  ['operations', /\b(?:operations?|ops|store manager|category manager|cluster (?:head|manager)|founder['’]?s office|ceo['’]?s office|chief of staff|strategy|strategist|planner|planning|scheduler|general manager|city manager)\b/i],
];

/** Titles that say "builds software" and no more. The skills then decide which kind. */
const SOFTWARE =
  /\b(?:software|sde|swe|(?<!(?:content|business|curriculum|people) )developer(?! (?:tools|relations|advoca|experience|market))|programmer|coder|member of technical staff|mts|tech(?:nical)? lead|application (?:engineer|architect)|game engineer|(?:rust|java|python|php|golang|go|node(?:\.?js)?|ruby|scala|algorithms?) (?:engineer|architect))\b|(?<!\w)(?:c\+\+|c#|\.net)(?!\w)/i;

/** These may build software. It takes more skills to tell. */
const PERHAPS_SOFTWARE = /\bengineer(?:ing)?\b/i;

/** Languages that name server work when they are in the title. */
const SERVER_TITLE =
  /\b(?:java|python|golang|php|ruby|rails|django|laravel|spring|node(?:\.?js)?|scala|rust|microservices?|api|server[- ]side|distributed systems?)\b|(?<!\w)(?:\.net|c#)(?!\w)|\bgo (?:developer|engineer)/i;

// prettier-ignore
const SERVER = new Set(['Java', 'Go', 'Rust', 'C#', 'Ruby', 'PHP', 'Scala', 'Python', 'Node.js', 'Express', 'NestJS', 'Django', 'Flask', 'FastAPI', 'Laravel', 'Rails', 'Spring', '.NET', 'GraphQL', 'REST APIs', 'gRPC', 'Microservices', 'Kafka', 'RabbitMQ', 'Redis', 'Elasticsearch', 'PostgreSQL', 'MySQL', 'MongoDB', 'Cassandra', 'DynamoDB']);
const BROWSER = new Set(['React', 'Next.js', 'Angular', 'Vue', 'Svelte', 'HTML', 'CSS', 'Tailwind']);
const PHONE = new Set(['Android', 'iOS', 'Kotlin', 'Swift', 'Flutter', 'React Native']);

const among = (known: Set<string>, skills: readonly string[]) =>
  skills.filter((skill) => known.has(skill)).length;

function readStack(title: string, skills: readonly string[]): Role {
  const [server, browser, phone] = [SERVER, BROWSER, PHONE].map((known) => among(known, skills)) as [
    number,
    number,
    number,
  ];
  if (SERVER_TITLE.test(title)) return browser >= 2 ? 'fullstack' : 'backend';
  if (phone >= 2 && server < 3) return 'mobile';
  if (server > 0 && browser >= 2) return 'fullstack';
  if (server >= (SOFTWARE.test(title) ? 2 : 3)) return browser > 0 ? 'fullstack' : 'backend';
  return browser >= 2 ? 'frontend' : 'software';
}

/** "Quality" and "design" engineers exist in factories and in software teams. Their tools tell them apart. */
function readTwoFaced(title: string, skills: readonly string[]): Role | null {
  const buildsSoftware = among(SERVER, skills) + among(BROWSER, skills) + among(PHONE, skills) > 0;
  if (/\bquality engineer\b/i.test(title) && (buildsSoftware || skills.includes('CI/CD'))) return 'qa';
  if (
    /\bdesign engineer\b/i.test(title) &&
    !/\b(?:hardware|asic|vlsi|soc|rtl|pcb|silicon|circuit|chip|analog|digital|electrical|structural|civil|physical)\b/i.test(
      title,
    )
  ) {
    return buildsSoftware || skills.includes('Figma') ? 'ux' : 'mechanical';
  }
  return null;
}

/** A role for a job whose title says too little, from the field it was filed under. Fields that prove unreliable for this are left out. */
const FALLBACK: Partial<Record<Category, Role>> = {
  product: 'project',
  design: 'graphic',
  marketing: 'marketing',
  sales: 'sales',
  support: 'service',
  finance: 'finance',
  operations: 'operations',
  legal: 'legal',
};

/**
 * What kind of work a job is. The title decides. Skills are asked only about
 * software jobs whose title does not say which part they build.
 */
export function readRole(name: string, skills: readonly string[], category: Category): Role {
  const title = name.replace(
    /\b(engineer|developer|analyst|manager|specialist|consultant|architect)s\b/gi,
    '$1',
  );
  const find = (rules: typeof NAMED) => rules.find(([, pattern]) => pattern.test(title))?.[0];
  return (
    readTwoFaced(title, skills) ??
    find(NAMED) ??
    (SOFTWARE.test(title) ? readStack(title, skills) : undefined) ??
    find(BUSINESS) ??
    (PERHAPS_SOFTWARE.test(title) && !/\bsystems? engineer\b/i.test(title)
      ? readStack(title, skills)
      : undefined) ??
    (/\b(?:engineer(?:ing)?|architect)\b/i.test(title) ? 'software' : undefined) ??
    FALLBACK[category] ??
    'other'
  );
}

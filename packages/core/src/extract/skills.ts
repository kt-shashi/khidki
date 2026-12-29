/**
 * Skills worth showing as tags, each with the pattern that finds it.
 * A bare name is matched as a whole word; the longer entries are for names that
 * are also ordinary words ("Go", "Spring", "Excel") or have several spellings.
 */
// prettier-ignore
const SKILLS: readonly (string | [string, RegExp])[] = [
  // Languages
  ['JavaScript', /\b(?:javascript|es6|ecmascript)\b/i], 'TypeScript', 'Python', ['Java', /\bjava\b(?!\s*script)/i],
  ['Go', /\bgolang\b|\bGo\b(?=\s*(?:,|\/|\)|programming|language|lang|developer|services|and (?:Python|Java|Rust)))/],
  'Rust', 'Kotlin', ['Swift', /\bSwift(?:UI)?\b/], ['C++', /(?<!\w)c\+\+/i], ['C#', /(?<!\w)c#/i], 'Ruby', 'PHP', 'Scala',
  ['R', /\bR\b(?=\s*(?:,|\/|programming|and Python|or Python))/], 'Dart', 'Perl', 'MATLAB', ['SQL', /\bsql\b/i],
  // Web and mobile
  ['React', /\breact(?:\.?js)?\b(?!\s*native)/i], ['React Native', /\breact[\s-]native\b/i],
  ['Next.js', /\bnext\.?js\b/i], ['Angular', /\bangular(?:js)?\b/i], ['Vue', /\bvue(?:\.?js)?\b/i], 'Svelte',
  ['Node.js', /\bnode(?:\.?js)\b/i], ['Express', /\bexpress\.?js\b/i], 'NestJS', 'Django', 'Flask', 'FastAPI', 'Laravel',
  ['Rails', /\b(?:ruby on )?rails\b/i], ['Spring', /\bspring(?:\s?boot|\s+framework|\s+mvc)\b/i], ['.NET', /(?<!\w)(?:\.net|asp\.net|dotnet)\b/i],
  'GraphQL', ['REST APIs', /\brest(?:ful)?\s+(?:api|web|service)s?\b/i], 'gRPC', 'Microservices', 'HTML', 'CSS', ['Tailwind', /\btailwind\b/i],
  'Flutter', ['Android', /\bandroid\b/i], ['iOS', /\bios\b/i], 'WordPress', 'Shopify', 'Magento',
  // Cloud and infrastructure
  ['AWS', /\b(?:aws|amazon web services)\b/i], ['Azure', /\bazure\b/i], ['GCP', /\b(?:gcp|google cloud)\b/i],
  ['Kubernetes', /\b(?:kubernetes|k8s|eks|gke)\b/i], 'Docker', 'Terraform', 'Ansible', 'Jenkins', ['CI/CD', /\bci\s*\/\s*cd\b/i],
  'Linux', 'Prometheus', 'Grafana', ['Kafka', /\bkafka\b/i], 'RabbitMQ', 'Redis', 'Elasticsearch', ['Git', /\bgit\b/i],
  // Data and AI
  ['PostgreSQL', /\bpostgres(?:ql)?\b/i], 'MySQL', ['MongoDB', /\bmongo(?:db)?\b/i], 'Cassandra', 'DynamoDB', 'Snowflake', 'Databricks',
  ['Spark', /\b(?:apache spark|pyspark|spark)\b/i], 'Hadoop', 'Airflow', ['dbt', /\bdbt\b/], 'BigQuery', 'Redshift', ['Power BI', /\bpower\s?bi\b/i],
  'Tableau', 'Looker', ['Excel', /\b(?:ms |microsoft |advanced )?Excel\b/], 'Pandas', 'NumPy', 'PyTorch', 'TensorFlow', ['scikit-learn', /\bscikit[\s-]?learn\b/i],
  ['Machine learning', /\bmachine learning\b/i], ['LLMs', /\b(?:llms?|large language models?)\b/i], ['GenAI', /\b(?:gen(?:erative)?[\s-]?ai)\b/i],
  ['NLP', /\b(?:nlp|natural language processing)\b/i], ['Computer vision', /\bcomputer vision\b/i], ['RAG', /\bRAG\b/], 'LangChain', 'MLOps',
  // Quality and security
  'Selenium', 'Cypress', 'Playwright', 'Appium', 'JUnit', ['Penetration testing', /\b(?:penetration testing|pentest(?:ing)?|vapt)\b/i], ['SIEM', /\bsiem\b/i],
  // Hardware
  ['Embedded C', /\bembedded c\b/i], 'RTOS', 'Verilog', 'SystemVerilog', 'UVM', 'FPGA', ['PCB design', /\bpcb\b/i], 'AutoCAD', 'SolidWorks',
  // Product and design
  'Figma', ['Adobe XD', /\badobe xd\b/i], 'Photoshop', 'Illustrator', ['After Effects', /\bafter effects\b/i], ['User research', /\b(?:user|ux) research\b/i],
  ['Prototyping', /\bprototyp(?:e|es|ing)\b/i], ['A/B testing', /\ba\s*\/\s*b test(?:s|ing)?\b/i], ['Roadmapping', /\broad-?mapp?(?:s|ing)?\b/i],
  'Agile', 'Scrum', ['Jira', /\bjira\b/i],
  // Business
  'Salesforce', 'HubSpot', ['SAP', /\bSAP\b/], ['Oracle', /\boracle\b/i], 'NetSuite', 'ServiceNow', 'Workday', 'Zendesk', 'Tally',
  ['GST', /\bGST\b/], ['TDS', /\bTDS\b/], ['Ind AS', /\bind\s?as\b/i], ['US GAAP', /\bus gaap\b/i], 'IFRS', ['Financial modelling', /\bfinancial model(?:l)?ing\b/i],
  ['SEO', /\bseo\b/i], ['Google Ads', /\bgoogle ads\b|\badwords\b/i], ['Meta Ads', /\b(?:meta|facebook) ads\b/i], ['Google Analytics', /\bgoogle analytics\b|\bGA4\b/i],
  ['Performance marketing', /\bperformance marketing\b/i], ['Copywriting', /\bcopy-?writing\b/i], ['CRM', /\bcrm\b/i],
  ['B2B SaaS', /\bb2b saas\b/i], ['Cold calling', /\bcold call(?:s|ing)?\b/i], ['Negotiation', /\bnegotiat(?:e|ion|ing)\b/i],
  ['Recruiting', /\b(?:end-to-end recruit|full[- ]cycle recruit|talent acquisition)\w*/i],
];

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const MATCHERS = SKILLS.map((entry): [string, RegExp] =>
  typeof entry === 'string' ? [entry, new RegExp(`\\b${escape(entry)}\\b`, 'i')] : entry,
);

const MOST_SKILLS = 8;

/** Skills named in the posting. Those in the title come first: they matter most. */
export function readSkills(title: string, description: string): string[] {
  const inTitle = MATCHERS.filter(([, pattern]) => pattern.test(title));
  const inText = MATCHERS.map(([name, pattern]) => ({ name, at: description.search(pattern) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at);
  return [...new Set([...inTitle.map(([name]) => name), ...inText.map(({ name }) => name)])].slice(
    0,
    MOST_SKILLS,
  );
}

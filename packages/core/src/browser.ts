/**
 * The part of core that may run in a visitor's browser: words and look-ups,
 * without Node modules or a schema library behind them. ESLint keeps it so.
 */
export * from './vocabulary.ts';
export * from './roles.ts';
export { citiesInMarket, findCity, marketName, marketOf, type City } from './location/cities.ts';
export { askWhetherOpen, type Answer } from './ask-open.ts';
export { slugify } from './text/slug.ts';

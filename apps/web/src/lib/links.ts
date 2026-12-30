/** Where the site starts. On GitHub Pages it sits in a folder, such as "/khidki/". */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** The full address of a page or file inside the site. */
export const to = (path: `/${string}`): string => `${BASE}${path}`;

/** The other way round: an address without the folder the site sits in. */
export const within = (address: string): string =>
  address.startsWith(`${BASE}/`) ? address.slice(BASE.length) : address;

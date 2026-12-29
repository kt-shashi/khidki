/**
 * Indian cities that job postings name, with the spellings employers use.
 *
 * `metro` groups places people treat as one job market: someone searching
 * "Delhi NCR" expects Gurugram and Noida too.
 *
 * `ambiguous` marks names that also belong to places or words elsewhere. They
 * only count when the same text gives another sign of India.
 */
export interface City {
  slug: string;
  name: string;
  state: string;
  metro?: string;
  aliases?: string[];
  ambiguous?: boolean;
}

// prettier-ignore
export const CITIES: readonly City[] = [
  { slug: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', aliases: ['bangalore', 'bangaluru', 'blr', 'whitefield', 'koramangala', 'electronic city'] },
  { slug: 'hyderabad', name: 'Hyderabad', state: 'Telangana', aliases: ['secunderabad', 'hitech city', 'gachibowli'] },
  { slug: 'pune', name: 'Pune', state: 'Maharashtra', aliases: ['pimpri', 'pimpri-chinchwad', 'hinjewadi', 'hinjawadi'] },
  { slug: 'chennai', name: 'Chennai', state: 'Tamil Nadu', aliases: ['madras'] },

  { slug: 'mumbai', name: 'Mumbai', state: 'Maharashtra', metro: 'mumbai', aliases: ['bombay', 'andheri', 'powai', 'bandra', 'bkc'] },
  { slug: 'navi-mumbai', name: 'Navi Mumbai', state: 'Maharashtra', metro: 'mumbai', aliases: ['vashi', 'airoli'] },
  { slug: 'thane', name: 'Thane', state: 'Maharashtra', metro: 'mumbai' },

  { slug: 'delhi', name: 'Delhi', state: 'Delhi', metro: 'delhi-ncr', aliases: ['new delhi', 'delhi ncr', 'delhi-ncr', 'ncr'] },
  { slug: 'gurugram', name: 'Gurugram', state: 'Haryana', metro: 'delhi-ncr', aliases: ['gurgaon'] },
  { slug: 'noida', name: 'Noida', state: 'Uttar Pradesh', metro: 'delhi-ncr', aliases: ['greater noida'] },
  { slug: 'ghaziabad', name: 'Ghaziabad', state: 'Uttar Pradesh', metro: 'delhi-ncr' },
  { slug: 'faridabad', name: 'Faridabad', state: 'Haryana', metro: 'delhi-ncr' },

  { slug: 'kolkata', name: 'Kolkata', state: 'West Bengal', aliases: ['calcutta', 'howrah'] },
  { slug: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', aliases: ['amdavad'] },
  { slug: 'gandhinagar', name: 'Gandhinagar', state: 'Gujarat', aliases: ['gift city'] },
  { slug: 'surat', name: 'Surat', state: 'Gujarat', ambiguous: true },
  { slug: 'vadodara', name: 'Vadodara', state: 'Gujarat', aliases: ['baroda'] },
  { slug: 'rajkot', name: 'Rajkot', state: 'Gujarat' },
  { slug: 'jaipur', name: 'Jaipur', state: 'Rajasthan' },
  { slug: 'jodhpur', name: 'Jodhpur', state: 'Rajasthan' },
  { slug: 'udaipur', name: 'Udaipur', state: 'Rajasthan' },
  { slug: 'kota', name: 'Kota', state: 'Rajasthan', ambiguous: true },
  { slug: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh', metro: 'chandigarh' },
  { slug: 'mohali', name: 'Mohali', state: 'Punjab', metro: 'chandigarh', aliases: ['sahibzada ajit singh nagar', 'sas nagar'] },
  { slug: 'panchkula', name: 'Panchkula', state: 'Haryana', metro: 'chandigarh' },
  { slug: 'ludhiana', name: 'Ludhiana', state: 'Punjab' },
  { slug: 'amritsar', name: 'Amritsar', state: 'Punjab' },
  { slug: 'jalandhar', name: 'Jalandhar', state: 'Punjab' },
  { slug: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh' },
  { slug: 'kanpur', name: 'Kanpur', state: 'Uttar Pradesh' },
  { slug: 'agra', name: 'Agra', state: 'Uttar Pradesh' },
  { slug: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh' },
  { slug: 'prayagraj', name: 'Prayagraj', state: 'Uttar Pradesh', aliases: ['allahabad'] },
  { slug: 'meerut', name: 'Meerut', state: 'Uttar Pradesh' },
  { slug: 'dehradun', name: 'Dehradun', state: 'Uttarakhand' },
  { slug: 'indore', name: 'Indore', state: 'Madhya Pradesh' },
  { slug: 'bhopal', name: 'Bhopal', state: 'Madhya Pradesh' },
  { slug: 'gwalior', name: 'Gwalior', state: 'Madhya Pradesh' },
  { slug: 'jabalpur', name: 'Jabalpur', state: 'Madhya Pradesh' },
  { slug: 'nagpur', name: 'Nagpur', state: 'Maharashtra' },
  { slug: 'nashik', name: 'Nashik', state: 'Maharashtra', aliases: ['nasik'] },
  { slug: 'aurangabad', name: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', aliases: ['aurangabad', 'sambhajinagar'] },
  { slug: 'kolhapur', name: 'Kolhapur', state: 'Maharashtra' },
  { slug: 'goa', name: 'Goa', state: 'Goa', aliases: ['panaji', 'panjim'] },
  { slug: 'raipur', name: 'Raipur', state: 'Chhattisgarh' },
  { slug: 'ranchi', name: 'Ranchi', state: 'Jharkhand' },
  { slug: 'jamshedpur', name: 'Jamshedpur', state: 'Jharkhand' },
  { slug: 'patna', name: 'Patna', state: 'Bihar' },
  { slug: 'bhubaneswar', name: 'Bhubaneswar', state: 'Odisha', aliases: ['bhubaneshwar', 'cuttack'] },
  { slug: 'guwahati', name: 'Guwahati', state: 'Assam' },
  { slug: 'siliguri', name: 'Siliguri', state: 'West Bengal' },
  { slug: 'visakhapatnam', name: 'Visakhapatnam', state: 'Andhra Pradesh', aliases: ['vizag', 'vishakhapatnam'] },
  { slug: 'vijayawada', name: 'Vijayawada', state: 'Andhra Pradesh', aliases: ['amaravati'] },
  { slug: 'tirupati', name: 'Tirupati', state: 'Andhra Pradesh', aliases: ['sri city'] },
  { slug: 'warangal', name: 'Warangal', state: 'Telangana' },
  { slug: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', aliases: ['kovai'] },
  { slug: 'madurai', name: 'Madurai', state: 'Tamil Nadu' },
  { slug: 'tiruchirappalli', name: 'Tiruchirappalli', state: 'Tamil Nadu', aliases: ['trichy'] },
  { slug: 'salem', name: 'Salem', state: 'Tamil Nadu', ambiguous: true },
  { slug: 'hosur', name: 'Hosur', state: 'Tamil Nadu' },
  { slug: 'vellore', name: 'Vellore', state: 'Tamil Nadu' },
  { slug: 'puducherry', name: 'Puducherry', state: 'Puducherry', aliases: ['pondicherry'] },
  { slug: 'kochi', name: 'Kochi', state: 'Kerala', aliases: ['cochin', 'ernakulam'] },
  { slug: 'thiruvananthapuram', name: 'Thiruvananthapuram', state: 'Kerala', aliases: ['trivandrum'] },
  { slug: 'kozhikode', name: 'Kozhikode', state: 'Kerala', aliases: ['calicut'] },
  { slug: 'thrissur', name: 'Thrissur', state: 'Kerala' },
  { slug: 'mysuru', name: 'Mysuru', state: 'Karnataka', aliases: ['mysore'] },
  { slug: 'mangaluru', name: 'Mangaluru', state: 'Karnataka', aliases: ['mangalore'] },
  { slug: 'hubballi', name: 'Hubballi', state: 'Karnataka', aliases: ['hubli', 'dharwad'] },
  { slug: 'belagavi', name: 'Belagavi', state: 'Karnataka', aliases: ['belgaum'] },
  { slug: 'srinagar', name: 'Srinagar', state: 'Jammu and Kashmir' },
  { slug: 'jammu', name: 'Jammu', state: 'Jammu and Kashmir' },
  { slug: 'shimla', name: 'Shimla', state: 'Himachal Pradesh' },
];

/** Job markets that span several cities. */
export const METROS: Readonly<Record<string, string>> = {
  'delhi-ncr': 'Delhi NCR',
  mumbai: 'Mumbai region',
  chandigarh: 'Chandigarh region',
};

// prettier-ignore
export const STATES: readonly string[] = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Jammu and Kashmir', 'Ladakh', 'Puducherry',
];

const BY_SLUG = new Map(CITIES.map((city) => [city.slug, city]));

export function findCity(slug: string): City | undefined {
  return BY_SLUG.get(slug);
}

/** The market a city belongs to. A city outside any metro is its own market. */
export function marketOf(city: City): string {
  return city.metro ?? city.slug;
}

export function marketName(market: string): string {
  return METROS[market] ?? BY_SLUG.get(market)?.name ?? market;
}

/** Every city slug inside a market, or an empty list when the market is unknown. */
export function citiesInMarket(market: string): string[] {
  return CITIES.filter((city) => marketOf(city) === market).map((city) => city.slug);
}

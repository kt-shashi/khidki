import { describe, expect, it } from 'vitest';
import { citiesIn, placeJob, type PlaceInput } from './place.ts';

const place = (location: string, extra: Partial<PlaceInput> = {}) =>
  placeJob({
    title: 'Software Engineer',
    locations: [{ text: location }],
    remoteRegions: [],
    description: '',
    ...extra,
  });

describe('jobs located in India', () => {
  it.each([
    ['Bengaluru, India', ['bengaluru']],
    ['Bangalore', ['bengaluru']],
    ['Bangalore/Hyderabad/Pune', ['bengaluru', 'hyderabad', 'pune']],
    ['Gurgaon, Haryana', ['gurugram']],
    ['New Delhi, Delhi, India', ['delhi']],
    ['San Francisco, CA; Chennai, Tamil Nadu', ['chennai']],
    ['London, United Kingdom or Mumbai, India', ['mumbai']],
    ['Salem, Tamil Nadu', ['salem']],
    ['Karnataka', []],
    ['India', []],
  ])('accepts %s', (location, cities) => {
    expect(place(location)).toMatchObject({ scope: 'india', workMode: 'onsite', cities });
  });

  it.each([
    'Hyderabad, Pakistan',
    'Salem, Oregon',
    'Salem',
    'Kota Kinabalu, Malaysia',
    'Indianapolis, Indiana',
    'San Francisco, CA',
    'Kochi, Japan',
    '',
  ])('rejects %s', (location) => {
    expect(place(location)).toBeNull();
  });

  it('trusts a country the source states separately over the text', () => {
    const at = (country: string) =>
      placeJob({
        title: 'Engineer',
        locations: [{ text: 'Hyderabad', country }],
        remoteRegions: [],
        description: '',
      });
    expect(at('IN')).toMatchObject({ scope: 'india', cities: ['hyderabad'] });
    expect(at('PK')).toBeNull();
  });

  it('trusts the label when it contradicts the address behind it', () => {
    const labelled = (text: string) =>
      placeJob({
        title: 'Engineer',
        locations: [{ text, country: 'India' }],
        remoteRegions: [],
        description: '',
      });
    expect(labelled('Santa Clara')).toBeNull();
    expect(labelled('Head office')).toMatchObject({ scope: 'india' });
  });
});

describe('work mode', () => {
  it.each([
    ['Remote - India', {}, 'remote-india', 'remote'],
    ['Bengaluru (Remote)', {}, 'remote-india', 'remote'],
    ['Bengaluru', { workMode: 'remote' as const }, 'remote-india', 'remote'],
    ['Bengaluru', { title: 'Engineer (Remote)' }, 'remote-india', 'remote'],
    ['Pune - Hybrid', {}, 'india', 'hybrid'],
    ['Pune', { description: 'We follow a hybrid work model.' }, 'india', 'hybrid'],
    ['Pune', { title: 'Remote Sensing Engineer' }, 'india', 'onsite'],
  ])('reads %s %o', (location, extra, scope, workMode) => {
    expect(place(location, extra)).toMatchObject({ scope, workMode });
  });
});

describe('remote jobs outside India', () => {
  it.each([
    ['Remote (Worldwide)', 'remote-worldwide'],
    ['Anywhere - Remote', 'remote-worldwide'],
    ['Remote, APAC', 'remote-apac'],
    ['Remote - EMEA/APAC', 'remote-apac'],
  ])('accepts %s', (location, scope) => {
    expect(place(location)).toMatchObject({ scope, workMode: 'remote', cities: [] });
  });

  it.each([
    'Remote',
    'Remote - US',
    'Remote, Europe',
    'Anywhere in the United States',
    'Remote (LATAM)',
    'APAC - Singapore - Remote',
  ])('rejects %s, which never says India may apply', (location) => {
    expect(place(location)).toBeNull();
  });

  it.each([
    'You must be based in the United States.',
    'This role is open to US citizens only.',
    'Applicants need authorization to work in the UK.',
    'An active security clearance is required.',
  ])('rejects a "worldwide" job whose text says: %s', (description) => {
    expect(place('Remote - Worldwide', { description })).toBeNull();
  });

  it('rejects a job in one country that an employer filed under a wider region', () => {
    expect(place('Remote - APAC', { title: 'Enterprise Account Executive, Japan' })).toBeNull();
    expect(place('Remote - APAC', { title: 'Engineer (US time zone)' })).toMatchObject({
      scope: 'remote-apac',
    });
  });

  it('reads the regions a job board lists in its own field', () => {
    const remote = { workMode: 'remote' as const, locations: [] };
    expect(place('', { ...remote, remoteRegions: ['India', 'Brazil'] })).toMatchObject({
      scope: 'remote-india',
    });
    expect(place('', { ...remote, remoteRegions: ['Worldwide'] })).toMatchObject({
      scope: 'remote-worldwide',
    });
    expect(place('', { ...remote, remoteRegions: ['USA'] })).toBeNull();
  });

  it('takes a bare "Remote" from an Indian employer as remote in India', () => {
    expect(place('Remote', { indianEmployer: true })).toMatchObject({ scope: 'remote-india' });
    expect(place('Remote - US', { indianEmployer: true })).toBeNull();
  });
});

describe('jobs done abroad', () => {
  it.each([
    ['Scada Technician (Saudi Arabia)', ''],
    ['Commis II - Bakery & Pastry | Dubai Restaurant', ''],
    ['Demi Chef De Partie - Dubai', ''],
    ['Site Engineer', 'The engineer will be based at our project site in Qatar.'],
    ['Welder', 'Candidates must be ready to relocate to Saudi Arabia within a month.'],
  ])('leaves out "%s", though it is advertised in India', (title, description) => {
    expect(place('Mumbai, India', { title, description })).toBeNull();
  });

  it.each([
    ['Technical Recruiter - Singapore Market', ''],
    ['SF Consultant - ECP UAE Payroll', ''],
    ['SDET II (Japan Market)', ''],
    ['Account Executive', 'Our offices are in Dubai, Singapore and Bengaluru.'],
  ])('keeps "%s", which serves customers there from India', (title, description) => {
    expect(place('Mumbai, India', { title, description })).toMatchObject({ scope: 'india' });
  });
});

it('only counts shared city names next to another sign of India', () => {
  expect(citiesIn('Surat')).toEqual([]);
  expect(citiesIn('Surat, Gujarat')).toEqual(['surat']);
});

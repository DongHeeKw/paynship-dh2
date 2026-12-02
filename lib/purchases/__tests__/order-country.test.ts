import { describe, expect, it } from 'vitest';
import { countryFromRequest, resolveOrderDestination } from '../order-country';

describe('network country is an optional order suggestion', () => {
  it('uses the Vercel country only on a Vercel deployment', () => {
    const headers = new Headers({ 'x-vercel-ip-country': 'JP', 'cf-ipcountry': 'US' });
    expect(countryFromRequest(headers, { vercelDeployment: true })).toBe('JP');
    expect(countryFromRequest(headers, { vercelDeployment: false })).toBe('');
  });
  it('reads Cloudflare only when the trusted-origin configuration opts in', () => {
    const headers = new Headers({ 'cf-ipcountry': 'VN' });
    expect(countryFromRequest(headers, { provider: 'cloudflare', vercelDeployment: false })).toBe('VN');
    expect(countryFromRequest(headers, { provider: 'none', vercelDeployment: true })).toBe('');
    expect(countryFromRequest(headers, { provider: 'typo', vercelDeployment: true })).toBe('');
  });
  it.each(['', 'XX', 'T1', 'KR', 'GB', 'JP,US', 'USA', 'jp', 'JP\nUS'])('requires order selection for missing, unsupported or invalid country %s', country => {
    const headers = { get: () => country };
    expect(countryFromRequest(headers, { vercelDeployment: true })).toBe('');
  });
  it('does not guess country from language, raw IP, timezone or browser headers', () => {
    const headers = new Headers({ 'accept-language': 'ja-JP', 'x-forwarded-for': '203.0.113.8', 'x-country': 'JP' });
    expect(countryFromRequest(headers, { vercelDeployment: true })).toBe('');
  });
});

describe('order destination precedence', () => {
  it('keeps the existing order choice ahead of address and network suggestions', () => {
    expect(resolveOrderDestination({ orderCountry: 'CN', addressCountry: 'JP', networkCountry: 'US' }))
      .toEqual({ country: 'CN', source: 'order' });
  });
  it('prefers a saved address to an IP hint, then asks when neither is available', () => {
    expect(resolveOrderDestination({ orderCountry: '', addressCountry: 'JP', networkCountry: 'US' }))
      .toEqual({ country: 'JP', source: 'address' });
    expect(resolveOrderDestination({ orderCountry: '', networkCountry: 'US' }))
      .toEqual({ country: 'US', source: 'network' });
    expect(resolveOrderDestination({ orderCountry: '' })).toEqual({ country: '', source: 'none' });
  });
  it('respects a deliberately cleared choice even if the profile arrives later', () => {
    expect(resolveOrderDestination({ orderCountry: '', edited: true, addressCountry: 'JP', networkCountry: 'US' }))
      .toEqual({ country: '', source: 'order' });
  });
});

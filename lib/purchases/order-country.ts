import { LAUNCH_DESTINATIONS } from './countries';
import type { IntakeDraft } from './intake-draft';

type Country = IntakeDraft['destination'];
type CountryHeaders = Pick<Headers, 'get'>;
interface CountryConfiguration { vercelDeployment: boolean; provider?: string }

/** Country-only hint. No IP storage, external lookup, locale guess or shipping approval. */
export function countryFromRequest(headers: CountryHeaders, configuration: CountryConfiguration): Country {
  const provider = configuration.provider ?? (configuration.vercelDeployment ? 'vercel' : 'none');
  let header: string;
  if (provider === 'vercel' && configuration.vercelDeployment) header = 'x-vercel-ip-country';
  // Opt-in assumes the operator restricts origin traffic to their trusted Cloudflare proxy.
  else if (provider === 'cloudflare') header = 'cf-ipcountry';
  else return '';
  const value = headers.get(header);
  return LAUNCH_DESTINATIONS.find(country => country === value) ?? '';
}

interface DestinationInputs {
  orderCountry: Country;
  edited?: boolean;
  addressCountry?: Country;
  networkCountry?: Country;
}
export interface OrderDestination { country: Country; source: 'order' | 'address' | 'network' | 'none' }

/** A customer choice (including clearing it) always wins over automatic suggestions. */
export function resolveOrderDestination(input: DestinationInputs): OrderDestination {
  if (input.edited || input.orderCountry) return { country: input.orderCountry, source: 'order' };
  if (input.addressCountry) return { country: input.addressCountry, source: 'address' };
  if (input.networkCountry) return { country: input.networkCountry, source: 'network' };
  return { country: '', source: 'none' };
}

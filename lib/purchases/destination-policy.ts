import { DESTINATIONS, isLaunchDestination } from './countries';
import { PurchaseError } from './errors';

export function requireLaunchDestination(country: string) {
  if (!isLaunchDestination(country)) throw new PurchaseError(422, 'New requests are limited to Vietnam, Thailand, the Philippines, Indonesia, China, Japan and the United States. Shipping eligibility still requires review.');
}

type Country = typeof DESTINATIONS[number];

export function requireExpectedDestination(expected: Country | undefined, saved: Country): void {
  if (expected !== undefined && expected !== saved) {
    throw new PurchaseError(409, 'Your delivery country changed. Review your delivery details before submitting.');
  }
}

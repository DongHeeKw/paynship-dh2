import type { Metadata } from 'next';
import SiteShell from '@/components/site/SiteShell';
import ProductCatalog from '@/features/storefront/products/ProductCatalog';

export const metadata: Metadata = {
  title: 'Discover Korea | PayNShip',
  description: 'Discover selected Korean beauty, stationery, home, accessories and K-pop merchandise. Browse product photographs and prepare a purchase request for review.',
};

export default function ProductsPage() {
  return <SiteShell variant="home"><ProductCatalog /></SiteShell>;
}

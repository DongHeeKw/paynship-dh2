import { findCatalogReference } from '../catalog/reference';
import styles from './SelectedProduct.module.css';

export default function SelectedProduct({ sourceUrl }: { sourceUrl: string }) {
  const item = findCatalogReference(sourceUrl);
  if (!item) return null;

  return <section className={styles.summary} aria-label="Selected product">
    {/* Reuse the catalog's local seller photo; the entered URL never supplies an image. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={styles.photo} src={item.image} alt={`${item.brand} ${item.name} — seller product photo`} width={128} height={128} />
    <div className={styles.details}>
      <p className={styles.eyebrow}>YOUR FIND · {item.brand}</p>
      <h3>{item.name}</h3>
      <p className={styles.seller}>Sold by {item.seller}</p>
      <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">View seller listing <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
    </div>
    <div className={styles.notes}>
      <p>{item.reviewNote}</p>
      <p className={styles.review}>Catalog reference. Current price and availability will be checked before quoting.</p>
    </div>
  </section>;
}

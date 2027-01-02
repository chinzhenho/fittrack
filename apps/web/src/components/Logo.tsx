// The logo zs chose: an E whose middle bar is a leaf. Drawn on a 64 grid.
const E =
  'M19.5 12.700H45.500V15A5.7 5.7 0 0 1 39.8 20.700H25A2 2 0 0 0 23 22.700V29.200H31.300C29.7 31.7 29 34.2 29.1 37C26 37.6 23.8 39.5 23 42.300V42.300A1.5 1.5 0 0 0 24.5 43.800H44.300V46.100A5.7 5.7 0 0 1 38.6 51.800H19.500A5.5 5.5 0 0 1 14 46.300V18.200A5.5 5.5 0 0 1 19.5 12.700Z';
const LEAF =
  'M53.7 23.300C43.5 22.9 36 25.6 32.9 31.400C31.9 33.4 31.5 35.3 31.8 37.300C34.3 33.7 37.7 31 41.9 29.300C38.3 32.1 35.4 35.1 32.9 38.600C43 40.3 51.3 34.7 53.7 23.300Z';

/** The app icon: white on a deep green tile, the same in light and dark mode. */
export function Logo({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#146c3a" />
      <path d={E} fill="#fff" />
      <path d={LEAF} fill="#fff" />
    </svg>
  );
}

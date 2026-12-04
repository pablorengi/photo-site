import type { Photo } from '@/sanity/queries';

/** "Ektachrome 120", "Film 35mm", "Digital", or undefined. */
export function mediumLabel(
  photo: Pick<Photo, 'medium' | 'filmStock' | 'format'>,
): string | undefined {
  if (photo.medium === 'film') {
    return [photo.filmStock ?? 'Film', photo.format].filter(Boolean).join(' ');
  }
  if (photo.medium === 'digital') return 'Digital';
  return undefined;
}

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "14 July 1958" when the day is known, otherwise "1958", or undefined. */
export function dateLabel(photo: Pick<Photo, 'dateTaken' | 'year'>): string | undefined {
  const match = photo.dateTaken?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [, y, m, d] = match.map(Number);
    return DATE_FORMAT.format(new Date(Date.UTC(y, m - 1, d)));
  }
  return photo.year?.toString();
}

/** Short caption line for the grid, e.g. "Pontevedra, 14 July 1958". */
export function shortCaption(photo: Pick<Photo, 'location' | 'year' | 'dateTaken'>): string {
  return [photo.location, dateLabel(photo)].filter(Boolean).join(', ');
}

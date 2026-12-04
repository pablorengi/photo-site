import { dateLabel, mediumLabel } from '@/components/PhotoMeta';
import type { Photo } from '@/sanity/queries';

/** The fields PhotoDetails shows: any photo works, with or without its image data. */
export type PhotoDetailFields = Pick<
  Photo,
  | 'location'
  | 'year'
  | 'dateTaken'
  | 'camera'
  | 'medium'
  | 'format'
  | 'filmStock'
  | 'people'
  | 'tags'
>;

/** Location / Date / Camera / Medium / People / Tags, skipping empty rows. */
export function PhotoDetails({
  photo,
  className,
}: {
  photo: PhotoDetailFields;
  className?: string;
}) {
  const people = photo.people
    ?.filter(Boolean)
    .map((person) => person.name)
    .join(', ');
  const tags = photo.tags?.filter(Boolean).join(', ');

  const rows: [string, string | undefined][] = [
    ['Location', photo.location],
    [photo.dateTaken ? 'Date' : 'Year', dateLabel(photo)],
    ['Camera', photo.camera],
    ['Medium', mediumLabel(photo)],
    ['People', people || undefined],
    ['Tags', tags || undefined],
  ];

  return (
    <dl className={['photo-details', className].filter(Boolean).join(' ')}>
      {rows
        .filter((row): row is [string, string] => Boolean(row[1]))
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

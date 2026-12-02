import Link from 'next/link';
import type { CSSProperties } from 'react';

import { shortCaption } from '@/components/PhotoMeta';
import { SanityPicture } from '@/components/SanityPicture';
import { client } from '@/sanity/client';
import { croppedSize } from '@/sanity/image';
import { HOME_QUERY, type HomePhoto, photoSequence, type SiteSettings } from '@/sanity/queries';

type HomeData = {
  settings: SiteSettings | null;
  featured: (HomePhoto | null)[] | null;
  all: HomePhoto[];
  hasAbout: boolean;
};

export default async function Home() {
  const data = await client.fetch<HomeData>(HOME_QUERY);
  const settings = data.settings ?? {};
  const photos = photoSequence(data);
  const title = settings.title ?? settings.siteName ?? 'Photographs';
  const headerPhotos = (settings.headerPhotos ?? []).filter((photo): photo is HomePhoto =>
    Boolean(photo?.slug && photo.image?.asset),
  );

  return (
    <>
      <section className="hero">
        {/* Visually hidden: the page still has a title for screen readers and search. */}
        <h1 className="sr-only">{title}</h1>
        {headerPhotos.length > 0 && (
          <ul className="header-photos">
            {headerPhotos.map((photo) => {
              const size = croppedSize(photo.image);
              // Grow each photo in proportion to its width, so the row shares one height.
              const ratio = size ? size.width / size.height : 1;
              return (
                <li key={photo._id} style={{ '--ratio': ratio } as CSSProperties}>
                  <Link {...homePhotoLink(photo)} className="header-photo">
                    <SanityPicture
                      image={photo.image}
                      alt={photo.image.alt ?? (shortCaption(photo) || photo.title)}
                      width={1200}
                      sizes="(max-width: 640px) 70vw, 30vw"
                      className="header-photo-image"
                      priority
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {settings.heroImage?.asset && (
          <SanityPicture
            image={settings.heroImage}
            alt={settings.heroImage.alt ?? ''}
            width={2400}
            sizes="100vw"
            className="hero-image"
            priority
          />
        )}
        {(settings.byline || settings.intro) && (
          <div className="hero-text">
            {settings.byline && <p className="byline">{settings.byline}</p>}
            {settings.intro && (
              <p className="intro">
                {settings.intro}
                {data.hasAbout && (
                  <>
                    {' '}
                    <Link href="/about" className="text-link">
                      About →
                    </Link>
                  </>
                )}
              </p>
            )}
          </div>
        )}
      </section>

      {/* No visible heading; screen readers still get the section's name. */}
      <section className="series" id="work" aria-label={settings.seriesTitle ?? 'Photographs'}>
        {settings.seriesDescription && (
          <p className="series-description series-intro">{settings.seriesDescription}</p>
        )}

        {photos.length > 0 ? (
          <ul className="photo-grid">
            {photos.map((photo, index) => (
              <li key={photo._id}>
                <Link {...homePhotoLink(photo)} className="photo-tile">
                  <SanityPicture
                    image={photo.image}
                    alt={photo.image.alt ?? photo.title}
                    width={1200}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="photo-tile-image"
                    priority={index < 3}
                  />
                  <span className="photo-tile-caption">
                    {/* Inside a project, photo titles are working names: show the project. */}
                    <span>{photo.project?.title ?? photo.title}</span>
                    {shortCaption(photo) && <span>{shortCaption(photo)}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-state">
            No published photographs yet. Publish a photo in the Studio to see it here.
          </p>
        )}
      </section>
    </>
  );
}

/**
 * Where a home-page photo leads: a photo in a project opens the project on
 * that photo; any other photo opens in the lightbox over the page, which
 * mustn't scroll (scroll={false}).
 */
function homePhotoLink(photo: HomePhoto) {
  return photo.project
    ? { href: `/projects/${photo.project.slug}#${photo.slug}` }
    : { href: `/photos/${photo.slug}`, scroll: false };
}

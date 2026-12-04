import { defineQuery, type PortableTextBlock } from 'next-sanity';

// ---------------------------------------------------------------------------
// Types (hand-written to match the GROQ projections below)
// ---------------------------------------------------------------------------

export type SanityImage = {
  alt?: string;
  hotspot?: { x: number; y: number; height: number; width: number };
  crop?: { top: number; bottom: number; left: number; right: number };
  asset: {
    _id: string;
    metadata?: {
      lqip?: string;
      dimensions?: { width: number; height: number; aspectRatio: number };
    };
  };
};

export type Photo = {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  image: SanityImage;
  year?: number;
  /** "YYYY-MM-DD", when the exact day is known. */
  dateTaken?: string;
  camera?: string;
  medium?: 'film' | 'digital';
  format?: '35mm' | '120';
  filmStock?: string;
  location?: string;
  people?: { _id: string; name: string }[];
  tags?: string[];
};

export type ProjectSummary = {
  _id: string;
  title: string;
  slug: string;
  year?: string;
  /** The cover image, or the first photo's image if none is set. */
  cover?: SanityImage | null;
};

export type Project = ProjectSummary & {
  description?: string;
  photos: (Photo | null)[] | null;
};

/** A home-grid photo, with the project it belongs to (the newest, if several). */
export type HomePhoto = Photo & {
  project?: { title: string; slug: string } | null;
};

export type SocialLink = { _key: string; label: string; url: string };

export type SiteSettings = {
  siteName?: string;
  title?: string;
  byline?: string;
  intro?: string;
  seriesTitle?: string;
  seriesDescription?: string;
  heroImage?: SanityImage;
  headerPhotos?: (HomePhoto | null)[] | null;
  email?: string;
  socialLinks?: SocialLink[];
};

export type Page = {
  _id: string;
  title: string;
  slug: string;
  image?: SanityImage;
  body?: PortableTextBlock[];
};

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

const IMAGE = /* groq */ `{
  alt, hotspot, crop,
  asset->{ _id, metadata { lqip, dimensions { width, height, aspectRatio } } }
}`;

const PHOTO_FIELDS = /* groq */ `
  _id, title, "slug": slug.current, description,
  year, dateTaken, camera, medium, format, filmStock, location, tags,
  image ${IMAGE},
  people[]->{ _id, name }
`;

const PHOTO = /* groq */ `{${PHOTO_FIELDS}}`;

const ALL_PHOTOS = /* groq */ `*[_type == "photo" && defined(slug.current) && defined(image.asset)]
  | order(coalesce(publishedAt, _createdAt) desc)`;

const PROJECT_SUMMARY = /* groq */ `{
  _id, title, "slug": slug.current, year,
  "cover": coalesce(coverImage, photos[0]->image)${IMAGE}
}`;

const ALL_PROJECTS = /* groq */ `*[_type == "project" && defined(slug.current)]
  | order(year desc, _createdAt desc)`;

const SETTINGS = /* groq */ `*[_type == "siteSettings" && _id == "siteSettings"][0]`;

/** Header/footer data: settings plus which pages exist, for the nav. */
export const LAYOUT_QUERY = defineQuery(`{
  "settings": ${SETTINGS}{ siteName, email, socialLinks },
  "pageSlugs": *[_type == "page" && defined(slug.current)].slug.current
}`);

/**
 * The ordered list of photos shown on the home page: the featured photos if
 * any are set, otherwise every photo, newest first.
 */
export const SEQUENCE_QUERY = defineQuery(`{
  "featured": ${SETTINGS}.featuredPhotos[]->${PHOTO},
  "all": ${ALL_PHOTOS}${PHOTO}
}`);

/** A photo plus the newest project that includes it, so the home grid can link there. */
const HOME_PHOTO = /* groq */ `{${PHOTO_FIELDS},
  "project": *[_type == "project" && defined(slug.current) && references(^._id)]
    | order(year desc, _createdAt desc)[0]{ title, "slug": slug.current }
}`;

export const HOME_QUERY = defineQuery(`{
  "settings": ${SETTINGS}{
    siteName, title, byline, intro, seriesTitle, seriesDescription,
    heroImage ${IMAGE},
    "headerPhotos": headerPhotos[]->${HOME_PHOTO}
  },
  "featured": ${SETTINGS}.featuredPhotos[]->${HOME_PHOTO},
  "all": ${ALL_PHOTOS}${HOME_PHOTO},
  "hasAbout": count(*[_type == "page" && slug.current == "about"]) > 0
}`);

/**
 * Projects in display order: the order set in site settings if any,
 * otherwise every project, newest first.
 */
export const PROJECTS_QUERY = defineQuery(`{
  "ordered": ${SETTINGS}.projects[]->${PROJECT_SUMMARY},
  "all": ${ALL_PROJECTS}${PROJECT_SUMMARY}
}`);

export const PROJECT_QUERY = defineQuery(`
  *[_type == "project" && slug.current == $slug][0]{
    _id, title, "slug": slug.current, year, description,
    "cover": coalesce(coverImage, photos[0]->image)${IMAGE},
    photos[]->${PHOTO}
  }
`);

export const PROJECT_SLUGS_QUERY = defineQuery(`${ALL_PROJECTS}.slug.current`);

export const PHOTO_SLUGS_QUERY = defineQuery(`${ALL_PHOTOS}.slug.current`);

export const PAGE_QUERY = defineQuery(`{
  "page": *[_type == "page" && slug.current == $slug][0]{
    _id, title, "slug": slug.current, body, image ${IMAGE}
  },
  "settings": ${SETTINGS}{ siteName, email, socialLinks }
}`);

export const PAGE_SLUGS_QUERY = defineQuery(
  `*[_type == "page" && defined(slug.current)].slug.current`,
);

/** Featured photos if set (dropping unpublished/deleted refs), else all photos. */
export function photoSequence<T extends Photo>(data: {
  featured?: (T | null)[] | null;
  all: T[];
}): T[] {
  const featured = (data.featured ?? []).filter((photo): photo is T =>
    Boolean(photo?.slug && photo.image?.asset),
  );
  return featured.length > 0 ? featured : data.all;
}

/** Projects in the order set in site settings (dropping broken refs), else all projects. */
export function projectSequence(data: {
  ordered?: (ProjectSummary | null)[] | null;
  all: ProjectSummary[];
}): ProjectSummary[] {
  const ordered = (data.ordered ?? []).filter((project): project is ProjectSummary =>
    Boolean(project?.slug),
  );
  return ordered.length > 0 ? ordered : data.all;
}

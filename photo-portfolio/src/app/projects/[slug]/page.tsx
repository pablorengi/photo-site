import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { PhotoDetails } from '@/components/PhotoDetails';
import { shortCaption } from '@/components/PhotoMeta';
import { SanityPicture } from '@/components/SanityPicture';
import { urlFor } from '@/sanity/image';
import { getProjectSlugs, loadProject, projectHref } from '@/sanity/projects';

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  const slugs = await getProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await loadProject(slug);
  if (!result) return {};
  const { project } = result;
  return {
    title: project.title,
    description: project.description,
    openGraph: project.cover?.asset
      ? { images: [{ url: urlFor(project.cover).width(1200).auto('format').url() }] }
      : undefined,
  };
}

/**
 * A project as a photo essay: the introduction, then each photo in order at
 * full width with its details, then links to the neighbouring projects.
 * Photo titles aren't shown: within a project they're working names
 * (often just the export filename), so each photo is captioned by its
 * details alone.
 */
export default async function ProjectPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await loadProject(slug);
  if (!result) notFound();
  const { project, photos, prev, next } = result;

  return (
    <article className="project">
      <div className="project-bar">
        <Link href="/projects" className="text-link">
          ← All projects
        </Link>
        <span>
          {photos.length} {photos.length === 1 ? 'photograph' : 'photographs'}
        </span>
      </div>

      <header className="project-header">
        <h1 className="display">{project.title}</h1>
        {(project.year || project.description) && (
          <div className="project-intro">
            {project.year && <p className="project-year">{project.year}</p>}
            {project.description && <p className="project-description">{project.description}</p>}
          </div>
        )}
      </header>

      {photos.length > 0 ? (
        <ol className="project-photos">
          {photos.map((photo, index) => (
            <li key={photo._id}>
              <figure className="project-photo">
                <SanityPicture
                  image={photo.image}
                  alt={photo.image.alt ?? photoAlt(shortCaption(photo))}
                  width={2400}
                  sizes="(max-width: 1600px) 100vw, 1600px"
                  className="project-photo-image"
                  priority={index === 0}
                />
                <figcaption className="project-photo-caption">
                  <PhotoDetails photo={photo} />
                  {photo.description && (
                    <p className="project-photo-description">{photo.description}</p>
                  )}
                </figcaption>
              </figure>
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty-state">This project has no published photographs yet.</p>
      )}

      {(prev || next) && (
        <nav className="photo-view-pager project-pager" aria-label="Projects">
          {prev ? <Link href={projectHref(prev)}>← {prev.title}</Link> : <span />}
          {next ? <Link href={projectHref(next)}>{next.title} →</Link> : <span />}
        </nav>
      )}
    </article>
  );
}

/** Fallback alt text when the image has none, e.g. "Photograph, Pontevedra, 1959". */
function photoAlt(caption: string): string {
  return caption ? `Photograph, ${caption}` : 'Photograph';
}

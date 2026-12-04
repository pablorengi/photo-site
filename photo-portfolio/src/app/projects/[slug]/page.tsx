import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { shortCaption } from '@/components/PhotoMeta';
import { type CarouselSlide, ProjectCarousel } from '@/components/ProjectCarousel';
import { croppedSize, urlFor } from '@/sanity/image';
import { getProjectSlugs, loadProject, projectHref } from '@/sanity/projects';
import type { Photo } from '@/sanity/queries';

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
 * A project: the introduction, then its photos in a carousel (with a
 * full-screen zoom view), then links to the neighbouring projects.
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
        <h3 className="display">{project.title}</h3>
        {(project.year || project.description) && (
          <div className="project-intro">
            {project.year && <p className="project-year">{project.year}</p>}
            {project.description && <p className="project-description">{project.description}</p>}
          </div>
        )}
      </header>

      {photos.length > 0 ? (
        <ProjectCarousel title={project.title} slides={photos.map(toSlide)} />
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

/**
 * What the carousel needs for one photo. Built here on the server, so the
 * Sanity client stays out of the browser bundle.
 */
function toSlide(photo: Photo): CarouselSlide {
  const size = croppedSize(photo.image) ?? { width: 3000, height: 2000 };
  return {
    id: photo.slug,
    src: urlFor(photo.image).url(),
    alt: photo.image.alt ?? photoAlt(shortCaption(photo)),
    width: size.width,
    height: size.height,
    lqip: photo.image.asset.metadata?.lqip,
    details: {
      location: photo.location,
      year: photo.year,
      dateTaken: photo.dateTaken,
      camera: photo.camera,
      medium: photo.medium,
      format: photo.format,
      filmStock: photo.filmStock,
      people: photo.people,
      tags: photo.tags,
    },
    description: photo.description,
  };
}

/** Fallback alt text when the image has none, e.g. "Photograph, Pontevedra, 1959". */
function photoAlt(caption: string): string {
  return caption ? `Photograph, ${caption}` : 'Photograph';
}

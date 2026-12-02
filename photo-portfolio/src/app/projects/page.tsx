import type { Metadata } from 'next';
import Link from 'next/link';

import { SanityPicture } from '@/components/SanityPicture';
import { getProjects, projectHref } from '@/sanity/projects';

export const metadata: Metadata = { title: 'Projects' };

/** Cover crops share one ratio so the grid's rows line up. */
const COVER_RATIO = 3 / 2;

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <section className="projects" aria-labelledby="projects-title">
      {/* Visually hidden: the header nav already says where you are. */}
      <h1 className="sr-only" id="projects-title">
        Projects
      </h1>

      {projects.length > 0 ? (
        <ul className="project-grid">
          {projects.map((project, index) => (
            <li key={project._id}>
              <Link href={projectHref(project)} className="project-tile">
                {project.cover?.asset ? (
                  <SanityPicture
                    image={project.cover}
                    alt={project.cover.alt ?? ''}
                    width={1200}
                    aspectRatio={COVER_RATIO}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="project-tile-image"
                    priority={index < 3}
                  />
                ) : (
                  <span className="project-tile-image project-tile-image--empty" />
                )}
                <span className="project-tile-caption">
                  <span className="project-tile-title">{project.title}</span>
                  {project.year && <span>{project.year}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-state">
          No published projects yet. Publish a project in the Studio to see it here.
        </p>
      )}
    </section>
  );
}

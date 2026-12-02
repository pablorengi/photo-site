import { client } from '@/sanity/client';
import {
  type Photo,
  PROJECT_QUERY,
  PROJECT_SLUGS_QUERY,
  PROJECTS_QUERY,
  type Project,
  type ProjectSummary,
  projectSequence,
} from '@/sanity/queries';

type ProjectsData = { ordered: (ProjectSummary | null)[] | null; all: ProjectSummary[] };

export type LoadedProject = {
  project: Project;
  /** The project's photos, dropping unpublished or deleted ones. */
  photos: Photo[];
  prev?: ProjectSummary;
  next?: ProjectSummary;
};

export async function getProjects(): Promise<ProjectSummary[]> {
  return projectSequence(await client.fetch<ProjectsData>(PROJECTS_QUERY));
}

export async function getProjectSlugs(): Promise<string[]> {
  return client.fetch<string[]>(PROJECT_SLUGS_QUERY);
}

/**
 * The project plus its neighbours on the projects page. A project left out of
 * the order set in site settings falls back to the order of all projects.
 */
export async function loadProject(slug: string): Promise<LoadedProject | null> {
  const [project, data] = await Promise.all([
    client.fetch<Project | null>(PROJECT_QUERY, { slug }),
    client.fetch<ProjectsData>(PROJECTS_QUERY),
  ]);
  if (!project) return null;

  let sequence = projectSequence(data);
  if (!sequence.some((item) => item.slug === slug)) sequence = data.all;
  const index = sequence.findIndex((item) => item.slug === slug);

  const photos = (project.photos ?? []).filter((photo): photo is Photo =>
    Boolean(photo?.slug && photo.image?.asset),
  );

  return {
    project,
    photos,
    prev: index > 0 ? sequence[index - 1] : undefined,
    next: index >= 0 ? sequence[index + 1] : undefined,
  };
}

export const projectHref = (project: Pick<ProjectSummary, 'slug'>) => `/projects/${project.slug}`;

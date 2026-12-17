import { getCollection, type CollectionEntry } from 'astro:content';
import { projects, type ProjectId } from './projects';

export type Release = CollectionEntry<'releases'>;

/** Compares "2.4.3" and "2.4" numerically, part by part. */
function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** Releases of one project (or all), newest first. */
export async function getReleases(project?: ProjectId): Promise<Release[]> {
  const all = await getCollection('releases', (r) => !project || r.data.project === project);
  return all.sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || compareVersions(b.data.version, a.data.version),
  );
}

export async function getLatestRelease(project: ProjectId): Promise<Release> {
  const [latest] = await getReleases(project);
  if (!latest) throw new Error(`No releases for ${project}`);
  return latest;
}

export function releaseTitle(r: Release): string {
  return r.data.title ?? `${projects[r.data.project].shortName} ${r.data.version}`;
}

export function npmVersionUrl(r: Release): string | undefined {
  const pkg = projects[r.data.project].npmPackage;
  if (!pkg) return undefined;
  const version = r.data.npmVersion ?? (r.data.version.split('.').length === 3 ? r.data.version : undefined);
  return version && `https://www.npmjs.com/package/${pkg}/v/${version}`;
}

export function releaseAnchor(r: Release): string {
  return `${r.data.project}-${r.data.version.replaceAll('.', '-')}`;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (d: Date) => dateFormat.format(d);
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

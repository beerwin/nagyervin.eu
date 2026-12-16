export type ProjectId = 'njdesktop' | 'ne-chunk-uploader';

export interface Link {
  label: string;
  href: string;
}

export interface Project {
  id: ProjectId;
  name: string;
  /** Name used before a version number, e.g. "NjDesktop 2.4.3". */
  shortName: string;
  /** Page path on this site. */
  path: string;
  tagline: string;
  npmPackage: string;
  links: Link[];
}

export const projects: Record<ProjectId, Project> = {
  njdesktop: {
    id: 'njdesktop',
    name: 'NjDesktop 2',
    shortName: 'NjDesktop',
    path: '/njdesktop.html',
    tagline: 'A JavaScript desktop environment for modern browsers: windows, menus, toolbars, icon lists, list views and themes.',
    npmPackage: 'njdesktop',
    links: [
      { label: 'Live demo', href: 'https://njdesktop.nagyervin.eu' },
      { label: 'Documentation', href: 'https://github.com/beerwin/njdesktop2/blob/master/docs/index.md' },
      { label: 'GitHub', href: 'https://github.com/beerwin/njdesktop2' },
      { label: 'npm', href: 'https://www.npmjs.com/package/njdesktop' },
    ],
  },
  'ne-chunk-uploader': {
    id: 'ne-chunk-uploader',
    name: 'NE-Chunk-Uploader',
    shortName: 'NE-Chunk-Uploader',
    path: '/ne-chunk-uploader.html',
    tagline: 'A headless chunked file uploader: no UI, just events, so it fits any framework, or Node.js.',
    npmPackage: 'ne-chunk-uploader',
    links: [
      { label: 'Documentation', href: 'https://github.com/beerwin/ne-chunk-uploader/blob/master/README.md' },
      { label: 'GitHub', href: 'https://github.com/beerwin/ne-chunk-uploader' },
      { label: 'npm', href: 'https://www.npmjs.com/package/ne-chunk-uploader' },
    ],
  },
};

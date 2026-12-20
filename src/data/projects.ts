export type ProjectId = 'njdesktop' | 'ne-chunk-uploader' | 'hotseat';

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
  /** npm package name, for the libraries on npm; release notes then link to their npm version. */
  npmPackage?: string;
  /** The one command shown under the title, and what it does (for screen readers). */
  install: string;
  installLabel: string;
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
    install: 'npm install njdesktop',
    installLabel: 'Install with npm',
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
    install: 'npm install ne-chunk-uploader',
    installLabel: 'Install with npm',
    links: [
      { label: 'Documentation', href: 'https://github.com/beerwin/ne-chunk-uploader/blob/master/README.md' },
      { label: 'GitHub', href: 'https://github.com/beerwin/ne-chunk-uploader' },
      { label: 'npm', href: 'https://www.npmjs.com/package/ne-chunk-uploader' },
    ],
  },
  hotseat: {
    id: 'hotseat',
    name: 'Hotseat',
    shortName: 'Hotseat',
    path: '/hotseat.html',
    tagline:
      'A local proxy that picks the right local model for each request, loads it in llama.cpp and forwards the request. It speaks the OpenAI and Anthropic APIs.',
    install: 'git clone https://github.com/beerwin/hotseat',
    installLabel: 'Get the source with git',
    links: [
      { label: 'GitHub', href: 'https://github.com/beerwin/hotseat' },
      { label: 'Documentation', href: 'https://github.com/beerwin/hotseat/blob/main/README.md' },
      { label: 'Build log', href: '/local-model-harness.html' },
    ],
  },
};

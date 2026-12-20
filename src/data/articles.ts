import type { NavSection } from '../components/Sidebar.astro';

export interface Article {
  /** File name of the page, without ".html"; the body lives in src/articles/<slug>.astro. */
  slug: string;
  title: string;
  /** Small label above the title. */
  kind: string;
  date: Date;
  /** Meta description, and the summary on cards. */
  description: string;
  /** Short facts shown as chips under the title. */
  facts: string[];
  /** The big number on the article's card. */
  highlight: { value: string; label: string };
  /** The article's h2 anchors, for the sidebar. */
  sections: NavSection[];
}

const articles: Article[] = [
  {
    slug: 'local-model-harness',
    title: 'Building Hotseat, a harness for local models on a 2015 workstation',
    kind: 'Build log',
    date: new Date('2026-12-17'),
    description:
      'In nine days I built Hotseat, a harness that lets a decade-old workstation run seven local language models and two image models behind one address.',
    facts: ['Python · FastAPI · PySide6', 'llama.cpp · ik_llama.cpp · stable-diffusion.cpp', 'Windows 10 and WSL'],
    highlight: { value: '7 + 2', label: 'language and image models behind one address' },
    sections: [
      { label: 'Why a harness', id: 'why-a-harness' },
      { label: 'Ollama and LM Studio', id: 'compared' },
      { label: 'The machine', id: 'the-machine' },
      { label: 'The routing proxy', id: 'the-core' },
      { label: 'The desktop client', id: 'desktop-client' },
      { label: 'Settings', id: 'settings' },
      { label: 'Pictures', id: 'pictures' },
      { label: 'How fast it is', id: 'how-fast' },
      { label: 'Lessons', id: 'lessons' },
    ],
  },
  {
    slug: 'the-bare-rig',
    title: 'The Bare Rig',
    kind: 'Build log',
    date: new Date('2026-09-15'),
    description:
      'Local language models and a coding agent on a 2015 workstation with an 8 GB Quadro M4000: llama.cpp run directly, context tuned against VRAM, and Nanocoder as the agent harness.',
    facts: ['Windows 10 22H2 (Windows 11 could also work, not tested)', 'llama.cpp b10976', 'Nanocoder v1.30.0'],
    highlight: { value: '8 GB', label: 'of VRAM on a 2015 Quadro M4000, running three local models' },
    sections: [
      { label: 'The hardware', id: 'hardware' },
      { label: 'Installing llama.cpp', id: 'installing-llama-cpp' },
      { label: 'Three models', id: 'three-models' },
      { label: 'Tuning context', id: 'tuning-context' },
      { label: 'Prompt processing', id: 'prompt-processing' },
      { label: 'Nanocoder', id: 'nanocoder' },
      { label: 'Using it', id: 'using-it' },
      { label: 'Flag reference', id: 'flag-reference' },
      { label: 'The scripts', id: 'the-scripts' },
    ],
  },
];

/** All articles, newest first. */
export function getArticles(): Article[] {
  return [...articles].sort((a, b) => b.date.getTime() - a.date.getTime());
}

export const articlePath = (a: Article) => `/${a.slug}.html`;

// Reading time from the article source: tags, code and frontmatter left out.
const sources = import.meta.glob<string>('../articles/*.astro', { query: '?raw', import: 'default', eager: true });
export function readingMinutes(a: Article): number {
  const src = sources[`../articles/${a.slug}.astro`] ?? '';
  const text = src
    .replace(/^---[\s\S]*?---/, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{[^}]*\}/g, ' ');
  const words = text.split(/\s+/).filter((w) => /\w/.test(w)).length;
  return Math.max(1, Math.round(words / 220));
}

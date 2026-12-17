import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * One Markdown file per release, in src/content/releases/<project>/<version>.md.
 * The body is the list of changes; the frontmatter carries the metadata.
 */
const releases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/releases' }),
  schema: z.object({
    project: z.enum(['njdesktop', 'ne-chunk-uploader', 'hotseat']),
    version: z.string(),
    /** Heading override, e.g. "NjDesktop 2 released". Defaults to "<project name> <version>". */
    title: z.string().optional(),
    date: z.coerce.date(),
    /** Exact npm version to link to (the site writes 2.4, npm has 2.4.0). */
    npmVersion: z.string().optional(),
    security: z.boolean().default(false),
  }),
});

export const collections = { releases };

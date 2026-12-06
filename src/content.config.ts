import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    author: z.string().default('Hieu Nguyen'),
    language: z.enum(['en', 'vi']).default('en'),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    image: z.string().optional(),
    draft: z.boolean().default(false),
    slug: z.string().optional(),
  }),
});

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    client: z.string(),
    summary: z.string(),
    role: z.string(),
    period: z.string(),
    status: z.string(),
    url: z.string().optional(),
    cover: z.string().optional(),
    coverMobile: z.string().optional(),
    stack: z.array(z.string()),
    facts: z.array(z.object({ value: z.string(), label: z.string() })),
    preview: z.enum(['judge', 'rag', 'speaking', 'voice', 'extension', 'desktop', 'aiops', 'report']),
    /** Which of the 3 key services this case proves (docs/services-brief.md): web = Chẩn đoán & nâng cấp website,
     *  tools = Phần mềm & công cụ theo yêu cầu, ai = AI Agent cho doanh nghiệp. */
    service: z.enum(['web', 'tools', 'ai']).optional(),
    /** true when the client's real UI can't be shown: the preview is a re-imagined mock. */
    mock: z.boolean().default(false),
    /** Caption under the preview on the case page, when the default (client mock / real screenshots below) does not fit. */
    previewNote: z.string().optional(),
    /** Card summary on /projects and the home page: the problem, what was built, the measured result. */
    prb: z.object({ problem: z.string(), built: z.string(), result: z.string() }),
    /** A real client quote, only when the client agreed. No quote means no block: never invent one. */
    quote: z.object({ text: z.string(), by: z.string() }).optional(),
    order: z.number(),
    featured: z.boolean().default(false),
  }),
});

// English case studies: src/content/work-en/<same id>.md. Only the translatable fields live there; the rest
// (stack, preview, service, order, url, covers…) comes from the Vietnamese entry, so the two cannot drift.
const workEn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work-en' }),
  schema: z.object({
    title: z.string(),
    client: z.string(),
    summary: z.string(),
    role: z.string(),
    period: z.string(),
    status: z.string(),
    facts: z.array(z.object({ value: z.string(), label: z.string() })),
    previewNote: z.string().optional(),
    prb: z.object({ problem: z.string(), built: z.string(), result: z.string() }),
    quote: z.object({ text: z.string(), by: z.string() }).optional(),
  }),
});

export const collections = { blog, work, workEn };

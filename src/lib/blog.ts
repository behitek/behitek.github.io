import { getCollection, type CollectionEntry } from 'astro:content';
import { estimateReadingMinutes, lp, type Lang } from '../i18n';

export type BlogEntry = CollectionEntry<'blog'>;

export function postSlug(entry: BlogEntry): string {
  return entry.data.slug?.trim() || entry.id.replace(/\.mdx?$/, '');
}

export function postCanonicalPath(entry: BlogEntry): string {
  const slug = postSlug(entry);
  return lp(entry.data.language, `/blog/${slug}/`);
}

export async function getAllPosts(): Promise<BlogEntry[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export interface PostSummary {
  slug: string;
  title: string;
  description: string;
  date: Date;
  category: string;
  tags: string[];
  language: Lang;
  url: string;
  minutes: number;
  image?: string;
}

export function toPostSummary(entry: BlogEntry): PostSummary {
  return {
    slug: postSlug(entry),
    title: entry.data.title,
    description: entry.data.description,
    date: entry.data.date,
    category: entry.data.category,
    tags: entry.data.tags,
    language: entry.data.language,
    url: postCanonicalPath(entry),
    minutes: estimateReadingMinutes(entry.body),
    image: entry.data.image,
  };
}

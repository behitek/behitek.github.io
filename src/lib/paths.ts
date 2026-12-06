// getStaticPaths bodies shared by the vi (src/pages) and en (src/pages/en) wrappers of the dynamic views.
import { getCollection } from 'astro:content';
import type { Lang } from '../i18n';
import { getWork } from './work';

export async function projectPaths(lang: Lang) {
  const work = await getWork(lang);
  return work.map((w, i) => ({ params: { slug: w.id }, props: { w, next: work[(i + 1) % work.length] } }));
}

/** Posts are not translated: each renders under both locales' chrome, with canonical on its own language's URL. */
export async function postPaths() {
  const posts = (await getCollection('blog', (p) => !p.data.draft)).sort((a, b) => +b.data.date - +a.data.date);
  return posts.map((post, i) => ({ params: { slug: post.id }, props: { post, newer: posts[i - 1], older: posts[i + 1] } }));
}

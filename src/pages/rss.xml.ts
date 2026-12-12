import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getAllPosts, postCanonicalPath } from '../lib/blog';
import { UI } from '../i18n';

export async function GET(context: APIContext) {
  const posts = await getAllPosts();
  return rss({
    title: 'behitek.com | Hieu Nguyen',
    description: UI.en.siteDesc,
    site: context.site || 'https://behitek.com',
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: postCanonicalPath(post),
      categories: [post.data.category, ...post.data.tags],
    })),
  });
}

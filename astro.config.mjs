import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkDirective from 'remark-directive';
import { visit } from 'unist-util-visit';
import { h } from 'hastscript';
import { existsSync, readdirSync, readFileSync, renameSync, rmdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Blog posts are not translated; each renders at /blog/x and /en/blog/x, canonical on the one matching its
// `language` (default 'en', as in src/content.config.ts). Only the canonical copy goes in the sitemap.
const nonCanonicalPosts = new Set(
  readdirSync('./src/content/blog')
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => {
      const src = readFileSync(`./src/content/blog/${f}`, 'utf8');
      const fm = src.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
      const slug = fm.match(/^slug:\s*["']?([^"'\n]+)/m)?.[1] ?? f.replace(/\.mdx?$/, '');
      const lang = fm.match(/^language:\s*["']?(vi|en)/m)?.[1] ?? 'en';
      return lang === 'vi' ? `/en/blog/${slug}/` : `/blog/${slug}/`;
    }),
);

// :::tip / :::warning / :::info admonitions, kept from the old site's posts.
function remarkAdmonitions() {
  // Only container directives (:::note … :::) are admonitions. Inline ":name" and "::name" are almost always
  // ordinary text (times like 06:30, ratios like 80:20), so they are turned back into text.
  const toText = (node) => {
    const label = (node.children || []).map((c) => c.value ?? '').join('');
    const prefix = node.type === 'leafDirective' ? '::' : ':';
    return { type: 'text', value: `${prefix}${node.name}${label ? `[${label}]` : ''}` };
  };
  return (tree) => {
    visit(tree, (node, index, parent) => {
      if ((node.type === 'textDirective' || node.type === 'leafDirective') && parent && index != null) {
        parent.children[index] = toText(node);
        return;
      }
      if (node.type === 'containerDirective') {
        const data = node.data || (node.data = {});
        data.hName = 'div';
        data.hProperties = h('div', { class: `admonition admonition-${node.name}` }).properties;
      }
    });
  };
}

// Astro only emits the root 404 as 404.html; /en/404 comes out as en/404/index.html. Workers static assets serve the
// nearest 404.html up the path, so move it to en/404.html for English not-found pages.
const enNotFound = {
  name: 'en-404',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const out = fileURLToPath(dir);
      const from = `${out}en/404/index.html`;
      if (!existsSync(from)) return;
      renameSync(from, `${out}en/404.html`);
      rmdirSync(`${out}en/404`);
    },
  },
};

export default defineConfig({
  site: 'https://behitek.com',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [
    mdx(),
    enNotFound,
    sitemap({
      filter: (p) => !p.includes('/404') && !nonCanonicalPosts.has(new URL(p).pathname),
      i18n: { defaultLocale: 'vi', locales: { vi: 'vi', en: 'en' } },
    }),
  ],
  markdown: {
    remarkPlugins: [remarkDirective, remarkAdmonitions],
    shikiConfig: { theme: 'github-dark-default', wrap: false },
  },
});

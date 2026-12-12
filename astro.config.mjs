import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkDirective from 'remark-directive';
import { visit } from 'unist-util-visit';
import { h } from 'hastscript';
import { existsSync, readdirSync, readFileSync, renameSync, rmdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Each blog post has a native language (`en` default, or `vi`).
// Canonical EN posts live at /blog/<slug>/; canonical VI posts live at /vi/blog/<slug>/.
// Both paths render so users switching locale don't hit 404, but only the canonical URL enters sitemap.xml.
const nonCanonicalPosts = new Set();
if (existsSync('./src/content/blog')) {
  for (const f of readdirSync('./src/content/blog')) {
    if (!/\.mdx?$/.test(f)) continue;
    const src = readFileSync(`./src/content/blog/${f}`, 'utf8');
    const fm = src.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    const slug = fm.match(/^slug:\s*["']?([^"'\n]+)/m)?.[1]?.trim() ?? f.replace(/\.mdx?$/, '');
    const lang = fm.match(/^language:\s*["']?(vi|en)/m)?.[1] ?? 'en';
    nonCanonicalPosts.add(lang === 'vi' ? `/blog/${slug}/` : `/vi/blog/${slug}/`);
  }
}

// Preserve :::tip / :::warning / :::info / :::note admonitions used in migrated posts.
function remarkAdmonitions() {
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

// Move /vi/404/index.html -> /vi/404.html so Cloudflare Workers static assets serves localized 404s.
const viNotFound = {
  name: 'vi-404',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const out = fileURLToPath(dir);
      const from = `${out}vi/404/index.html`;
      if (!existsSync(from)) return;
      renameSync(from, `${out}vi/404.html`);
      try {
        rmdirSync(`${out}vi/404`);
      } catch {
        // ignore if not empty
      }
    },
  },
};

export default defineConfig({
  site: 'https://behitek.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    mdx(),
    viNotFound,
    sitemap({
      filter: (p) => {
        const pathname = new URL(p).pathname;
        return !pathname.includes('/404') && !pathname.startsWith('/admin') && !nonCanonicalPosts.has(pathname);
      },
      i18n: { defaultLocale: 'en', locales: { en: 'en', vi: 'vi' } },
    }),
  ],
  markdown: {
    remarkPlugins: [remarkDirective, remarkAdmonitions],
    shikiConfig: {
      themes: {
        dark: 'github-dark-default',
        light: 'github-light-default',
      },
      wrap: false,
    },
  },
});

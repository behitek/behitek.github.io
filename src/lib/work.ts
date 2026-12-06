import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n';

export type Work = {
  id: string;
  data: CollectionEntry<'work'>['data'];
  /** The entry whose body is rendered: the English one for 'en'. */
  entry: CollectionEntry<'work'> | CollectionEntry<'workEn'>;
};

/** Case studies in the given locale, sorted by `order`. English text overlays the Vietnamese entry's fields. */
export async function getWork(lang: Lang): Promise<Work[]> {
  const vi = (await getCollection('work')).sort((a, b) => a.data.order - b.data.order);
  if (lang === 'vi') return vi.map((w) => ({ id: w.id, data: w.data, entry: w }));
  const en = new Map((await getCollection('workEn')).map((e) => [e.id, e]));
  return vi.map((w) => {
    const e = en.get(w.id);
    if (!e) throw new Error(`Missing English case study: src/content/work-en/${w.id}.md`);
    return { id: w.id, data: { ...w.data, ...e.data }, entry: e };
  });
}

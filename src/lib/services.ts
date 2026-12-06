// The three key services (docs/services-brief.md), shared by pages that group work by service.
import type { Lang } from '../i18n';

export type ServiceId = 'web' | 'tools' | 'ai';
export type Service = { id: ServiceId; title: string; promise: string; anchor: string };

const TEXT: Record<Lang, Record<ServiceId, { title: string; promise: string }>> = {
  vi: {
    web: {
      title: 'Chẩn đoán & nâng cấp website',
      promise: 'Website nhanh hơn, dễ tìm thấy hơn, và khách liên hệ được ngay.',
    },
    tools: {
      title: 'Phần mềm & công cụ theo yêu cầu',
      promise: 'Việc nhân viên đang làm tay mỗi ngày, làm thành công cụ.',
    },
    ai: {
      title: 'AI Agent cho doanh nghiệp',
      promise: 'AI làm việc cần đọc hiểu và đánh giá, có rào chắn và có số đo.',
    },
  },
  en: {
    web: {
      title: 'Website diagnosis & upgrade',
      promise: 'A website that loads faster, is easier to find, and lets customers reach you straight away.',
    },
    tools: {
      title: 'Custom software & tools',
      promise: 'The work your staff do by hand every day, turned into a tool.',
    },
    ai: {
      title: 'AI agents for business',
      promise: 'AI for work that takes reading and judgement, with guardrails and measured results.',
    },
  },
};

const IDS: ServiceId[] = ['web', 'tools', 'ai'];

/** Anchors are locale-neutral ('/#services-web'); localize them with lp(). */
export const services = (lang: Lang): Service[] => IDS.map((id) => ({ id, anchor: `/#services-${id}`, ...TEXT[lang][id] }));

/** Fallback while a case study has no `service` field yet. */
const FALLBACK: Record<string, ServiceId> = {
  luyencode: 'web',
  tikup: 'tools',
  tichsan: 'tools',
  'tik-scrape': 'tools',
  'luyencode-ai': 'ai',
  nexusai: 'ai',
  linguistai: 'ai',
  kiki: 'ai',
};

export const serviceOf = (id: string, declared?: ServiceId): ServiceId => declared ?? FALLBACK[id] ?? 'tools';

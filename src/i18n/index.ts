export type Lang = 'en' | 'vi';

export const DEFAULT_LANG: Lang = 'en';

export function lp(lang: Lang, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (lang === 'en') return clean;
  if (clean === '/') return '/vi/';
  return `/vi${clean}`;
}

export function switchLangPath(currentPath: string, targetLang: Lang): string {
  let base = currentPath || '/';
  if (base === '/vi' || base === '/vi/') base = '/';
  else if (base.startsWith('/vi/')) base = base.slice(3);
  return lp(targetLang, base);
}

export function formatDate(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function estimateReadingMinutes(body: string | undefined): number {
  if (!body) return 4;
  const words = body.trim().split(/\s+/).length;
  return Math.max(2, Math.round(words / 210));
}

export const UI = {
  en: {
    siteTitle: 'Hieu Nguyen (behitek) | AI Engineering Leader & Applied AI Engineer',
    siteDesc:
      'Personal portfolio and technical blog of Hieu Nguyen (behitek), AI Engineering Leader with 8+ years shipping production NLP, Speech, RAG, Document Intelligence, and Agentic AI systems.',
    nav: {
      home: 'Home',
      about: 'Experience',
      blog: 'Blog',
      chat: 'Live Chat',
      jumpPlaceholder: 'Jump / Search…',
    },
    hero: {
      chip: 'AI ENGINEERING LEADER · HANOI · 8+ YRS PROD AI',
      titleStart: 'Architecting',
      titleAccent: 'production AI',
      titleEnd: 'that survives real traffic.',
      sub: 'Hieu Nguyen (behitek). MSc Information Science (JAIST, Japan). Over 8+ years taking AI from research to production, from Speech & NLP at Zalo/VNG to enterprise RAG, Document Intelligence, and Agentic AI at VMO Holdings.',
      ctaChat: 'Chat with Hieu',
      ctaBlog: 'Read Engineering Notes',
      ctaExp: 'Experience & Skills',
      bpHeader: 'SYSTEM_SPEC // PRODUCTION_AI_LIFECYCLE',
      bpHint: 'SELECT NODE',
    },
    stats: [
      { value: '8+ yrs', label: 'Production AI & NLP' },
      { value: '34,000+', label: 'Users on Luyện Code' },
      { value: '#1', label: 'ALQAC Legal Retrieval' },
      { value: 'MSc', label: 'JAIST Japan · Honors' },
    ],
    sections: {
      careerKicker: '01 // CAREER TELEMETRY',
      careerTitle: 'Experience Highlights',
      careerBadge: 'HIGH-LEVEL OVERVIEW',
      careerMore: 'Full experience & skills →',
      discussStrong: 'Want to discuss more?',
      discussText:
        'I keep this page focused on the big picture. Happy to walk through architecture decisions, trade-offs, and past systems in a conversation or interview.',
      discussCta: 'Chat with me →',
      blogKicker: '02 // KNOWLEDGE BASE',
      blogTitle: 'Recent Writing & Public Proof',
      blogAll: 'View all articles →',
      proofTitle: 'Public Products, Awards & Research',
      aboutTitle: 'Experience, Capabilities & Credentials',
      aboutSubtitle:
        '8+ years bridging AI technology and business value, from classical NLP and Speech systems to modern LLM, RAG, and Agentic AI architectures.',
      skillsTitle: 'Technical Capability Matrix',
      eduTitle: 'Education, Awards & Publications',
      blogPageTitle: 'Technical Blog & Field Notes',
      blogPageSub:
        'Practical lessons from building RAG systems, AI agents, NLP pipelines, Python tooling, and operating a 34,000-user online judge solo.',
      filterAll: 'All',
      searchPlaceholder: 'Search articles by title, tag, or topic…',
      minRead: 'min read',
      toc: 'On this page',
      backToBlog: '← Back to all articles',
      nativeLangNote: 'This article is written in Vietnamese.',
      relatedPosts: 'More engineering notes',
      copyCode: 'Copy',
      copied: 'Copied',
    },
    cmd: {
      placeholder: 'Type to search articles or run a command… (Esc to close)',
      actions: 'Quick Actions',
      articles: 'Articles',
      openChat: 'Start Live Chat',
      goHome: 'Go to Home',
      goAbout: 'Experience & Technical Matrix',
      goBlog: 'Browse All Blog Posts',
      switchLang: 'Switch Language to Tiếng Việt',
      toggleTheme: 'Toggle Dark / Light Blueprint',
      noResults: 'No matching articles or commands.',
    },
    chat: {
      launcher: 'Chat with Hieu',
      title: 'Hieu Nguyen',
      status: 'Active · Anonymous or leave contact',
      dayLabel: 'Direct via Telegram · No signup needed',
      greeting:
        'Hi there! 👋 I’m Hieu. Feel free to message me anonymously (or leave your name and email/phone above if you want a follow-up) about interviews, AI architecture, or any post here.',
      profilePrompt: 'Add name & email/phone (optional)',
      profileSavedPrefix: '👤',
      namePlaceholder: 'Your name (optional)',
      contactPlaceholder: 'Email or phone (optional)',
      saveProfile: 'Save',
      quickReplies: [
        { label: '💼 Discuss an interview', text: 'Hi Hieu! I would like to discuss an interview or role.' },
        { label: '🤖 AI architecture question', text: 'Hi! I have a question about your RAG / Agentic AI experience.' },
        { label: '👋 Just saying hi', text: 'Hi Hieu, just saying hi! Enjoyed reading your blog.' },
      ],
      turnstilePrompt: 'Verify you are human (Cloudflare Turnstile)',
      turnstileReady: 'Verified · Ready to chat',
      turnstileErr: 'Verification failed. Please retry or email hello@behitek.com.',
      placeholderLocked: 'Complete verification above to chat…',
      placeholderReady: 'Message Hieu…',
      footerNote: 'Anonymous by default · Replies stream live from Telegram',
      sent: 'Sent',
      delivered: 'Delivered',
      reconnecting: 'Reconnecting…',
    },
    footer: {
      built: 'Built with Astro + Cloudflare Workers Free Plan · Fast, zero-bloat, first-party analytics.',
      rights: 'Hieu Nguyen (behitek.com)',
    },
    notFound: {
      code: '404 // ROUTE_NOT_FOUND',
      title: 'This page doesn’t exist.',
      sub: 'It may have been moved during the behitek.com rebuild. Try jumping home or browsing the blog.',
      homeBtn: 'Back to Home',
      blogBtn: 'Browse Blog',
    },
  },
  vi: {
    siteTitle: 'Hiếu Nguyễn (behitek) | AI Engineering Leader & Kỹ sư AI Ứng dụng',
    siteDesc:
      'Portfolio và blog kỹ thuật của Hiếu Nguyễn (behitek), AI Engineering Leader với hơn 8 năm đưa NLP, Speech, RAG, Document Intelligence và Agentic AI vào production.',
    nav: {
      home: 'Trang chủ',
      about: 'Kinh nghiệm',
      blog: 'Blog',
      chat: 'Nhắn tin',
      jumpPlaceholder: 'Tìm nhanh…',
    },
    hero: {
      chip: 'AI ENGINEERING LEADER · HÀ NỘI · 8+ NĂM AI PRODUCTION',
      titleStart: 'Thiết kế',
      titleAccent: 'hệ thống AI',
      titleEnd: 'bền bỉ trong môi trường thật.',
      sub: 'Hiếu Nguyễn (behitek). Thạc sĩ Khoa học Thông tin (JAIST, Nhật Bản). Hơn 8 năm đưa AI từ nghiên cứu ra sản phẩm thật, từ Speech & NLP tại Zalo/VNG đến RAG, Document Intelligence và Agentic AI tại VMO Holdings.',
      ctaChat: 'Nhắn trực tiếp',
      ctaBlog: 'Đọc bài viết kỹ thuật',
      ctaExp: 'Kinh nghiệm & Kỹ năng',
      bpHeader: 'SYSTEM_SPEC // VÒNG_ĐỜI_HỆ_THỐNG_AI',
      bpHint: 'CHỌN MỤC',
    },
    stats: [
      { value: '8+ năm', label: 'AI & NLP Production' },
      { value: '34.000+', label: 'Tài khoản Luyện Code' },
      { value: 'Giải Nhất', label: 'ALQAC Truy vấn Luật' },
      { value: 'MSc', label: 'JAIST Nhật Bản · Học bổng' },
    ],
    sections: {
      careerKicker: '01 // HÀNH TRÌNH NGHỀ NGHIỆP',
      careerTitle: 'Dấu ấn kinh nghiệm',
      careerBadge: 'TỔNG QUAN',
      careerMore: 'Xem chi tiết năng lực & học vấn →',
      discussStrong: 'Muốn trao đổi thêm?',
      discussText:
        'Trang này chỉ tóm tắt những nét chính. Rất vui được chia sẻ sâu hơn về kiến trúc, bài toán và kinh nghiệm thực tế khi trò chuyện hoặc phỏng vấn.',
      discussCta: 'Nhắn cho mình →',
      blogKicker: '02 // TRI THỨC & CHIA SẺ',
      blogTitle: 'Bài viết mới & Thành tích công khai',
      blogAll: 'Xem tất cả bài viết →',
      proofTitle: 'Sản phẩm tự vận hành, Giải thưởng & Nghiên cứu',
      aboutTitle: 'Kinh nghiệm, Năng lực & Học vấn',
      aboutSubtitle:
        'Hơn 8 năm kết nối công nghệ AI với giá trị doanh nghiệp, từ NLP & Speech truyền thống đến LLM, RAG và kiến trúc Agentic AI.',
      skillsTitle: 'Ma trận năng lực kỹ thuật',
      eduTitle: 'Học vấn, Giải thưởng & Công bố khoa học',
      blogPageTitle: 'Blog kỹ thuật & Ghi chép thực chiến',
      blogPageSub:
        'Chia sẻ thực tế về hệ thống RAG, AI agents, NLP, Python và kinh nghiệm tự vận hành hệ thống chấm bài 34.000+ người dùng.',
      filterAll: 'Tất cả',
      searchPlaceholder: 'Tìm bài viết theo tiêu đề, tag hoặc chủ đề…',
      minRead: 'phút đọc',
      toc: 'Mục lục',
      backToBlog: '← Quay lại danh sách bài viết',
      nativeLangNote: 'Bài viết gốc bằng tiếng Anh.',
      relatedPosts: 'Bài viết liên quan',
      copyCode: 'Sao chép',
      copied: 'Đã chép',
    },
    cmd: {
      placeholder: 'Gõ để tìm bài viết hoặc thao tác nhanh… (Esc để đóng)',
      actions: 'Thao tác nhanh',
      articles: 'Bài viết',
      openChat: 'Mở Live Chat',
      goHome: 'Về trang chủ',
      goAbout: 'Kinh nghiệm & Ma trận năng lực',
      goBlog: 'Xem tất cả bài viết Blog',
      switchLang: 'Chuyển ngôn ngữ sang English',
      toggleTheme: 'Đổi giao diện Sáng / Tối',
      noResults: 'Không tìm thấy bài viết hoặc lệnh phù hợp.',
    },
    chat: {
      launcher: 'Nhắn cho Hiếu',
      title: 'Hiếu Nguyễn',
      status: 'Đang hoạt động · Ẩn danh hoặc để lại liên hệ',
      dayLabel: 'Kết nối trực tiếp Telegram · Không cần đăng nhập',
      greeting:
        'Chào bạn! 👋 Mình là Hiếu. Bạn có thể nhắn ẩn danh (hoặc để lại tên và email/SĐT ở trên nếu muốn mình liên hệ lại) về phỏng vấn, kiến trúc AI hoặc bài viết trên blog nhé.',
      profilePrompt: 'Để lại tên & email/SĐT (không bắt buộc)',
      profileSavedPrefix: '👤',
      namePlaceholder: 'Tên bạn (tuỳ chọn)',
      contactPlaceholder: 'Email hoặc SĐT (tuỳ chọn)',
      saveProfile: 'Lưu',
      quickReplies: [
        { label: '💼 Trao đổi phỏng vấn / vị trí', text: 'Chào Hiếu, mình muốn trao đổi về cơ hội phỏng vấn / hợp tác.' },
        { label: '🤖 Hỏi về kiến trúc AI / RAG', text: 'Chào Hiếu, mình muốn hỏi thêm về kinh nghiệm làm RAG / Agentic AI.' },
        { label: '👋 Chỉ gửi lời chào', text: 'Chào Hiếu, mình đọc blog của bạn rất hay!' },
      ],
      turnstilePrompt: 'Xác minh không phải bot (Cloudflare Turnstile)',
      turnstileReady: 'Đã xác minh · Sẵn sàng nhắn tin',
      turnstileErr: 'Không xác minh được. Hãy thử lại hoặc gửi email hello@behitek.com.',
      placeholderLocked: 'Hoàn tất xác minh ở trên để nhắn tin…',
      placeholderReady: 'Nhắn cho Hiếu…',
      footerNote: 'Mặc định ẩn danh · Tin nhắn trả lời realtime từ Telegram',
      sent: 'Đã gửi',
      delivered: 'Đã chuyển',
      reconnecting: 'Đang kết nối lại…',
    },
    footer: {
      built: 'Xây dựng với Astro + Cloudflare Workers gói Miễn phí · Tốc độ tối đa.',
      rights: 'Hiếu Nguyễn (behitek.com)',
    },
    notFound: {
      code: '404 // KHÔNG_TÌM_THẤY_TRANG',
      title: 'Trang này không tồn tại.',
      sub: 'Đường dẫn có thể đã thay đổi khi nâng cấp behitek.com. Bạn có thể quay về trang chủ hoặc xem mục Blog.',
      homeBtn: 'Về trang chủ',
      blogBtn: 'Xem Blog',
    },
  },
} as const;

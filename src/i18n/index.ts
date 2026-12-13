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
      contact: 'Contact',
      jumpPlaceholder: 'Jump / Search…',
    },
    hero: {
      chip: 'AI ENGINEERING LEADER · HANOI · 8+ YRS PROD AI',
      titleStart: 'Architecting',
      titleAccent: 'production AI',
      titleEnd: 'that survives real traffic.',
      sub: 'Hieu Nguyen (behitek). MSc Information Science (JAIST, Japan). Over 8+ years taking AI from research to production, from Speech & NLP at Zalo/VNG to enterprise RAG, Document Intelligence, and Agentic AI at VMO Holdings.',
      ctaContact: 'Contact Me',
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
      discussCta: 'Get in touch →',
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
      openContact: 'Contact Me',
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
      status: 'Active · Smart guide & live replies',
      dayLabel: 'Anonymous by default · No signup needed',
      greeting:
        'Hi there! 👋 I’m Hieu’s chat desk. Pick a topic below, leave your name & contact right in chat, or just type your message directly.',
      menuBtn: 'Topics & contact',
      aiBadge: 'AI Assistant',
      hieuBadge: 'Hieu',
      typingLabel: 'Assistant is typing…',
      turnstilePrompt: 'Quick check: verify you are human',
      turnstileReady: 'Verified · Connected',
      turnstileErr: 'Verification failed. Please retry or email hello@behitek.com.',
      placeholderReady: 'Write a message…',
      placeholderName: 'Type your name (or tap Skip)…',
      placeholderContact: 'Type your email, phone, or Zalo (or tap Skip)…',
      footerNote: 'Anonymous by default · Hieu reads & replies live',
      sent: 'Sent',
      delivered: 'Delivered',
      reconnecting: 'Reconnecting…',
      skipLabel: 'Skip',
      shareContactChip: '👤 Leave name / email / phone',
      talkHumanChip: '💬 Message Hieu directly',
      backTopicsChip: '↩ Show topics',
      contactAskName: 'Happy to save your info so Hieu can follow up! First, what is your name? (Or tap Skip to stay anonymous)',
      contactAskInfo: 'Got it{namePart}! What is the best email, phone, or Zalo to reach you?',
      contactSaved: 'Saved ({summary})! Hieu will see this attached to our chat. What would you like to discuss?',
      contactSkippedAll: 'No problem, staying anonymous! Go ahead and type your message whenever you are ready.',
      routes: [
        {
          id: 'interview',
          label: '💼 Interview / Role',
          reply:
            'Awesome! Hieu is an AI Engineering Leader (8+ yrs in production NLP, Speech, RAG, and Agentic AI, based in Hanoi and open to strong remote/local teams). Feel free to share the role or JD here, or leave your contact so Hieu can follow up directly.',
        },
        {
          id: 'ask_ai',
          label: '🤖 Ask about Hieu & AI',
          reply:
            'Ask anything about Hieu’s experience (VMO Holdings, Zalo/VNG, JAIST MSc, Luyện Code, RAG, or Agentic AI)! Pick a quick topic or type your question below.',
        },
        {
          id: 'consulting',
          label: '📐 Architecture / Consulting',
          reply:
            'Happy to discuss production RAG, Document Intelligence, AI agents, evaluation, or scaling trade-offs. Tell me briefly about what you are building!',
        },
        {
          id: 'contact',
          label: '👤 Leave my name / email',
          reply: '',
        },
        {
          id: 'human',
          label: '💬 Chat directly with Hieu',
          reply:
            'Switched to direct mode! Any message you send goes straight to Hieu’s live inbox and Telegram.',
        },
      ],
      aiSubTopics: [
        {
          label: 'RAG & Doc AI',
          reply:
            'Hieu leads enterprise RAG & Document Intelligence pipelines: layout-aware OCR/chunking, hybrid Dense + BM25 retrieval, grounded citations, and automated evaluation harnesses. Want to walk through a specific architecture problem?',
        },
        {
          label: 'Agentic AI & Guardrails',
          reply:
            'Hieu builds tool-calling agents and multi-step workflows with deterministic code around critical steps, async job queues, and adversarial guardrail testing (e.g. 0/200 leaks on LCOJ AI Tutor).',
        },
        {
          label: 'Credentials & Public Proof',
          reply:
            'Highlights: MSc at JAIST (Japan, Monbukagakusho Honors), solo creator of Luyện Code (34,000+ accounts), 1st Prize ALQAC 2022 + IEEE paper, AI4VN Champion, VLSP #2, and ACM/ICPC National #2.',
        },
      ],
    },
    contact: {
      kicker: '03 // CONTACT_UPLINK',
      launcher: 'Contact me',
      title: 'Let’s work together',
      sub: 'Hiring, AI consulting, collaboration, or a technical question about something I wrote — send a message and I’ll reply within 24 hours.',
      replyNote: 'I read every message myself — no chatbots, no auto-responders.',
      formTitle: 'Send a message',
      nameLabel: 'Name',
      namePlaceholder: 'Your name',
      emailLabel: 'Email',
      emailPlaceholder: 'you@company.com',
      topicLabel: 'Topic',
      topicOptions: [
        { id: 'hiring', label: '💼 Hiring / a role' },
        { id: 'consulting', label: '📐 AI architecture / consulting' },
        { id: 'collab', label: '🤝 Collaboration / project' },
        { id: 'blog', label: '📝 Feedback on an article' },
        { id: 'other', label: '💬 Something else' },
      ],
      messageLabel: 'Message',
      messagePlaceholder: 'Briefly tell me about your project, role, or question…',
      send: 'Send message',
      sending: 'Sending…',
      successTitle: 'Message sent — thank you!',
      successBody: 'I usually reply within 24 hours. If it’s urgent, reach me on LinkedIn.',
      successAgain: 'Send another message',
      errGeneric: 'Something went wrong. Please try again, or email hello@behitek.com directly.',
      errRate: 'Too many messages from your network. Please try again in a bit.',
      directTitle: 'Direct channels',
      emailCta: 'Email',
      linkedinCta: 'LinkedIn',
      githubCta: 'GitHub',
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
      contact: 'Liên hệ',
      jumpPlaceholder: 'Tìm nhanh…',
    },
    hero: {
      chip: 'AI ENGINEERING LEADER · HÀ NỘI · 8+ NĂM AI PRODUCTION',
      titleStart: 'Thiết kế',
      titleAccent: 'hệ thống AI',
      titleEnd: 'bền bỉ trong môi trường thật.',
      sub: 'Hiếu Nguyễn (behitek). Thạc sĩ Khoa học Thông tin (JAIST, Nhật Bản). Hơn 8 năm đưa AI từ nghiên cứu ra sản phẩm thật, từ Speech & NLP tại Zalo/VNG đến RAG, Document Intelligence và Agentic AI tại VMO Holdings.',
      ctaContact: 'Liên hệ với mình',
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
      discussCta: 'Liên hệ với mình →',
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
      openContact: 'Liên hệ với mình',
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
      status: 'Đang hoạt động · Gợi ý nhanh & trả lời trực tiếp',
      dayLabel: 'Mặc định ẩn danh · Không cần đăng nhập',
      greeting:
        'Chào bạn! 👋 Chọn nhanh chủ đề bên dưới, để lại tên & liên hệ ngay trong khung chat, hoặc nhắn trực tiếp cho Hiếu nhé.',
      menuBtn: 'Chủ đề & liên hệ',
      aiBadge: 'Trợ lý AI',
      hieuBadge: 'Hiếu',
      typingLabel: 'Trợ lý đang trả lời…',
      turnstilePrompt: 'Xác minh nhanh bạn không phải bot',
      turnstileReady: 'Đã xác minh · Đã kết nối',
      turnstileErr: 'Không xác minh được. Hãy thử lại hoặc gửi email hello@behitek.com.',
      placeholderReady: 'Nhập tin nhắn…',
      placeholderName: 'Nhập tên của bạn (hoặc bấm Bỏ qua)…',
      placeholderContact: 'Nhập email, SĐT hoặc Zalo (hoặc bấm Bỏ qua)…',
      footerNote: 'Mặc định ẩn danh · Hiếu đọc & trả lời trực tiếp',
      sent: 'Đã gửi',
      delivered: 'Đã chuyển',
      reconnecting: 'Đang kết nối lại…',
      skipLabel: 'Bỏ qua',
      shareContactChip: '👤 Để lại tên / email / SĐT',
      talkHumanChip: '💬 Nhắn trực tiếp cho Hiếu',
      backTopicsChip: '↩ Xem các chủ đề',
      contactAskName: 'Rất sẵn lòng lưu liên hệ để Hiếu phản hồi bạn! Trước tiên, bạn tên gì nhỉ? (Hoặc bấm Bỏ qua để giữ ẩn danh)',
      contactAskInfo: 'Cảm ơn{namePart}! Email, SĐT hoặc Zalo nào tiện để Hiếu liên hệ lại nhất?',
      contactSaved: 'Đã lưu ({summary})! Hiếu sẽ thấy thông tin này trong cuộc trò chuyện. Bạn muốn trao đổi về nội dung gì?',
      contactSkippedAll: 'Không sao, bạn cứ giữ ẩn danh nhé! Cứ nhập tin nhắn bất cứ lúc nào bạn muốn.',
      routes: [
        {
          id: 'interview',
          label: '💼 Phỏng vấn / Tuyển dụng',
          reply:
            'Rất vui được trao đổi! Hiếu hiện là AI Engineering Leader (8+ năm đưa NLP, Speech, RAG và Agentic AI vào production, tại Hà Nội). Bạn có thể chia sẻ vị trí / JD ngay đây, hoặc để lại liên hệ để Hiếu chủ động phản hồi nhé.',
        },
        {
          id: 'ask_ai',
          label: '🤖 Hỏi về Hiếu & AI',
          reply:
            'Bạn muốn tìm hiểu gì về kinh nghiệm của Hiếu (VMO Holdings, Zalo/VNG, Thạc sĩ JAIST, Luyện Code, RAG hay Agentic AI)? Chọn nhanh hoặc gõ câu hỏi bên dưới nhé.',
        },
        {
          id: 'consulting',
          label: '📐 Tư vấn kiến trúc AI',
          reply:
            'Rất vui trao đổi về hệ thống RAG, Document Intelligence, AI Agents, đánh giá mô hình hay tối ưu triển khai. Bạn kể ngắn gọn bài toán của mình nhé!',
        },
        {
          id: 'contact',
          label: '👤 Để lại tên / email / SĐT',
          reply: '',
        },
        {
          id: 'human',
          label: '💬 Nhắn trực tiếp cho Hiếu',
          reply:
            'Đã chuyển sang chế độ nhắn trực tiếp! Tin nhắn của bạn sẽ gửi thẳng tới hộp thư live và Telegram của Hiếu.',
        },
      ],
      aiSubTopics: [
        {
          label: 'RAG & Xử lý Tài liệu',
          reply:
            'Hiếu dẫn dắt các hệ thống RAG & Document Intelligence doanh nghiệp: OCR, phân đoạn theo bố cục, truy vấn lai Dense + BM25, trích dẫn nguồn và bộ đánh giá tự động.',
        },
        {
          label: 'Agentic AI & Guardrails',
          reply:
            'Hiếu xây dựng AI Agents gọi công cụ nhiều bước với luồng kiểm soát xác định, hàng đợi bất đồng bộ và kiểm thử đối kháng guardrails (0/200 ca lộ lời giải trên LCOJ AI Tutor).',
        },
        {
          label: 'Học vấn & Thành tích',
          reply:
            'Điểm nổi bật: Thạc sĩ JAIST (Nhật Bản, học bổng Monbukagakusho), sáng lập Luyện Code (34.000+ tài khoản), Giải Nhất ALQAC 2022 + bài báo IEEE, Quán quân AI4VN, Giải Nhì VLSP & ACM/ICPC Quốc gia.',
        },
      ],
    },
    contact: {
      kicker: '03 // LIÊN_LẠC',
      launcher: 'Liên hệ với mình',
      title: 'Cùng nhau làm nên điều tử tế',
      sub: 'Tuyển dụng, tư vấn kiến trúc AI, hợp tác dự án, hoặc câu hỏi kỹ thuật về những gì mình đã viết — gửi lời nhắn và mình sẽ phản hồi trong vòng 24 giờ.',
      replyNote: 'Mỗi lời nhắn đều do chính mình đọc và trả lời — không chatbot, không trả lời tự động.',
      formTitle: 'Gửi lời nhắn',
      nameLabel: 'Tên',
      namePlaceholder: 'Tên của bạn',
      emailLabel: 'Email',
      emailPlaceholder: 'ban@congty.com',
      topicLabel: 'Chủ đề',
      topicOptions: [
        { id: 'hiring', label: '💼 Tuyển dụng / vị trí' },
        { id: 'consulting', label: '📐 Tư vấn kiến trúc AI' },
        { id: 'collab', label: '🤝 Hợp tác / dự án' },
        { id: 'blog', label: '📝 Góp ý về bài viết' },
        { id: 'other', label: '💬 Việc khác' },
      ],
      messageLabel: 'Lời nhắn',
      messagePlaceholder: 'Kể ngắn gọn về dự án, vị trí hoặc câu hỏi của bạn…',
      send: 'Gửi lời nhắn',
      sending: 'Đang gửi…',
      successTitle: 'Đã gửi lời nhắn — cảm ơn bạn!',
      successBody: 'Mình thường phản hồi trong vòng 24 giờ. Nếu gấp, hãy nhắn qua LinkedIn nhé.',
      successAgain: 'Gửi lời nhắn khác',
      errGeneric: 'Có lỗi xảy ra. Bạn thử lại nhé, hoặc gửi trực tiếp tới hello@behitek.com.',
      errRate: 'Bạn gửi quá nhiều tin từ cùng mạng. Hãy thử lại sau một lát nhé.',
      directTitle: 'Kênh trực tiếp',
      emailCta: 'Email',
      linkedinCta: 'LinkedIn',
      githubCta: 'GitHub',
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

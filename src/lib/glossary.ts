import type { Lang } from '../i18n';

export interface GlossaryEntry {
  full: string;
  en: string;
  vi: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  ALQAC: {
    full: 'Automated Legal Question Answering Competition',
    en: 'An annual academic benchmark where AI systems search statutory laws and answer legal questions automatically.',
    vi: 'Cuộc thi học thuật thường niên dành cho hệ thống AI tự động tìm kiếm điều luật và trả lời câu hỏi pháp lý.',
  },
  MSc: {
    full: 'Master of Science',
    en: 'A postgraduate master degree focused on scientific research and engineering.',
    vi: 'Bằng Thạc sĩ Khoa học, tập trung vào nghiên cứu khoa học và kỹ thuật chuyên sâu.',
  },
  BEng: {
    full: 'Bachelor of Engineering',
    en: 'An undergraduate university engineering degree.',
    vi: 'Bằng Kỹ sư đại học chuyên ngành kỹ thuật.',
  },
  JAIST: {
    full: 'Japan Advanced Institute of Science and Technology',
    en: 'A national graduate-only research university in Ishikawa, Japan, specializing in computer science, AI, and materials science.',
    vi: 'Viện Khoa học và Công nghệ Tiên tiến Nhật Bản, trường đại học nghiên cứu sau đại học quốc gia chuyên về khoa học máy tính và AI.',
  },
  VLSP: {
    full: 'Vietnamese Language and Speech Processing',
    en: 'Vietnam’s flagship annual research workshop and shared-task benchmark for Vietnamese NLP and speech recognition.',
    vi: 'Hội thảo và chuỗi bài toán chuẩn hàng đầu Việt Nam về xử lý ngôn ngữ tự nhiên (NLP) và nhận dạng giọng nói tiếng Việt.',
  },
  'ACM/ICPC': {
    full: 'International Collegiate Programming Contest',
    en: 'The world’s oldest and most prestigious university competition for algorithms and competitive programming.',
    vi: 'Kỳ thi lập trình thuật toán sinh viên quốc tế uy tín và lâu đời nhất thế giới.',
  },
  KSE: {
    full: 'International Conference on Knowledge and Systems Engineering',
    en: 'An IEEE-sponsored international conference on artificial intelligence, data science, and software systems.',
    vi: 'Hội nghị quốc tế do IEEE bảo trợ về trí tuệ nhân tạo, khoa học dữ liệu và kỹ thuật hệ thống.',
  },
  IEEE: {
    full: 'Institute of Electrical and Electronics Engineers',
    en: 'The world’s largest technical professional organization publishing peer-reviewed engineering and computer science papers.',
    vi: 'Tổ chức kỹ thuật lớn nhất thế giới, xuất bản các bài báo khoa học được phản biện về điện tử, máy tính và AI.',
  },
  MOST: {
    full: 'Ministry of Science and Technology (Vietnam)',
    en: 'Vietnam’s national government ministry overseeing science, technology, and national AI initiatives.',
    vi: 'Bộ Khoa học và Công nghệ Việt Nam, cơ quan quản lý nhà nước về khoa học, công nghệ và đổi mới sáng tạo.',
  },
  VAIP: {
    full: 'Vietnam Association for Information Processing',
    en: 'Vietnam’s national informatics association organizing the Olympic Informatics and ACM/ICPC contests.',
    vi: 'Hội Tin học Việt Nam, đơn vị tổ chức kỳ thi Olympic Tin học và ACM/ICPC Quốc gia.',
  },
  AI4VN: {
    full: 'Artificial Intelligence Festival Vietnam',
    en: 'Vietnam’s annual national AI summit and hackathon hosted by the Ministry of Science and Technology.',
    vi: 'Ngày hội Trí tuệ Nhân tạo Việt Nam và cuộc thi Hackathon AI cấp quốc gia do Bộ Khoa học và Công nghệ chủ trì.',
  },
  ASR: {
    full: 'Automatic Speech Recognition',
    en: 'Speech-to-text AI technology that converts spoken audio into written text.',
    vi: 'Công nghệ AI nhận dạng giọng nói, chuyển âm thanh lời nói thành văn bản.',
  },
  TTS: {
    full: 'Text-to-Speech',
    en: 'AI technology that turns written text into natural-sounding spoken audio.',
    vi: 'Công nghệ tổng hợp giọng nói, chuyển văn bản thành lời nói tự nhiên.',
  },
  RAG: {
    full: 'Retrieval-Augmented Generation',
    en: 'Connecting an AI model to your own documents so answers stay accurate, up to date, and traceable to sources.',
    vi: 'Kỹ thuật kết nối mô hình AI với kho tài liệu riêng để câu trả lời chính xác, cập nhật và có trích dẫn nguồn.',
  },
  NLP: {
    full: 'Natural Language Processing',
    en: 'The field of AI focused on helping computers understand, search, and generate human language.',
    vi: 'Lĩnh vực AI giúp máy tính hiểu, phân tích và tạo sinh ngôn ngữ tự nhiên của con người.',
  },
  LLM: {
    full: 'Large Language Model',
    en: 'Foundation AI models (such as GPT or Claude) trained on vast text to reason, summarize, and write code.',
    vi: 'Mô hình ngôn ngữ lớn (như GPT hoặc Claude) được huấn luyện trên lượng văn bản khổng lồ để suy luận và sinh nội dung.',
  },
  OCR: {
    full: 'Optical Character Recognition',
    en: 'Technology that extracts searchable text and tables from scanned PDFs and images.',
    vi: 'Công nghệ nhận dạng ký tự quang học, trích xuất văn bản và bảng biểu từ ảnh chụp hoặc file PDF scan.',
  },
  LCOJ: {
    full: 'Luyện Code Online Judge',
    en: 'Hieu’s solo-operated coding practice and automated grading platform (luyencode.net) with 34,000+ accounts.',
    vi: 'Hệ thống luyện tập và chấm bài lập trình tự động (luyencode.net) do Hiếu tự xây dựng và vận hành với hơn 34.000 tài khoản.',
  },
  K8s: {
    full: 'Kubernetes',
    en: 'An open-source platform for deploying, scaling, and managing containerized cloud services reliably.',
    vi: 'Nền tảng mã nguồn mở giúp triển khai, mở rộng và vận hành ổn định các dịch vụ container trên cloud.',
  },
  BM25: {
    full: 'Best Matching 25',
    en: 'A fast, proven keyword-search ranking algorithm often paired with AI vector search for higher accuracy.',
    vi: 'Thuật toán tìm kiếm từ khóa nhanh và ổn định, thường kết hợp với tìm kiếm ngữ nghĩa vector trong RAG.',
  },
  WER: {
    full: 'Word Error Rate',
    en: 'The standard accuracy metric for speech-to-text systems (lower means fewer transcription mistakes).',
    vi: 'Chỉ số chuẩn đo tỷ lệ lỗi từ của hệ thống nhận dạng giọng nói (càng thấp càng chính xác).',
  },
  CMS: {
    full: 'Content Management System',
    en: 'Publishing software used by editors and teams to manage articles, media, and reader comments.',
    vi: 'Hệ thống quản trị nội dung dùng để xuất bản bài viết và quản lý bình luận trên các trang báo điện tử.',
  },
};

const ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
}

// Longest keys first so ACM/ICPC matches before ACM
const KEYS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
const ABBR_RE = new RegExp(
  `(?<![A-Za-z0-9/])(${KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9])`,
  'g',
);

/**
 * Safely escapes plain text and wraps known abbreviations with interactive hover/click glossary buttons.
 */
export function withGlossary(text: string): string {
  const escaped = escapeHtml(text);
  return escaped.replace(
    ABBR_RE,
    (match) => `<span class="abbr-term" tabindex="0" role="button" data-abbr="${match}">${match}</span>`,
  );
}

export function clientGlossaryData(lang: Lang): Record<string, { full: string; desc: string }> {
  const out: Record<string, { full: string; desc: string }> = {};
  for (const [key, val] of Object.entries(GLOSSARY)) {
    out[key] = { full: val.full, desc: val[lang] };
  }
  return out;
}

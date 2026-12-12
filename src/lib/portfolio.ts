import type { Lang } from '../i18n';

export interface BlueprintNode {
  id: string;
  code: string;
  title: string;
  summary: string;
  principles: string[];
  stack: string;
}

export interface ExperienceItem {
  period: string;
  location: string;
  role: string;
  org: string;
  summary: string;
  highlights: string[];
  badge: string;
}

export interface ProofItem {
  kicker: string;
  title: string;
  desc: string;
  url?: string;
}

export interface SkillGroup {
  code: string;
  title: string;
  items: string[];
}

export interface EducationItem {
  period: string;
  degree: string;
  school: string;
  note: string;
}

export const PORTFOLIO: Record<
  Lang,
  {
    nodes: BlueprintNode[];
    experience: ExperienceItem[];
    proof: ProofItem[];
    skills: SkillGroup[];
    education: EducationItem[];
    awards: { year: string; title: string; issuer: string }[];
    publications: { year: string; title: string; venue: string; url?: string }[];
  }
> = {
  en: {
    nodes: [
      {
        id: 'rag',
        code: '01 // RETRIEVAL',
        title: 'RAG & Doc Intelligence',
        summary:
          'End-to-end pipelines for unstructured enterprise documents: OCR, layout-aware chunking, hybrid dense + BM25 retrieval, grounded citations, and automated evaluation suites.',
        principles: [
          'Measure retrieval recall before tuning prompts.',
          'Hybrid rules + ML consistently wins on cost and determinism.',
          'Every enterprise answer traces back to verifiable sources.',
        ],
        stack: 'Python · FastAPI · Vertex AI · Qdrant/pgvector · Hybrid Retrieval · Eval',
      },
      {
        id: 'agent',
        code: '02 // ORCHESTRATION',
        title: 'Agentic AI & Guardrails',
        summary:
          'Tool-calling agents and multi-step workflows built with deterministic guardrails, async job queues, retries, and adversarial testing before rollout.',
        principles: [
          'Keep deterministic flows in code; reserve agents for true ambiguity.',
          'Red-team guardrails adversarially (0/200 leaks on LCOJ AI Tutor).',
          'Track token budgets, latency, and failure modes from day one.',
        ],
        stack: 'OpenAI Agent SDK · LangGraph · Claude · Tool Calling · Job Queues',
      },
      {
        id: 'nlp',
        code: '03 // FOUNDATION',
        title: 'Speech & NLP at Scale',
        summary:
          'Deep classical & neural NLP roots: ASR/TTS language modeling, hybrid rule/LM/seq2seq text normalization, and high-throughput Vietnamese & Asian language processing.',
        principles: [
          'Clean domain data and LM tuning outperform blind model swaps.',
          'Latency and reliability on Kubernetes matter as much as offline WER.',
          'MSc thesis + Zalo production scale inform modern LLM engineering.',
        ],
        stack: 'PyTorch · Hugging Face · ASR/TTS · Inverse Text Norm · Kubernetes',
      },
      {
        id: 'lead',
        code: '04 // DELIVERY',
        title: 'Architecture & Leadership',
        summary:
          'Translating ambiguous business goals into maintainable production software: owning technical quality, system design, mentoring engineers, and international stakeholder alignment.',
        principles: [
          'Prefer reliable, maintainable architectures over fragile demos.',
          'Own the full vertical slice: auth, pipelines, CI/CD, and AI eval.',
          'Unblock teams early through clear interfaces and candid reviews.',
        ],
        stack: 'System Design · Python / TypeScript / Go · Docker · Cloud Build · GCP/AWS',
      },
    ],
    experience: [
      {
        period: 'Feb 2023 - Present',
        location: 'Hanoi, Vietnam',
        role: 'AI Engineer Leader / Senior AI Engineer',
        org: 'VMO Holdings',
        summary:
          'Leading architecture, technical quality, and production delivery for enterprise RAG, document intelligence, and agentic AI systems across international clients.',
        highlights: [
          'Translated ambiguous customer requirements into scalable, production-grade AI systems.',
          'Led cross-functional AI/BE/FE delivery, mentoring engineers and setting engineering standards.',
          'Recognized as VMO Top 30 Employee of the Year (2025) and key contributor on two “Project of the Year” systems.',
        ],
        badge: '★ Top 30 Employee 2025 · 2× Project of the Year',
      },
      {
        period: 'Mar 2019 - Jun 2022',
        location: 'Hanoi, Vietnam',
        role: 'AI Engineer & Data Scientist',
        org: 'Zalo · VNG Corporation',
        summary:
          'Built and optimized speech recognition (ASR), speech synthesis (TTS), and text normalization services powering KiKi Assistant, LabanKey, ZingMP3, and Zalo.',
        highlights: [
          'Optimized language models for ASR across the Zalo ecosystem, lifting accuracy by up to +12%.',
          'Engineered hybrid rule-based, language-model, and seq2seq text normalization pipelines.',
          'Hardened and optimized Kubernetes deployments, reducing production error rates by 15%.',
        ],
        badge: '↑ +12% ASR Accuracy · ↓ -15% K8s Error Rate',
      },
      {
        period: 'Jan 2018 - Mar 2019',
        location: 'Hanoi, Vietnam',
        role: 'NLP Developer',
        org: 'VCCorp',
        summary:
          'Engineered semi-automated anti-spam comment filtering for high-traffic Vietnamese newsrooms while completing final year of university.',
        highlights: [
          'Built Word2Vec similarity and text classification models integrated via REST APIs into newsroom CMS.',
          'Ran large-scale data processing experiments with Apache Hadoop and Spark.',
        ],
        badge: '⚡ Production Newsroom NLP Pipeline',
      },
    ],
    proof: [
      {
        kicker: 'OWN PRODUCT · 2020 - PRESENT',
        title: 'Luyện Code (luyencode.net)',
        desc: 'Competitive programming online judge (LCOJ) operated solo since 2020: 34,000+ accounts, 2M+ submissions judged, used by 25+ Vietnamese schools and clubs.',
        url: 'https://luyencode.net',
      },
      {
        kicker: 'COMPETITION · 1ST PRIZE & IEEE',
        title: 'ALQAC 2022: Legal Document Retrieval',
        desc: '1st place in Automated Legal Question Answering (Task 1) at KSE, with a published IEEE technical report on deep retrieval architectures.',
        url: 'https://ieeexplore.ieee.org/document/9953780',
      },
      {
        kicker: 'NATIONAL HONORS',
        title: 'AI4VN Champion · VLSP #2 · ACM/ICPC #2',
        desc: 'Champion at AI4VN National Grand Finale Hackathon (2019), 2nd Prize VLSP Speech-to-Text (2019), and 2nd Prize Vietnam ACM/ICPC National Contest (2018).',
      },
    ],
    skills: [
      {
        code: 'AI_CORE',
        title: 'Generative AI, Agents & NLP',
        items: [
          'LLM Applications & RAG',
          'Agentic AI & Tool Calling',
          'Document Intelligence & OCR',
          'Information Retrieval & Reranking',
          'AI Evaluation & Guardrails',
          'Speech (ASR / TTS) & Text Norm',
        ],
      },
      {
        code: 'ENGINEERING',
        title: 'Languages & Backend Systems',
        items: [
          'Python',
          'TypeScript / JavaScript',
          'Go',
          'Java & C/C++',
          'FastAPI / REST / gRPC',
          'PostgreSQL & Redis',
        ],
      },
      {
        code: 'PLATFORM',
        title: 'Cloud, Edge & Operations',
        items: [
          'Google Vertex AI & Cloud Build',
          'Kubernetes & Docker',
          'Cloudflare Workers / Edge',
          'AWS / GCP Production Ops',
          'CI/CD & Observability',
          'Async Job Queues',
        ],
      },
      {
        code: 'LEADERSHIP',
        title: 'Architecture & Delivery',
        items: [
          'End-to-End Solution Design',
          'Technical Leadership & Mentoring',
          'Feasibility & Risk Mitigation',
          'International Client Alignment',
          'Cross-Team Collaboration',
          'Code & Architecture Quality',
        ],
      },
    ],
    education: [
      {
        period: '2020 - 2022',
        degree: 'MSc in Information Science',
        school: 'Japan Advanced Institute of Science and Technology (JAIST)',
        note: 'Monbukagakusho Honors Scholarship. Thesis: Neural Inverse Text Normalization.',
      },
      {
        period: '2014 - 2019',
        degree: 'BEng in Computer Software Engineering',
        school: 'Electric Power University (Hanoi)',
        note: 'GPA 3.3 / 4.0 · Active 3 years on ACM/ICPC & Olympic Informatics teams.',
      },
    ],
    awards: [
      { year: '2025', title: 'Top 30 Employee of the Year', issuer: 'VMO Holdings' },
      { year: '2022', title: '1st Prize, Automated Legal Question Answering (Task 1)', issuer: 'KSE / ALQAC' },
      { year: '2019', title: '2nd Prize, Speech-to-Text Shared Task', issuer: 'VLSP' },
      { year: '2019', title: 'Champion, AI4VN National Grand Finale Hackathon', issuer: 'MOST · Topica · Kambria' },
      { year: '2018', title: '2nd Prize, Vietnam National ACM/ICPC Programming Contest', issuer: 'VAIP' },
    ],
    publications: [
      {
        year: '2022',
        title: 'Miko Team: Deep Learning Approach for Legal Question Answering in ALQAC 2022',
        venue: 'IEEE · International Conference on Knowledge and Systems Engineering (KSE)',
        url: 'https://ieeexplore.ieee.org/document/9953780',
      },
      {
        year: '2022',
        title: 'Neural Inverse Text Normalization (Master’s Thesis)',
        venue: 'Japan Advanced Institute of Science and Technology (JAIST)',
        url: 'https://hdl.handle.net/10119/18163',
      },
      {
        year: '2019',
        title: 'Zalo Vietnamese Conversational Speech Recognition (VLSP 2019 Technical Report)',
        venue: 'VLSP Shared Task',
      },
    ],
  },
  vi: {
    nodes: [
      {
        id: 'rag',
        code: '01 // TRUY VẤN',
        title: 'RAG & Xử lý Tài liệu',
        summary:
          'Hệ thống xử lý tài liệu phi cấu trúc quy mô doanh nghiệp: OCR, phân đoạn theo bố cục, truy vấn lai Dense + BM25, trích dẫn nguồn chính xác và bộ đánh giá tự động.',
        principles: [
          'Đo độ phủ truy vấn (recall) trước khi tinh chỉnh prompt.',
          'Kết hợp rule + ML luôn vượt trội về chi phí và độ ổn định.',
          'Mọi câu trả lời doanh nghiệp phải truy vết được nguồn gốc.',
        ],
        stack: 'Python · FastAPI · Vertex AI · Qdrant/pgvector · Hybrid Retrieval · Eval',
      },
      {
        id: 'agent',
        code: '02 // ĐIỀU PHỐI',
        title: 'Agentic AI & Guardrails',
        summary:
          'Xây dựng AI Agents gọi công cụ và luồng xử lý nhiều bước với lớp kiểm soát xác định, hàng đợi bất đồng bộ, cơ chế thử lại và kiểm thử đối kháng trước khi triển khai.',
        principles: [
          'Giữ các bước xác định bằng code; chỉ giao phần mơ hồ thật sự cho agent.',
          'Kiểm thử đối kháng guardrails (0/200 ca lộ lời giải trên LCOJ AI Tutor).',
          'Theo dõi độ trễ, chi phí token và điểm lỗi ngay từ ngày đầu.',
        ],
        stack: 'OpenAI Agent SDK · LangGraph · Claude · Tool Calling · Job Queues',
      },
      {
        id: 'nlp',
        code: '03 // NỀN TẢNG',
        title: 'Speech & NLP Quy mô lớn',
        summary:
          'Nền tảng vững chắc về NLP & Speech: mô hình ngôn ngữ cho ASR/TTS, chuẩn hoá văn bản kết hợp rule/LM/seq2seq và xử lý tiếng Việt ở quy mô hàng triệu người dùng.',
        principles: [
          'Dữ liệu sạch và tinh chỉnh mô hình ngôn ngữ mang lại hiệu quả lớn nhất.',
          'Độ trễ và độ ổn định trên Kubernetes quan trọng ngang chỉ số WER.',
          'Nền tảng MSc tại JAIST & kinh nghiệm Zalo hỗ trợ thiết kế hệ thống LLM.',
        ],
        stack: 'PyTorch · Hugging Face · ASR/TTS · Inverse Text Norm · Kubernetes',
      },
      {
        id: 'lead',
        code: '04 // TRIỂN KHAI',
        title: 'Kiến trúc & Dẫn dắt kỹ thuật',
        summary:
          'Chuyển hoá yêu cầu kinh doanh mơ hồ thành sản phẩm AI dễ bảo trì: chịu trách nhiệm chất lượng kỹ thuật, thiết kế hệ thống, mentor đội ngũ và làm việc trực tiếp với khách hàng quốc tế.',
        principles: [
          'Ưu tiên kiến trúc tin cậy, dễ bảo trì thay vì prototype trình diễn.',
          'Chủ động trọn vẹn: phân quyền, pipeline, CI/CD và đánh giá AI.',
          'Tháo gỡ vướng mắc sớm bằng giao tiếp rõ ràng và review nghiêm túc.',
        ],
        stack: 'System Design · Python / TypeScript / Go · Docker · Cloud Build · GCP/AWS',
      },
    ],
    experience: [
      {
        period: '02/2023 - Hiện tại',
        location: 'Hà Nội, Việt Nam',
        role: 'AI Engineer Leader / Senior AI Engineer',
        org: 'VMO Holdings',
        summary:
          'Phụ trách kiến trúc, chất lượng kỹ thuật và triển khai production cho các hệ thống RAG, Document Intelligence và Agentic AI cho khách hàng doanh nghiệp quốc tế.',
        highlights: [
          'Chuyển hoá bài toán mơ hồ của khách hàng thành giải pháp AI chạy ổn định trong thực tế.',
          'Dẫn dắt kỹ thuật phối hợp AI/BE/FE, mentor kỹ sư và thiết lập tiêu chuẩn chất lượng.',
          'Đạt danh hiệu Top 30 Nhân viên xuất sắc VMO (2025) và đóng góp chính cho 2 dự án “Project of the Year”.',
        ],
        badge: '★ Top 30 Nhân viên 2025 · 2× Project of the Year',
      },
      {
        period: '03/2019 - 06/2022',
        location: 'Hà Nội, Việt Nam',
        role: 'AI Engineer & Data Scientist',
        org: 'Zalo · VNG Corporation',
        summary:
          'Phát triển và tối ưu các sản phẩm giọng nói (ASR, TTS) và chuẩn hoá văn bản cho trợ lý ảo KiKi, LabanKey, ZingMP3 và hệ sinh thái Zalo.',
        highlights: [
          'Tối ưu mô hình ngôn ngữ giúp tăng độ chính xác nhận dạng giọng nói (ASR) lên tới +12%.',
          'Xây dựng module chuẩn hoá văn bản kết hợp rule, mô hình ngôn ngữ và mạng seq2seq.',
          'Tối ưu dịch vụ triển khai trên Kubernetes giúp giảm 15% tỷ lệ lỗi vận hành.',
        ],
        badge: '↑ +12% Chính xác ASR · ↓ -15% Lỗi trên K8s',
      },
      {
        period: '01/2018 - 03/2019',
        location: 'Hà Nội, Việt Nam',
        role: 'NLP Developer',
        org: 'VCCorp',
        summary:
          'Xây dựng hệ thống lọc bình luận spam tự động cho các trang báo điện tử lớn ngay từ năm 4 đại học.',
        highlights: [
          'Phát triển mô hình Word2Vec & phân loại văn bản tích hợp RESTful API vào hệ thống CMS.',
          'Thử nghiệm xử lý dữ liệu quy mô lớn với Apache Hadoop và Spark.',
        ],
        badge: '⚡ Hệ thống NLP báo chí Production',
      },
    ],
    proof: [
      {
        kicker: 'SẢN PHẨM TỰ VẬN HÀNH · 2020 - NAY',
        title: 'Luyện Code (luyencode.net)',
        desc: 'Hệ thống chấm bài lập trình (LCOJ) tự xây dựng & vận hành từ 2020: 34.000+ tài khoản, hơn 2 triệu lượt nộp bài, phục vụ 25+ trường học và CLB.',
        url: 'https://luyencode.net',
      },
      {
        kicker: 'GIẢI THƯỞNG · GIẢI NHẤT & IEEE',
        title: 'ALQAC 2022: Truy vấn Văn bản Pháp luật',
        desc: 'Giải Nhất cuộc thi Hỏi đáp Pháp luật tự động (Task 1) tại hội nghị KSE, cùng báo cáo khoa học đăng trên IEEE.',
        url: 'https://ieeexplore.ieee.org/document/9953780',
      },
      {
        kicker: 'THÀNH TÍCH QUỐC GIA',
        title: 'Quán quân AI4VN · Giải Nhì VLSP · Giải Nhì ACM/ICPC',
        desc: 'Quán quân Hackathon AI4VN toàn quốc (2019), Giải Nhì Speech-to-Text VLSP (2019) và Giải Nhì lập trình ACM/ICPC Quốc gia (2018).',
      },
    ],
    skills: [
      {
        code: 'AI_CORE',
        title: 'Generative AI, Agents & NLP',
        items: [
          'Ứng dụng LLM & RAG Production',
          'Agentic AI & Tool Calling',
          'Document Intelligence & OCR',
          'Information Retrieval & Reranking',
          'Đánh giá AI & Guardrails',
          'Speech (ASR / TTS) & Chuẩn hoá VB',
        ],
      },
      {
        code: 'ENGINEERING',
        title: 'Ngôn ngữ & Hệ thống Backend',
        items: [
          'Python',
          'TypeScript / JavaScript',
          'Go',
          'Java & C/C++',
          'FastAPI / REST / gRPC',
          'PostgreSQL & Redis',
        ],
      },
      {
        code: 'PLATFORM',
        title: 'Cloud, Edge & Vận hành',
        items: [
          'Google Vertex AI & Cloud Build',
          'Kubernetes & Docker',
          'Cloudflare Workers / Edge',
          'Vận hành AWS / GCP',
          'CI/CD & Observability',
          'Hàng đợi xử lý bất đồng bộ',
        ],
      },
      {
        code: 'LEADERSHIP',
        title: 'Kiến trúc & Dẫn dắt đội ngũ',
        items: [
          'Thiết kế giải pháp End-to-End',
          'Dẫn dắt kỹ thuật & Mentoring',
          'Đánh giá khả thi & Giảm rủi ro',
          'Giao tiếp khách hàng quốc tế',
          'Phối hợp đa nhóm AI/BE/FE',
          'Kiểm soát chất lượng mã nguồn',
        ],
      },
    ],
    education: [
      {
        period: '2020 - 2022',
        degree: 'Thạc sĩ Khoa học Thông tin (MSc)',
        school: 'Viện Khoa học và Công nghệ Tiên tiến Nhật Bản (JAIST)',
        note: 'Học bổng danh dự Monbukagakusho. Luận văn: Neural Inverse Text Normalization.',
      },
      {
        period: '2014 - 2019',
        degree: 'Kỹ sư Công nghệ Phần mềm (BEng)',
        school: 'Đại học Điện lực (Hà Nội)',
        note: 'GPA 3.3 / 4.0 · 3 năm thành viên đội tuyển Olympic Tin học & ACM/ICPC.',
      },
    ],
    awards: [
      { year: '2025', title: 'Top 30 Nhân viên xuất sắc của năm', issuer: 'VMO Holdings' },
      { year: '2022', title: 'Giải Nhất, Cuộc thi Hỏi đáp Pháp luật Tự động (Task 1)', issuer: 'KSE / ALQAC' },
      { year: '2019', title: 'Giải Nhì, Speech-to-Text Shared Task', issuer: 'VLSP' },
      { year: '2019', title: 'Quán quân, AI4VN National Grand Finale Hackathon', issuer: 'MOST · Topica · Kambria' },
      { year: '2018', title: 'Giải Nhì, Kỳ thi Lập trình ACM/ICPC Quốc gia', issuer: 'VAIP' },
    ],
    publications: [
      {
        year: '2022',
        title: 'Miko Team: Deep Learning Approach for Legal Question Answering in ALQAC 2022',
        venue: 'IEEE · Hội nghị Quốc tế KSE',
        url: 'https://ieeexplore.ieee.org/document/9953780',
      },
      {
        year: '2022',
        title: 'Neural Inverse Text Normalization (Luận văn Thạc sĩ)',
        venue: 'Japan Advanced Institute of Science and Technology (JAIST)',
        url: 'https://hdl.handle.net/10119/18163',
      },
      {
        year: '2019',
        title: 'Zalo Vietnamese Conversational Speech Recognition (Báo cáo kỹ thuật VLSP 2019)',
        venue: 'VLSP Shared Task',
      },
    ],
  },
};

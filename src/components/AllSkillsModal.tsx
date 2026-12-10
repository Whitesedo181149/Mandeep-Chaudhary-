import { useEffect, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { SkillIconBadge } from './SkillIcons.tsx';
import type { SkillItem } from '../types.ts';

interface MasteredTool {
  name: string;
  category: 'Web & App Dev' | 'Backend & Cloud' | 'AI & Automation' | 'Design & UI/UX' | 'Video & Motion';
  proficiency: number;
  iconKey: string;
  detail: string;
}

const MASTERED_TOOLS_CATALOG: MasteredTool[] = [
  // Web & App Dev
  { name: 'JavaScript (ES6+)', category: 'Web & App Dev', proficiency: 92, iconKey: 'js', detail: 'Modern async web architecture & DOM systems' },
  { name: 'HTML5 Semantic', category: 'Web & App Dev', proficiency: 98, iconKey: 'html', detail: 'Accessible, SEO-first markup & structure' },
  { name: 'CSS3 & Animations', category: 'Web & App Dev', proficiency: 95, iconKey: 'css', detail: 'Responsive layouts, grid, flex & keyframe motion' },
  { name: 'TypeScript', category: 'Web & App Dev', proficiency: 94, iconKey: 'react', detail: 'Strict type-safe full-stack engineering' },
  { name: 'React.js 19', category: 'Web & App Dev', proficiency: 96, iconKey: 'react', detail: 'Component architecture, hooks & state management' },
  { name: 'Next.js (App Router)', category: 'Web & App Dev', proficiency: 95, iconKey: 'react', detail: 'SSR, API routes & high-conversion web apps' },
  { name: 'Tailwind CSS', category: 'Web & App Dev', proficiency: 98, iconKey: 'css', detail: 'Custom design systems & rapid responsive styling' },
  { name: 'React Native & Expo', category: 'Web & App Dev', proficiency: 90, iconKey: 'react', detail: 'Cross-platform iOS & Android mobile apps' },
  { name: 'Framer Motion', category: 'Web & App Dev', proficiency: 93, iconKey: 'design', detail: '60fps interactive gestures & layout transitions' },
  { name: 'Three.js / WebGL', category: 'Web & App Dev', proficiency: 86, iconKey: 'react', detail: 'Interactive 3D canvas & spatial web experiences' },
  { name: 'Vite & ESBuild', category: 'Web & App Dev', proficiency: 95, iconKey: 'js', detail: 'Lightning-fast bundling & module optimization' },
  { name: 'Redux Toolkit & Zustand', category: 'Web & App Dev', proficiency: 91, iconKey: 'react', detail: 'Predictable client data & cart state stores' },
  { name: 'GraphQL & Apollo', category: 'Web & App Dev', proficiency: 88, iconKey: 'react', detail: 'Declarative API queries & caching' },
  { name: 'PWA & Service Workers', category: 'Web & App Dev', proficiency: 90, iconKey: 'html', detail: 'Installable offline-ready web applications' },
  { name: 'Vue.js & Nuxt', category: 'Web & App Dev', proficiency: 85, iconKey: 'js', detail: 'Reactive frontend interfaces & SPAs' },
  { name: 'Astro', category: 'Web & App Dev', proficiency: 89, iconKey: 'html', detail: 'Zero-JS content-driven ultra-fast sites' },

  // Backend & Cloud
  { name: 'Node.js', category: 'Backend & Cloud', proficiency: 94, iconKey: 'react', detail: 'Scalable event-driven backend runtime' },
  { name: 'Express.js', category: 'Backend & Cloud', proficiency: 95, iconKey: 'js', detail: 'REST APIs, authentication & middleware pipelines' },
  { name: 'Firebase & Firestore', category: 'Backend & Cloud', proficiency: 96, iconKey: 'ai', detail: 'Real-time NoSQL database, Auth & security rules' },
  { name: 'PostgreSQL', category: 'Backend & Cloud', proficiency: 91, iconKey: 'react', detail: 'Relational schema design & complex SQL queries' },
  { name: 'MongoDB & Mongoose', category: 'Backend & Cloud', proficiency: 92, iconKey: 'react', detail: 'Document databases & aggregation pipelines' },
  { name: 'Prisma & Drizzle ORM', category: 'Backend & Cloud', proficiency: 93, iconKey: 'react', detail: 'Type-safe database migrations & queries' },
  { name: 'Supabase', category: 'Backend & Cloud', proficiency: 92, iconKey: 'ai', detail: 'Postgres backend, row-level security & storage' },
  { name: 'Stripe & Razorpay / UPI', category: 'Backend & Cloud', proficiency: 96, iconKey: 'ai', detail: 'Payment gateways, webhooks & QR checkouts' },
  { name: 'Docker & Cloud Run', category: 'Backend & Cloud', proficiency: 88, iconKey: 'react', detail: 'Containerized deployments & auto-scaling' },
  { name: 'Vercel & Netlify', category: 'Backend & Cloud', proficiency: 97, iconKey: 'react', detail: 'Edge network hosting & CI/CD pipelines' },
  { name: 'Git & GitHub Actions', category: 'Backend & Cloud', proficiency: 95, iconKey: 'react', detail: 'Version control & automated release workflows' },
  { name: 'Redis Caching', category: 'Backend & Cloud', proficiency: 87, iconKey: 'ai', detail: 'In-memory session stores & rate limiting' },
  { name: 'REST & WebSockets', category: 'Backend & Cloud', proficiency: 94, iconKey: 'js', detail: 'Real-time live sync & bi-directional events' },
  { name: 'JWT & OAuth 2.0', category: 'Backend & Cloud', proficiency: 95, iconKey: 'ai', detail: 'Secure session cookies, RBAC & Google Sign-In' },

  // AI & Automation
  { name: 'Google Gemini API', category: 'AI & Automation', proficiency: 97, iconKey: 'ai', detail: 'Multimodal AI agents, vision & structured output' },
  { name: 'OpenAI GPT-4o & Assistants', category: 'AI & Automation', proficiency: 96, iconKey: 'ai', detail: 'Custom AI chatbots, embeddings & function calling' },
  { name: 'n8n Workflow Automation', category: 'AI & Automation', proficiency: 95, iconKey: 'ai', detail: 'Self-hosted multi-step business & CRM automations' },
  { name: 'Make.com (Integromat)', category: 'AI & Automation', proficiency: 94, iconKey: 'ai', detail: 'Visual webhook routing & SaaS app integrations' },
  { name: 'Zapier Enterprise', category: 'AI & Automation', proficiency: 96, iconKey: 'ai', detail: 'Automated lead capture, email & sheet sync' },
  { name: 'LangChain & LlamaIndex', category: 'AI & Automation', proficiency: 89, iconKey: 'ai', detail: 'RAG pipelines, PDF knowledge bases & agents' },
  { name: 'WhatsApp Business Cloud API', category: 'AI & Automation', proficiency: 95, iconKey: 'ai', detail: 'Automated client alerts, chatbots & booking flows' },
  { name: 'Python Scripting', category: 'AI & Automation', proficiency: 90, iconKey: 'ai', detail: 'Data scraping, automation bots & AI backends' },
  { name: 'ElevenLabs Voice AI', category: 'AI & Automation', proficiency: 93, iconKey: 'ai', detail: 'Ultra-realistic AI voiceovers & narration' },
  { name: 'Midjourney & Flux AI', category: 'AI & Automation', proficiency: 95, iconKey: 'ai', detail: 'Editorial brand imagery & visual asset generation' },
  { name: 'Runway Gen-3 & Sora', category: 'AI & Automation', proficiency: 91, iconKey: 'video', detail: 'AI cinematic B-roll & generative video synthesis' },
  { name: 'Pinecone Vector DB', category: 'AI & Automation', proficiency: 88, iconKey: 'ai', detail: 'Semantic search & AI long-term memory' },

  // Design & UI/UX
  { name: 'Figma', category: 'Design & UI/UX', proficiency: 96, iconKey: 'figma', detail: 'Design systems, auto-layout & interactive prototypes' },
  { name: 'Canva Pro', category: 'Design & UI/UX', proficiency: 90, iconKey: 'canva', detail: 'Social brand kits, presentations & quick visuals' },
  { name: 'Adobe Photoshop', category: 'Design & UI/UX', proficiency: 93, iconKey: 'design', detail: 'Photo retouching, compositing & thumbnails' },
  { name: 'Adobe Illustrator', category: 'Design & UI/UX', proficiency: 91, iconKey: 'design', detail: 'Vector logos, custom icons & brand typography' },
  { name: 'Framer Sites', category: 'Design & UI/UX', proficiency: 94, iconKey: 'design', detail: 'Interactive no-code/low-code luxury landing pages' },
  { name: 'Webflow', category: 'Design & UI/UX', proficiency: 92, iconKey: 'design', detail: 'CMS marketing websites & custom interactions' },
  { name: 'Spline 3D', category: 'Design & UI/UX', proficiency: 87, iconKey: 'design', detail: 'Interactive 3D objects & web hero scenes' },
  { name: 'Blender 3D', category: 'Design & UI/UX', proficiency: 84, iconKey: 'design', detail: '3D product mockups, lighting & rendering' },
  { name: 'Adobe XD', category: 'Design & UI/UX', proficiency: 91, iconKey: 'design', detail: 'Wireframing & mobile app screen flows' },
  { name: 'Lottie Animations', category: 'Design & UI/UX', proficiency: 92, iconKey: 'design', detail: 'Lightweight vector micro-interactions for web/apps' },

  // Video & Motion
  { name: 'Adobe Premiere Pro', category: 'Video & Motion', proficiency: 96, iconKey: 'video', detail: 'Multi-cam cinematic editing, pacing & storytelling' },
  { name: 'Adobe After Effects', category: 'Video & Motion', proficiency: 93, iconKey: 'video', detail: 'Motion graphics, VFX compositing & kinetic titles' },
  { name: 'DaVinci Resolve Studio', category: 'Video & Motion', proficiency: 92, iconKey: 'video', detail: 'Hollywood-grade color grading & node finishing' },
  { name: 'CapCut Pro Desktop', category: 'Video & Motion', proficiency: 97, iconKey: 'video', detail: 'High-retention reels, shorts & dynamic captions' },
  { name: 'Final Cut Pro', category: 'Video & Motion', proficiency: 89, iconKey: 'video', detail: 'Fast magnetic timeline editing & ProRes mastering' },
  { name: 'Adobe Audition', category: 'Video & Motion', proficiency: 91, iconKey: 'video', detail: 'Vocal cleanup, sound design & audio mastering' },
  { name: 'Cinema 4D Lite', category: 'Video & Motion', proficiency: 85, iconKey: 'video', detail: '3D broadcast motion graphics & camera tracking' },
  { name: 'Topaz Video AI', category: 'Video & Motion', proficiency: 94, iconKey: 'video', detail: '4K/60fps upscaling, de-noising & frame interpolation' },
];

interface AllSkillsModalProps {
  isOpen: boolean;
  onClose: () => void;
  customSkills: SkillItem[];
  title: string;
}

export function AllSkillsModal({ isOpen, onClose, customSkills, title }: AllSkillsModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Merge admin's custom skills with the comprehensive catalog without duplicates
  const mergedTools: MasteredTool[] = [
    ...customSkills.map((s) => ({
      name: s.name,
      category: 'Web & App Dev' as const,
      proficiency: s.percentage,
      iconKey: s.iconKey,
      detail: `${s.category || 'Core'} mastery & production expertise`,
    })),
    ...MASTERED_TOOLS_CATALOG.filter(
      (item) => !customSkills.some((s) => item.name.toLowerCase().includes(s.name.toLowerCase()))
    ),
  ];

  const categories = ['All', 'Web & App Dev', 'Backend & Cloud', 'AI & Automation', 'Design & UI/UX', 'Video & Motion'];

  const filteredTools = mergedTools.filter((tool) => {
    const matchesCat = selectedCategory === 'All' || tool.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      tool.name.toLowerCase().includes(q) ||
      tool.detail.toLowerCase().includes(q) ||
      tool.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1F1916]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-skills-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] bg-[#FAF8F5] border border-[#E5DDD2] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-[#E5DDD2] flex flex-wrap items-center justify-between gap-4 bg-[#F5F1EB]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#5C1D24] text-[#FAF8F5] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#5C1D24] uppercase">
                COMPLETE TECH STACK &amp; MASTERY DIRECTORY
              </p>
              <h3
                id="all-skills-modal-title"
                className="font-editorial text-xl sm:text-2xl font-bold text-[#1F1916]"
              >
                {title} — Mandeep Chaudhary ({mergedTools.length}+ Mastered Tools)
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close tools directory"
            className="w-9 h-9 rounded-full bg-[#FAF8F5] border border-[#DED5C8] text-[#1F1916] hover:bg-[#5C1D24] hover:text-[#FAF8F5] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs & Search */}
        <div className="px-5 sm:px-6 py-3.5 border-b border-[#E5DDD2] bg-[#FAF8F5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#5C1D24] text-[#FAF8F5]'
                    : 'bg-[#F5F1EB] text-[#6E625B] hover:text-[#1F1916]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-[#8A7D74] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any tool or skill..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#DED5C8] text-xs text-[#1F1916] focus:outline-none focus:border-[#5C1D24]"
            />
          </div>
        </div>

        {/* Centered Tool Cards Grid */}
        <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredTools.map((tool, index) => (
            <div
              key={`${tool.name}-${index}`}
              className="editorial-card editorial-card-hover rounded-2xl p-5 flex flex-col items-center justify-center text-center"
            >
              <div className="flex items-center justify-center mx-auto">
                <SkillIconBadge iconKey={tool.iconKey} name={tool.name} />
              </div>

              <h4 className="mt-3 font-sans text-sm font-semibold text-[#1F1916] text-center">
                {tool.name}
              </h4>

              <p className="mt-1 text-[11px] text-[#6E625B] text-center leading-relaxed">
                {tool.detail}
              </p>

              <div className="mt-3 w-full h-1.5 rounded-full bg-[#EFE9E0] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#5C1D24]"
                  style={{ width: `${Math.min(100, Math.max(0, tool.proficiency))}%` }}
                />
              </div>

              <p className="mt-2 text-xs font-semibold text-[#5C1D24] tabular-nums text-center">
                {tool.proficiency}% Mastery
              </p>
            </div>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#E5DDD2] bg-[#F5F1EB] flex items-center justify-between text-xs text-[#6E625B]">
          <span>
            Showing <strong className="text-[#1F1916] tabular-nums">{filteredTools.length}</strong> mastered tools &amp; technologies
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#5C1D24] text-[#FAF8F5] font-semibold hover:bg-[#451319] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

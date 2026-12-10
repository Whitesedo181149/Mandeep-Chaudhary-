import { Code2, Cpu, Film, Layers, Palette, Sparkles } from 'lucide-react';

export function SkillIconBadge({ iconKey, name }: { iconKey: string; name: string }) {
  const key = (iconKey || name || '').toLowerCase();

  if (key.includes('js') || key.includes('javascript')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#F7DF1E] text-[#1F1916] flex items-end justify-end p-1.5 font-sans font-bold text-sm tracking-tight shadow-xs">
        JS
      </div>
    );
  }
  if (key.includes('html')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#E34F26] text-white flex items-center justify-center font-sans font-bold text-xs tracking-tight shadow-xs">
        HTML5
      </div>
    );
  }
  if (key.includes('css')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#1572B6] text-white flex items-center justify-center font-sans font-bold text-xs tracking-tight shadow-xs">
        CSS3
      </div>
    );
  }
  if (key.includes('canva')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#00C4CC] to-[#5B3FD9] text-white flex items-center justify-center font-editorial italic font-bold text-sm shadow-xs">
        Canva
      </div>
    );
  }
  if (key.includes('figma')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#1F1916] flex items-center justify-center shadow-xs">
        <svg viewBox="0 0 24 36" className="w-5 h-7" fill="none" aria-hidden="true">
          <path d="M6 36a6 6 0 0 0 6-6v-6H6a6 6 0 0 0 0 12Z" fill="#0ACF83" />
          <path d="M0 18a6 6 0 0 1 6-6h6v12H6a6 6 0 0 1-6-6Z" fill="#A259FF" />
          <path d="M0 6a6 6 0 0 1 6-6h6v12H6a6 6 0 0 1-6-6Z" fill="#F24E1E" />
          <path d="M12 0h6a6 6 0 1 1 0 12h-6V0Z" fill="#FF7262" />
          <path d="M24 18a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z" fill="#1ABCFE" />
        </svg>
      </div>
    );
  }
  if (key.includes('ai') || key.includes('automation')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center">
        <Cpu className="w-5 h-5" />
      </div>
    );
  }
  if (key.includes('video') || key.includes('premiere') || key.includes('after')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center">
        <Film className="w-5 h-5" />
      </div>
    );
  }
  if (key.includes('design') || key.includes('ui')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center">
        <Palette className="w-5 h-5" />
      </div>
    );
  }
  if (key.includes('react') || key.includes('next') || key.includes('node')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center">
        <Layers className="w-5 h-5" />
      </div>
    );
  }
  if (key.includes('more')) {
    return (
      <div className="w-11 h-11 rounded-xl bg-[#5C1D24] text-[#FAF8F5] flex items-center justify-center">
        <Sparkles className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div className="w-11 h-11 rounded-xl bg-[#5C1D24]/10 text-[#5C1D24] flex items-center justify-center">
      <Code2 className="w-5 h-5" />
    </div>
  );
}

import type { ReactNode } from 'react';

interface HoverHintProps {
  hint: string;
  children: ReactNode;
  className?: string;
}

export default function HoverHint({ hint, children, className = '' }: HoverHintProps) {
  return (
    <div className={`group relative ${className}`}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-0 z-50 mb-1 w-max max-w-64 border-[2px] border-black bg-black px-2 py-1 font-sans text-[10px] leading-snug text-white opacity-0 shadow-[2px_2px_0px_#999] transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {hint}
      </span>
    </div>
  );
}

import React, { useEffect, useRef, forwardRef } from 'react';

interface SvgViewProps {
  code: string;
  onSvgReady?: (svgEl: SVGSVGElement | null) => void;
}

export const SvgView = forwardRef<HTMLDivElement, SvgViewProps>(({ code, onSvgReady }, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !code) return;

    // Sanitize SVG: strip script tags, event attributes, dangerous links
    const clean = code
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/on\w+\s*=\s*"[^"]*"/gi, '')
      .replace(/on\w+\s*=\s*'[^']*'/gi, '')
      .replace(/xlink:href\s*=\s*"(?!#)[^"]*"/gi, '');

    containerRef.current.innerHTML = clean;
    const svgEl = containerRef.current.querySelector('svg');
    if (svgEl) {
      svgEl.style.maxWidth = '100%';
      svgEl.style.height = 'auto';
      svgEl.style.display = 'block';
      svgEl.style.margin = '0 auto';
      if (onSvgReady) onSvgReady(svgEl as unknown as SVGSVGElement);
    }
  }, [code, onSvgReady]);

  return (
    <div ref={ref} className="p-4 bg-white dark:bg-slate-900 rounded-xl flex items-center justify-center overflow-x-auto">
      <div ref={containerRef} className="w-full flex justify-center" />
    </div>
  );
});

SvgView.displayName = 'SvgView';

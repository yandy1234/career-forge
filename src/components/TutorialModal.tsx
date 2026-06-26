import React from 'react';

interface Props {
  title: string;
  content: React.ReactNode;
  onClose: () => void;
}

export function TutorialModal({ title, content, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E2723]/80 px-4 backdrop-blur-sm">
      <div className="card-pixel max-w-md w-full relative animate-fade-in border-[#8B5A2B]">
        <h3 className="font-pixel text-[#8B5A2B] text-xl mb-4 text-glow">📖 【新手引导】<br/><br/>{title}</h3>
        <div className="font-terminal text-[#3E2723] mb-6 space-y-2 text-base leading-relaxed font-bold">
          {content}
        </div>
        <div className="flex justify-end">
          <button className="btn-pixel-accent" onClick={onClose}>我明白了</button>
        </div>
      </div>
    </div>
  );
}
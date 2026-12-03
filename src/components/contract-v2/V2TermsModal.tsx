'use client';

import React from 'react';
import { CONTRACT_POLICY_CONFIG } from '@/config/contractPolicy';
import { X } from 'lucide-react';

interface V2TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const V2TermsModal: React.FC<V2TermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E6E3DC] rounded-2xl max-w-lg w-full max-h-[82vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#F1EFEA] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#191918]">
              디어메모리 표준 촬영 계약 약관
            </h3>
            <p className="text-xs text-[#8C8881]">
              버전 {CONTRACT_POLICY_CONFIG.version}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-full text-[#78746E] hover:bg-[#F3F1EC] hover:text-[#191918] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto space-y-4 text-xs text-[#57534E] leading-relaxed">
          {CONTRACT_POLICY_CONFIG.sections.map((section) => (
            <div
              key={section.id}
              className="pb-3.5 border-b border-[#F1EFEA] last:border-none"
            >
              <h4 className="font-semibold text-[#191918] mb-1">{section.title}</h4>
              <p className="whitespace-pre-line break-keep">{section.content}</p>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-[#F1EFEA] bg-[#FAFAF8]">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-10 rounded-xl bg-[#191918] hover:bg-[#2C2B29] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};

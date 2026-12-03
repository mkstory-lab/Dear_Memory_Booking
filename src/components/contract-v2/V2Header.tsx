'use client';

import React from 'react';

export type V2Step = 'home' | 'terms' | 'package' | 'info' | 'confirm' | 'success';

interface V2HeaderProps {
  step: V2Step;
  maxReachedIndex: number;
  onGoStep: (step: V2Step) => void;
  onOpenTermsModal: () => void;
}

const FLOW_STEPS: { key: V2Step; label: string }[] = [
  { key: 'terms', label: '1. 약관' },
  { key: 'package', label: '2. 상품·할인' },
  { key: 'info', label: '3. 정보입력' },
  { key: 'confirm', label: '4. 확인' },
];

export const V2Header: React.FC<V2HeaderProps> = ({
  step,
  maxReachedIndex,
  onGoStep,
  onOpenTermsModal,
}) => {
  const currentIndex = FLOW_STEPS.findIndex((s) => s.key === step);
  const showProgress = currentIndex !== -1;

  return (
    <header className="bg-[#FAFAF8]/95 backdrop-blur border-b border-[#ECEAE4] sticky top-0 z-30">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onGoStep('home')}
          className="text-left group flex items-baseline gap-2 cursor-pointer"
        >
          <span className="text-[15px] font-semibold tracking-[0.22em] text-[#191918]">
            DEAR MEMORY
          </span>
          <span className="text-xs text-[#8C8881] hidden sm:inline">
            Wedding Photography
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenTermsModal}
          className="text-xs text-[#78746E] hover:text-[#191918] underline underline-offset-4 transition-colors cursor-pointer"
        >
          약관 보기
        </button>
      </div>

      {showProgress && (
        <div className="border-t border-[#F1EFEA] bg-white">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 sm:gap-3.5 text-xs overflow-x-auto whitespace-nowrap">
            {FLOW_STEPS.map((item, idx) => {
              const isCurrent = idx === currentIndex;
              const isReachable = idx <= maxReachedIndex && idx <= currentIndex;
              return (
                <React.Fragment key={item.key}>
                  {idx > 0 && <span className="text-[#D5D1CA]">/</span>}
                  <button
                    type="button"
                    disabled={!isReachable && !isCurrent}
                    onClick={() => {
                      if (isReachable) onGoStep(item.key);
                    }}
                    className={`transition-colors ${
                      isCurrent
                        ? 'text-[#191918] font-semibold cursor-default'
                        : isReachable
                        ? 'text-[#8E795E] hover:text-[#191918] font-medium cursor-pointer'
                        : 'text-[#B5B0A8] cursor-default'
                    }`}
                  >
                    {item.label}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};

'use client';

import React, { useState } from 'react';
import { PriceCalculationResult } from '@/types/contract';
import { formatKRW } from '@/lib/pricing';
import { ChevronUp, ChevronDown } from 'lucide-react';

interface V2StickyBarProps {
  pricing: PriceCalculationResult;
  ctaLabel: string;
  onNext: () => void;
}

export const V2StickyBar: React.FC<V2StickyBarProps> = ({
  pricing,
  ctaLabel,
  onNext,
}) => {
  const [expanded, setExpanded] = useState(false);

  const discountLabel =
    pricing.immediateDiscountTotal > 0
      ? `(-${(pricing.immediateDiscountTotal / 10000).toLocaleString('ko-KR')}만 할인 적용)`
      : '';

  return (
    <div className="sticky bottom-0 z-30 bg-white/95 backdrop-blur border-t border-[#E6E3DC]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 space-y-2.5">
        {expanded && (
          <div className="p-3.5 rounded-xl bg-[#FAFAF8] border border-[#ECEAE4] text-xs space-y-1.5">
            <div className="flex justify-between text-[#6E6A64]">
              <span>기본 패키지</span>
              <span className="tabular-nums text-[#191918] font-medium">
                {formatKRW(pricing.basePrice)}
              </span>
            </div>
            {pricing.optionTotal > 0 && (
              <div className="flex justify-between text-[#6E6A64]">
                <span>추가 옵션</span>
                <span className="tabular-nums text-[#191918] font-medium">
                  +{formatKRW(pricing.optionTotal)}
                </span>
              </div>
            )}
            {pricing.immediateDiscountTotal > 0 && (
              <div className="flex justify-between text-[#8E795E]">
                <span>즉시 할인</span>
                <span className="tabular-nums font-medium">
                  -{formatKRW(pricing.immediateDiscountTotal)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1.5 border-t border-[#E6E3DC] text-[#78746E]">
              <span>계약금 / 잔금</span>
              <span className="tabular-nums">
                {formatKRW(pricing.depositAmount)} / {formatKRW(pricing.balanceAmount)}
              </span>
            </div>
            {pricing.futureCashbackTotal > 0 && (
              <div className="flex justify-between text-[#8E795E]">
                <span>후기 페이백 예정</span>
                <span className="tabular-nums font-medium">
                  최대 {formatKRW(pricing.futureCashbackTotal)}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-left cursor-pointer"
          >
            <span className="text-xs text-[#8C8881] flex items-center gap-1">
              <span>
                예상 계약금액{' '}
                {discountLabel && (
                  <span className="text-[#8E795E] font-medium">{discountLabel}</span>
                )}
              </span>
              {expanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </span>
            <span className="text-lg font-bold text-[#191918] tabular-nums block">
              {formatKRW(pricing.contractTotal)}
            </span>
          </button>

          <button
            type="button"
            onClick={onNext}
            className="h-10 px-5 rounded-xl bg-[#191918] hover:bg-[#2C2B29] text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer"
          >
            {ctaLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

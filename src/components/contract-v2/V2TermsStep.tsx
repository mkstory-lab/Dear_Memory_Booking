'use client';

import React, { useState, useEffect, useRef } from 'react';
import { CONTRACT_POLICY_CONFIG } from '@/config/contractPolicy';
import { Check, AlertCircle } from 'lucide-react';

interface V2TermsStepProps {
  termsAgreed: boolean;
  onAgreeChange: (agreed: boolean) => void;
  onProceed: () => void;
}

export const V2TermsStep: React.FC<V2TermsStepProps> = ({
  termsAgreed,
  onAgreeChange,
  onProceed,
}) => {
  const [termsDetailOpen, setTermsDetailOpen] = useState(true);
  const [hasReadTerms, setHasReadTerms] = useState(termsAgreed);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const termsBoxRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!termsDetailOpen || hasReadTerms) return;
    const anchorEl = bottomAnchorRef.current;
    const boxEl = termsBoxRef.current;
    if (!anchorEl || !boxEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasReadTerms(true);
          setWarningMessage(null);
        }
      },
      {
        root: boxEl,
        rootMargin: '0px 0px 60px 0px',
        threshold: 0.1,
      }
    );

    observer.observe(anchorEl);
    return () => observer.disconnect();
  }, [termsDetailOpen, hasReadTerms]);

  const handleTermsScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (hasReadTerms) return;
    const target = e.currentTarget;
    if (target.scrollTop + target.clientHeight >= target.scrollHeight - 60) {
      setHasReadTerms(true);
      setWarningMessage(null);
    }
  };

  const handleMarkAsRead = () => {
    setHasReadTerms(true);
    setWarningMessage(null);
  };

  const handleAgreeClick = () => {
    if (!hasReadTerms) {
      if (!termsDetailOpen) {
        setTermsDetailOpen(true);
      }
      setWarningMessage(
        '위 표준 약관 전문 박스를 맨 아래까지 스크롤하여 읽어주셔야 필수 동의 체크가 활성화됩니다.'
      );
      setTimeout(() => {
        termsBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
      return;
    }

    const next = !termsAgreed;
    onAgreeChange(next);
    if (next) {
      setWarningMessage(null);
    }
  };

  const handleProceed = () => {
    if (!hasReadTerms) {
      handleAgreeClick();
      return;
    }
    if (!termsAgreed) {
      setWarningMessage('필수 약관 동의 체크박스를 선택해 주세요.');
      return;
    }
    setWarningMessage(null);
    onProceed();
  };

  return (
    <section className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <span className="text-xs font-semibold text-[#8E795E]">STEP 1 / 3</span>
        <h2 className="text-xl font-semibold tracking-tight text-[#191918]">
          계약 약관 확인 및 동의
        </h2>
        <p className="text-xs text-[#6E6A64] break-keep">
          핵심 규정을 요약해 드립니다. 아래 표준 약관 전문을 끝까지 읽어주시면 동의 체크가 활성화됩니다.
        </p>
      </div>

      {/* 핵심 규정 4줄 요약 */}
      <div className="bg-white border border-[#E6E3DC] rounded-2xl divide-y divide-[#F1EFEA]">
        <div className="p-4 flex gap-3.5">
          <span className="text-xs font-semibold text-[#8E795E] w-5 pt-0.5 shrink-0 tabular-nums">
            01
          </span>
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-sm text-[#191918]">계약금 30만원 · 스케줄 확정</p>
            <p className="text-[#6E6A64] leading-relaxed break-keep">
              계약 신청서 제출 후 24시간 이내 계약금 30만원 입금 시 예식 스케줄이 확정됩니다.
            </p>
          </div>
        </div>

        <div className="p-4 flex gap-3.5">
          <span className="text-xs font-semibold text-[#8E795E] w-5 pt-0.5 shrink-0 tabular-nums">
            02
          </span>
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-sm text-[#191918]">환불 및 위약금 규정</p>
            <p className="text-[#6E6A64] leading-relaxed break-keep">
              입금 후 72시간 이내 취소 시 전액 환불되며, 이후 취소 시 잔여 기간별 위약금(90일 전 계약금 / 60~90일 50% / 30~60일 70% / 30일 내 80%)이 적용됩니다.
            </p>
          </div>
        </div>

        <div className="p-4 flex gap-3.5">
          <span className="text-xs font-semibold text-[#8E795E] w-5 pt-0.5 shrink-0 tabular-nums">
            03
          </span>
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-sm text-[#191918]">원본 3중 백업 및 3개월 보관</p>
            <p className="text-[#6E6A64] leading-relaxed break-keep">
              촬영 데이터는 3중 백업으로 관리되며, 원본 전달일 기준 3개월간 보관됩니다.
            </p>
          </div>
        </div>

        <div className="p-4 flex gap-3.5">
          <span className="text-xs font-semibold text-[#8E795E] w-5 pt-0.5 shrink-0 tabular-nums">
            04
          </span>
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-sm text-[#191918]">납품 사양 및 수정 안내</p>
            <p className="text-[#6E6A64] leading-relaxed break-keep">
              JPG(장축 3,000px) 이메일 제공 · 수령 기점 1주일 이내 수정 요청 가능.
            </p>
          </div>
        </div>
      </div>

      {/* 표준 약관 전문 스크롤 열람 영역 + 필수 동의 체크박스 */}
      <div className="bg-white border border-[#E6E3DC] rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-[#191918] truncate">
              표준 약관 전문 (제1조 ~ 제13조)
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium shrink-0 transition-colors ${
                hasReadTerms
                  ? 'bg-[#E8F3EC] text-[#26653E] font-semibold'
                  : 'bg-[#F3F1EC] text-[#8C8881]'
              }`}
            >
              {hasReadTerms ? '✓ 열람 완료' : '스크롤 열람 필요'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setTermsDetailOpen((prev) => !prev)}
            className="text-xs font-semibold text-[#191918] underline underline-offset-4 shrink-0 cursor-pointer"
          >
            {termsDetailOpen ? '전문 접기' : '전문 펼쳐보기'}
          </button>
        </div>

        {termsDetailOpen && (
          <div
            ref={termsBoxRef}
            onScroll={handleTermsScroll}
            className="bg-[#F8F7F4] rounded-xl p-4 max-h-64 overflow-y-auto text-xs text-[#57534E] space-y-3.5 leading-relaxed border border-[#E6E3DC]"
          >
            {CONTRACT_POLICY_CONFIG.sections.map((section) => (
              <div key={section.id}>
                <p className="font-semibold text-[#191918] mb-0.5">{section.title}</p>
                <p className="whitespace-pre-line break-keep">{section.content}</p>
              </div>
            ))}

            <p className="text-[11px] text-[#78746E] pt-1 border-t border-[#E6E3DC] break-keep">
              {CONTRACT_POLICY_CONFIG.privacyNotice}
            </p>

            <div
              ref={bottomAnchorRef}
              className="pt-3 border-t border-[#E6E3DC] flex items-center justify-between gap-2"
            >
              <span className="text-xs font-medium text-[#78746E]">
                제1조 ~ 제13조 전문의 끝입니다.
              </span>
              <button
                type="button"
                onClick={handleMarkAsRead}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                  hasReadTerms
                    ? 'bg-[#26653E] text-white cursor-default'
                    : 'bg-[#191918] hover:bg-[#2C2B29] text-white cursor-pointer'
                }`}
              >
                {hasReadTerms ? '✓ 확인 완료됨' : '열람 완료 확인'}
              </button>
            </div>
          </div>
        )}

        {warningMessage && (
          <div className="p-3 rounded-xl bg-[#FAF4EB] border border-[#E8D7BE] text-xs text-[#7A5B32] flex items-start gap-2 break-keep leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#8E795E]" />
            <span>{warningMessage}</span>
          </div>
        )}

        <div
          role="checkbox"
          aria-checked={termsAgreed}
          aria-disabled={!hasReadTerms}
          tabIndex={0}
          onClick={handleAgreeClick}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              handleAgreeClick();
            }
          }}
          className={`flex items-start gap-3 pt-3 border-t border-[#F1EFEA] transition-opacity select-none ${
            hasReadTerms ? 'opacity-100 cursor-pointer' : 'opacity-50 cursor-not-allowed'
          }`}
        >
          <span
            className={`w-5 h-5 mt-0.5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
              termsAgreed
                ? 'border-[#191918] bg-[#191918] text-white'
                : hasReadTerms
                ? 'border-[#191918] bg-white text-transparent'
                : 'border-[#D4D0C8] bg-[#F3F1EC] text-transparent'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>

          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-medium text-[#191918] break-keep">
              <span className="text-[#B84A39] font-semibold mr-1">[필수]</span>
              계약 약관(제1조~제13조) 및 운영 정책을 모두 읽었으며 이에 동의합니다.
            </p>
            <p className="text-xs text-[#8C8881] mt-0.5">
              {!hasReadTerms
                ? '약관 전문을 끝까지 스크롤하면 체크할 수 있습니다.'
                : termsAgreed
                ? '필수 약관에 동의하셨습니다.'
                : '체크박스를 눌러 동의해 주세요.'}
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleProceed}
        className={`w-full h-12 rounded-xl text-white text-sm font-semibold transition-colors cursor-pointer ${
          hasReadTerms && termsAgreed
            ? 'bg-[#191918] hover:bg-[#2C2B29] shadow-sm'
            : 'bg-[#CFCBC3] hover:bg-[#C2BEB5]'
        }`}
      >
        동의하고 다음 단계로
      </button>
    </section>
  );
};

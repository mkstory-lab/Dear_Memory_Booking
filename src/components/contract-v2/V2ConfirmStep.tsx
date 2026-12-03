'use client';

import React from 'react';
import { ContractFormData, PriceCalculationResult } from '@/types/contract';
import { getProductById } from '@/config/products';
import { getOptionById } from '@/config/options';
import { formatKRW } from '@/lib/pricing';
import { AlertCircle } from 'lucide-react';

interface V2ConfirmStepProps {
  formData: ContractFormData;
  pricing: PriceCalculationResult;
  isSubmitting: boolean;
  submitError: string | null;
  onEditInfo: () => void;
  onEditPackage: () => void;
  onSubmit: () => void;
}

export const V2ConfirmStep: React.FC<V2ConfirmStepProps> = ({
  formData,
  pricing,
  isSubmitting,
  submitError,
  onEditInfo,
  onEditPackage,
  onSubmit,
}) => {
  const product = getProductById(formData.productId);
  const selectedOptions = formData.optionIds
    .map((id) => getOptionById(id))
    .filter((o): o is NonNullable<typeof o> => Boolean(o));

  const dateFormatted = formData.weddingDate.replace(/-/g, '.');
  const snsSummary = [
    formData.instagramId && `인스타 @${formData.instagramId.replace(/^@/, '')}`,
    formData.blogUrl && `블로그 ${formData.blogUrl}`,
  ]
    .filter(Boolean)
    .join(' / ');

  return (
    <section className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <span className="text-xs font-semibold text-[#8E795E]">FINAL CHECK</span>
        <h2 className="text-xl font-semibold tracking-tight text-[#191918]">
          계약 신청서 최종 확인
        </h2>
        <p className="text-xs text-[#6E6A64] break-keep">
          제출하시면 대표 확인 후 이메일로 PDF 계약서를 보내드리며, 메일 확인 후 계약금(30만원)을 입금해 주시면 됩니다.
        </p>
      </div>

      {/* 명세서 단일 카드 */}
      <div className="bg-white border border-[#E6E3DC] rounded-2xl overflow-hidden">
        {/* 상단 예식 요약 헤더 */}
        <div className="p-5 bg-[#F6F5F1] border-b border-[#E6E3DC] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base font-semibold text-[#191918] break-keep">
              {formData.groomName} · {formData.brideName} 고객님
            </p>
            <p className="text-xs text-[#6E6A64] mt-0.5 break-keep">
              {dateFormatted}
              {pricing.isSunday ? ' (일)' : ''} {formData.weddingTime} · {formData.weddingVenue} ({formData.weddingHall})
            </p>
          </div>
          <button
            type="button"
            onClick={onEditInfo}
            disabled={isSubmitting}
            className="text-xs text-[#78746E] hover:text-[#191918] underline underline-offset-4 shrink-0 cursor-pointer"
          >
            정보 수정
          </button>
        </div>

        {/* 금액 정산 내역 */}
        <div className="p-5 space-y-2.5 text-xs border-b border-[#F1EFEA]">
          <div className="flex justify-between items-center gap-3">
            <span className="font-medium text-sm text-[#191918]">
              {product?.name} ({product?.subtitle})
            </span>
            <span className="font-medium text-sm text-[#191918] tabular-nums shrink-0">
              {formatKRW(pricing.basePrice)}
            </span>
          </div>

          {selectedOptions.map((opt) => (
            <div key={opt.id} className="flex justify-between items-center gap-3 text-[#6E6A64]">
              <span>+ {opt.name}</span>
              <span className="tabular-nums shrink-0">+{formatKRW(opt.price)}</span>
            </div>
          ))}

          {pricing.isSunday && (
            <div className="flex justify-between items-center gap-3 text-[#8E795E]">
              <span>일요일 예식 프로모션</span>
              <span className="tabular-nums shrink-0">-100,000원</span>
            </div>
          )}

          {formData.portfolioConsent && (
            <div className="flex justify-between items-center gap-3 text-[#8E795E]">
              <span>사진 공개 감사 할인</span>
              <span className="tabular-nums shrink-0">-100,000원</span>
            </div>
          )}

          {formData.partnerDiscount && (
            <div className="flex justify-between items-center gap-3 text-[#8E795E]">
              <span className="break-keep">짝꿍 추천 할인 ({formData.partnerName})</span>
              <span className="tabular-nums shrink-0">-50,000원</span>
            </div>
          )}

          <div className="pt-3.5 border-t border-[#191918] flex items-baseline justify-between gap-3">
            <span className="text-sm font-semibold text-[#191918]">최종 계약금액</span>
            <span className="text-2xl font-bold text-[#191918] tabular-nums">
              {formatKRW(pricing.contractTotal)}
            </span>
          </div>

          <div className="bg-[#FAFAF8] rounded-xl p-3.5 space-y-1.5 text-xs border border-[#ECEAE4]">
            <div className="flex justify-between gap-3">
              <span className="text-[#78746E]">계약금 (PDF 계약서 메일 확인 후 입금)</span>
              <span className="font-semibold text-[#191918] tabular-nums shrink-0">
                {formatKRW(pricing.depositAmount)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#78746E]">잔금 (예식 1주일 전)</span>
              <span className="font-medium text-[#191918] tabular-nums shrink-0">
                {formatKRW(pricing.balanceAmount)}
              </span>
            </div>
            {pricing.futureCashbackTotal > 0 && (
              <div className="flex justify-between gap-3 pt-1.5 border-t border-[#ECEAE4] text-[#8E795E]">
                <span>후기 이벤트 참여 시 페이백 예정</span>
                <span className="font-semibold tabular-nums shrink-0">
                  최대 {formatKRW(pricing.futureCashbackTotal)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 고객 및 요청사항 요약 */}
        <div className="p-5 space-y-2.5 text-xs text-[#6E6A64]">
          <div className="flex justify-between gap-4">
            <span className="text-[#8C8881] shrink-0">수신 이메일</span>
            <span className="text-[#191918] font-medium text-right break-all">
              {formData.email}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#8C8881] shrink-0">연락처</span>
            <span className="text-[#191918] text-right">
              신랑 {formData.groomPhone} / 신부 {formData.bridePhone}
            </span>
          </div>
          {formData.makeupLocation && (
            <div className="flex justify-between gap-4">
              <span className="text-[#8C8881] shrink-0">메이크업 샵</span>
              <span className="text-[#191918] text-right break-keep">
                {formData.makeupLocation}
              </span>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <span className="text-[#8C8881] shrink-0">직계 가족</span>
            <span className="text-[#191918] text-right break-keep">
              신랑({formData.groomFamilyMembers}) / 신부({formData.brideFamilyMembers})
            </span>
          </div>
          {formData.referralSource && (
            <div className="flex justify-between gap-4">
              <span className="text-[#8C8881] shrink-0">알게 된 경로</span>
              <span className="text-[#191918] text-right break-keep">
                {formData.referralSource}
              </span>
            </div>
          )}
          {snsSummary && (
            <div className="flex justify-between gap-4">
              <span className="text-[#8C8881] shrink-0">SNS</span>
              <span className="text-[#191918] text-right break-all">{snsSummary}</span>
            </div>
          )}

          <div className="pt-2 border-t border-[#F1EFEA] space-y-2">
            <div>
              <span className="text-[#8C8881] block mb-0.5">촬영 요청사항</span>
              <p className="text-[#191918] whitespace-pre-wrap leading-relaxed bg-[#FAFAF8] p-2.5 rounded-lg border border-[#ECEAE4]">
                {formData.shootRequestNotes}
              </p>
            </div>
            <div>
              <span className="text-[#8C8881] block mb-0.5">보정 요청사항</span>
              <p className="text-[#191918] whitespace-pre-wrap leading-relaxed bg-[#FAFAF8] p-2.5 rounded-lg border border-[#ECEAE4]">
                {formData.retouchRequestNotes}
              </p>
            </div>
            {formData.requestNotes && (
              <div>
                <span className="text-[#8C8881] block mb-0.5">기타 요청사항</span>
                <p className="text-[#191918] whitespace-pre-wrap leading-relaxed bg-[#FAFAF8] p-2.5 rounded-lg border border-[#ECEAE4]">
                  {formData.requestNotes}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {submitError && (
        <div className="p-3.5 rounded-xl bg-[#FDF2F0] border border-[#F2C9C2] text-xs text-[#A33627] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="break-keep leading-relaxed">{submitError}</span>
        </div>
      )}

      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={onEditPackage}
          disabled={isSubmitting}
          className="h-12 px-4 rounded-xl border border-[#DFDCD5] bg-white hover:bg-[#F5F4F0] text-xs font-semibold text-[#57534E] transition-colors disabled:opacity-50 cursor-pointer"
        >
          상품 변경
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="flex-1 h-12 rounded-xl bg-[#191918] hover:bg-[#2C2B29] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>제출 중...</span>
            </>
          ) : (
            <span>계약정보 제출하기</span>
          )}
        </button>
      </div>
    </section>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { ContractFormData, PriceCalculationResult } from '@/types/contract';
import { calculateContractPrice, formatKRW } from '@/lib/pricing';
import { getProductById, PRODUCTS_CONFIG } from '@/config/products';
import { getOptionById, OPTIONS_CONFIG } from '@/config/options';
import {
  Check,
  Edit3,
  Send,
  AlertTriangle,
  SlidersHorizontal,
  FileCheck,
  Download,
  Tag,
  Calculator,
} from 'lucide-react';
import { ContractDocument } from '@/components/pdf/ContractDocument';
import { exportContractToPdfAndJpg, triggerFileDownload } from '@/lib/pdfGenerator';

interface RepresentativeReviewViewProps {
  adminRevision?: number;
  adminRevisionSettlement?: {
    paid: number;
    deposit: number;
    benefitDeduction: number;
    legacyPartnerDiscount: boolean;
  };
  onRevisionSent?: () => void;
  token: string;
  contractId: string;
  initialData: ContractFormData;
  initialPricing: PriceCalculationResult;
  isAlreadySent: boolean;
  sentAt?: string;
  contractNumber?: string;
}

interface ManualAdjustmentControlProps {
  manualAmount: number;
  manualAmountInput: string;
  manualReason: string;
  targetTotalInput: string;
  basePlusOptionsMinusDiscounts: number;
  contractTotal: number;
  onAmountChange: (amount: number) => void;
  onAmountInputChange: (raw: string) => void;
  onReasonChange: (reason: string) => void;
  onTargetTotalChange: (target: string) => void;
  onReset: () => void;
}

const ManualAdjustmentControl: React.FC<ManualAdjustmentControlProps> = ({
  manualAmount,
  manualAmountInput,
  manualReason,
  targetTotalInput,
  basePlusOptionsMinusDiscounts,
  contractTotal,
  onAmountChange,
  onAmountInputChange,
  onReasonChange,
  onTargetTotalChange,
  onReset,
}) => {
  return (
    <div className="p-4 bg-[#FAFAF8] border border-[#E6E3DC] rounded-2xl space-y-3.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#8E795E]" />
          <span className="font-semibold text-[#191918] text-xs sm:text-sm">
            대표 특별 할인 및 금액 직접 조정
          </span>
        </div>
        {manualAmount !== 0 && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs text-[#B84A39] hover:text-[#98382A] font-semibold underline underline-offset-4 cursor-pointer"
          >
            조정 초기화
          </button>
        )}
      </div>

      <p className="text-xs text-[#78746E] leading-relaxed break-keep">
        대체공휴일 할인, 지인 할인 등 대표 재량으로 계약 총액을 직접 할인하거나 변경할 수 있습니다.
      </p>

      {/* 추천 사유 빠른 선택 */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] text-[#8C8881] font-medium mr-1">빠른 사유:</span>
        {['지인 특별 할인', '대체공휴일 할인', '프로모션 추가 할인', '일정 조정 감사'].map((reason) => (
          <button
            key={reason}
            type="button"
            onClick={() => onReasonChange(reason)}
            className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors cursor-pointer ${
              manualReason === reason
                ? 'bg-[#191918] text-white border-[#191918] font-medium'
                : 'bg-white text-[#57534E] border-[#DFDCD5] hover:border-[#191918]'
            }`}
          >
            {reason}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <label className="block text-[11px] font-medium text-[#57534E] mb-1">
            할인 / 조정 사유 (계약서 표기)
          </label>
          <input
            type="text"
            placeholder="예: 지인 특별 할인, 대체공휴일 등"
            value={manualReason}
            onChange={(e) => onReasonChange(e.target.value)}
            className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs text-[#191918]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#57534E] mb-1">
            할인 / 조정 금액 (원, 할인은 마이너스)
          </label>
          <input
            type="text"
            placeholder="예: -50000, -100000"
            value={manualAmountInput}
            onChange={(e) => {
              const normalized = e.target.value.replace(/[\u2212\u2013\u2014]/g, '-');
              const hasLeadingMinus = normalized.trimStart().startsWith('-');
              const digits = normalized.replace(/[^0-9]/g, '');
              const nextInput = hasLeadingMinus ? `-${digits}` : digits;
              onAmountInputChange(nextInput);
              onTargetTotalChange('');
              const parsed = digits ? parseInt(digits, 10) : 0;
              const val = hasLeadingMinus ? -parsed : parsed;
              onAmountChange(val);
              if (!manualReason && val !== 0) onReasonChange('대표 특별 할인');
            }}
            onBlur={() => {
              if (manualAmount === 0) {
                onAmountInputChange('');
              } else {
                onAmountInputChange(String(manualAmount));
              }
            }}
            className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs text-[#191918] font-semibold tabular-nums"
          />
        </div>
      </div>

      {/* 최종 계약금액 직접 지정으로 맞추기 */}
      <div className="pt-2.5 border-t border-[#E6E3DC] flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
        <div className="flex items-center gap-1.5 text-[11px] text-[#6E6A64]">
          <Calculator className="w-3.5 h-3.5 text-[#8E795E]" />
          <span>
            또는 <strong className="text-[#191918]">최종 계약금액 직접 입력</strong>:
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            type="text"
            placeholder="예: 1100000"
            value={targetTotalInput}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^0-9]/g, '');
              onTargetTotalChange(raw);
              if (raw) {
                const targetNum = parseInt(raw, 10);
                const diff = targetNum - basePlusOptionsMinusDiscounts;
                onAmountChange(diff);
                onAmountInputChange(diff !== 0 ? String(diff) : '');
                if (!manualReason) onReasonChange('대표 특별 금액 조정');
              }
            }}
            className="w-36 h-9 px-2.5 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-lg text-xs font-semibold text-right tabular-nums text-[#191918]"
          />
          <span className="text-xs font-medium text-[#191918]">원</span>
        </div>
      </div>

      {manualAmount !== 0 && (
        <div className="p-2.5 bg-[#E8F3EC] border border-[#C6E2CF] rounded-xl text-xs text-[#26653E] flex items-center justify-between font-medium">
          <span>
            ✓ {manualReason || '특별 조정'}:{' '}
            <strong>
              {manualAmount > 0 ? `+${formatKRW(manualAmount)}` : formatKRW(manualAmount)}
            </strong>{' '}
            적용 중
          </span>
          <span className="font-semibold tabular-nums">최종 {formatKRW(contractTotal)}</span>
        </div>
      )}
    </div>
  );
};

export const RepresentativeReviewView: React.FC<RepresentativeReviewViewProps> = ({
  token,
  contractId,
  adminRevision,
  adminRevisionSettlement,
  onRevisionSent,
  initialData,
  initialPricing,
  isAlreadySent: initialAlreadySent,
  sentAt: initialSentAt,
  contractNumber: initialContractNumber,
}) => {
  const [formData, setFormData] = useState<ContractFormData>(initialData);
  const [isEditing, setIsEditing] = useState(adminRevision !== undefined);
  const [isAlreadySent, setIsAlreadySent] = useState(initialAlreadySent);
  const [sentAt, setSentAt] = useState(initialSentAt);
  const [contractNumber, setContractNumber] = useState(initialContractNumber || 'DM-TEMP');

  const [manualAmount, setManualAmount] = useState<number>(initialData.manualAdjustment?.amount || 0);
  const [manualAmountInput, setManualAmountInput] = useState<string>(
    initialData.manualAdjustment?.amount ? String(initialData.manualAdjustment.amount) : ''
  );
  const [manualReason, setManualReason] = useState<string>(initialData.manualAdjustment?.reason || '');
  const [targetTotalInput, setTargetTotalInput] = useState<string>('');

  const [pricing, setPricing] = useState<PriceCalculationResult>(initialPricing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [closedNotice, setClosedNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const generatedPdfBlobRef = useRef<Blob | null>(null);

  useEffect(() => {
    void import('html2canvas');
    void import('jspdf');
  }, []);

  useEffect(() => {
    const updatedPricing = calculateContractPrice({
      productId: formData.productId,
      optionIds: formData.optionIds,
      weddingDate: formData.weddingDate,
      partnerDiscount: formData.partnerDiscount,
      partnerName: formData.partnerName,
      portfolioConsent: formData.portfolioConsent,
      reviewContractCashback: formData.reviewContractCashback,
      reviewMainCashback: formData.reviewMainCashback,
      manualAdjustment:
        manualAmount !== 0
          ? {
              amount: manualAmount,
              reason: manualReason.trim() || (manualAmount < 0 ? '지인 특별 할인' : '대표 특약 금액 조정'),
            }
          : undefined,
    });
    setPricing(
      adminRevisionSettlement
        ? {
            ...updatedPricing,
            depositAmount: adminRevisionSettlement.deposit,
            balanceAmount: Math.max(0, updatedPricing.contractTotal - adminRevisionSettlement.deposit),
          }
        : updatedPricing
    );
  }, [formData, manualAmount, manualReason, adminRevisionSettlement]);

  const handleApproveAndSend = async () => {
    if (isAlreadySent || isSubmitting) return;
    if (
      adminRevision !== undefined &&
      !window.confirm('수정 계약서를 고객과 대표에게 발송하시겠습니까? 기존 계약서는 보존됩니다.')
    ) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      let pdfBase64 = '';
      let jpgBase64 = '';
      try {
        const docResult = await exportContractToPdfAndJpg('review-contract-doc-preview', contractNumber);
        generatedPdfBlobRef.current = docResult.pdfBlob;
        pdfBase64 = docResult.pdfBase64;
        jpgBase64 = docResult.jpgBase64 || '';
        if (adminRevision !== undefined && jpgBase64.startsWith('data:image/png')) {
          const img = new Image();
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('JPG 변환 실패'));
            img.src = jpgBase64;
          });
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('JPG 변환 실패');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          jpgBase64 = canvas.toDataURL('image/jpeg', 0.95);
        }
      } catch {
        throw new Error('계약서 PDF를 생성하지 못했습니다. 새로고침한 뒤 다시 시도해 주세요.');
      }

      const res = await fetch(
        adminRevision === undefined ? '/api/approve-and-send' : '/api/referrals/admin/contract-revision',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            ...(adminRevision === undefined ? {} : { contractId, expectedRevision: adminRevision }),
            updatedData: {
              ...formData,
              manualAdjustment:
                manualAmount !== 0
                  ? {
                      amount: manualAmount,
                      reason:
                        manualReason.trim() ||
                        (manualAmount < 0 ? '지인 특별 할인' : '대표 특약 금액 조정'),
                    }
                  : undefined,
            },
            pdfBase64,
            jpgBase64,
          }),
        }
      );

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.error || '계약서 발송에 실패했습니다.');
      }

      setContractNumber(result.contractNumber);
      setIsAlreadySent(true);
      setSentAt(new Date().toISOString());
      setSendSuccess(true);
      if (adminRevision !== undefined) onRevisionSent?.();
      if (result.warning) setErrorMessage(result.warning);
    } catch (err: any) {
      setErrorMessage(err.message || '발송 처리 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const weddingDateFormatted = formData.weddingDate.replace(/-/g, '.');
  const product = getProductById(formData.productId);
  const selectedOptionObjects = formData.optionIds
    .map((id) => getOptionById(id))
    .filter((o): o is NonNullable<typeof o> => Boolean(o));
  const basePlusOptionsMinusDiscounts =
    (pricing.basePrice || 0) + (pricing.optionTotal || 0) - (pricing.immediateDiscountTotal || 0);

  const snsSummary = [
    formData.instagramId && `인스타 @${formData.instagramId.replace(/^@/, '')}`,
    formData.blogUrl && `블로그 ${formData.blogUrl}`,
  ]
    .filter(Boolean)
    .join(' / ');

  return (
    <>
      {isAlreadySent && !sendSuccess ? (
        <div className="max-w-xl mx-auto my-8 p-7 sm:p-8 bg-white border border-[#E6E3DC] rounded-2xl text-center space-y-5 animate-fade-in">
          <div className="w-12 h-12 rounded-full bg-[#F3F1EC] text-[#191918] flex items-center justify-center mx-auto">
            <FileCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wider text-[#8E795E] uppercase">
              ALREADY SENT
            </p>
            <h2 className="text-xl font-semibold text-[#191918]">
              이미 발송이 완료된 계약건입니다
            </h2>
          </div>

          <div className="p-4 bg-[#FAFAF8] border border-[#ECEAE4] rounded-xl text-xs space-y-1.5 text-left text-[#6E6A64]">
            <div className="flex justify-between">
              <span className="text-[#8C8881]">계약번호</span>
              <span className="font-semibold text-[#191918] tabular-nums">{contractNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8C8881]">발송일시</span>
              <span className="text-[#191918]">
                {sentAt ? new Date(sentAt).toLocaleString('ko-KR') : '확인 완료'}
              </span>
            </div>
          </div>

          <p className="text-xs text-[#78746E] leading-relaxed break-keep">
            고객({formData.email}) 및 대표 이메일로 계약서 PDF가 이미 발송되었습니다. 중복 발송을 방지하기 위해 추가 발송이 제한됩니다.
          </p>
        </div>
      ) : sendSuccess ? (
        <div className="max-w-xl mx-auto my-8 p-7 sm:p-8 bg-white border border-[#E6E3DC] rounded-2xl text-center space-y-6 animate-fade-in">
          <div className="w-12 h-12 rounded-full bg-[#191918] text-white flex items-center justify-center mx-auto">
            <Check className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wider text-[#8E795E] uppercase">
              {adminRevision === undefined ? 'FINAL CONTRACT SENT' : 'REVISION SENT'}
            </p>
            <h2 className="text-xl font-semibold text-[#191918]">
              {adminRevision === undefined ? '최종 계약서 발송 완료' : '수정 계약서 발송 완료'}
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6A64] break-keep leading-relaxed">
              고객(<strong className="text-[#191918]">{formData.email}</strong>)
              {adminRevision === undefined
                ? ' 및 대표 메일로 계약서 PDF 발송이 시작되었습니다.'
                : '에게 수정 계약서 PDF가 발송되었습니다.'}
            </p>
            {adminRevision === undefined && (
              <p className="text-xs text-[#78746E] break-keep leading-relaxed">
                지금 창을 닫으셔도 고객 메일 발송, 드라이브 저장, 캘린더 등록이 서버 백그라운드에서 계속 진행됩니다.
              </p>
            )}
          </div>

          <div className="p-4 bg-[#FAFAF8] border border-[#ECEAE4] rounded-xl text-xs space-y-2 text-left text-[#6E6A64]">
            <div className="flex justify-between gap-3">
              <span className="text-[#8C8881]">계약번호</span>
              <span className="font-semibold text-[#191918] tabular-nums">{contractNumber}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#8C8881]">예식일시</span>
              <span className="text-[#191918]">
                {weddingDateFormatted} {formData.weddingTime}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#8C8881]">신랑 · 신부</span>
              <span className="text-[#191918]">
                {formData.groomName} · {formData.brideName}
              </span>
            </div>
            <div className="flex justify-between gap-3 border-t border-[#E6E3DC] pt-2 font-semibold">
              <span className="text-[#191918]">최종 계약금액</span>
              <span className="text-[#191918] tabular-nums">{formatKRW(pricing.contractTotal)}</span>
            </div>
          </div>

          {adminRevision !== undefined && errorMessage && (
            <p className="text-xs text-[#B84A39]">{errorMessage}</p>
          )}

          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={async () => {
                try {
                  const fileName = `${contractNumber}_${formData.groomName}_${formData.brideName}_촬영계약서.pdf`;
                  if (generatedPdfBlobRef.current) {
                    triggerFileDownload(generatedPdfBlobRef.current, fileName);
                    return;
                  }
                  const res = await exportContractToPdfAndJpg(
                    'review-contract-doc-preview',
                    contractNumber
                  );
                  generatedPdfBlobRef.current = res.pdfBlob;
                  triggerFileDownload(res.pdfBlob, fileName);
                } catch {
                  alert('PDF 다운로드 중 오류가 발생했습니다.');
                }
              }}
              className="inline-flex items-center justify-center gap-2 px-5 h-11 bg-[#191918] hover:bg-[#2C2B29] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>계약서 PDF 다운로드 보관</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.close();
                  setTimeout(() => setClosedNotice(true), 200);
                }
              }}
              className="inline-flex items-center justify-center px-5 h-11 bg-white hover:bg-[#F5F4F0] text-[#57534E] border border-[#DFDCD5] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              창 닫기
            </button>
          </div>

          {closedNotice && (
            <p className="text-xs text-[#8C8881] break-keep">
              창이 자동으로 닫히지 않는 경우 브라우저 상단의 탭 닫기를 눌러주세요.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-in pb-8">
          {/* 상단 타이틀 및 수정 토글 */}
          <div className="flex items-end justify-between gap-3">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#8E795E]">CONTRACT REVIEW</span>
              <h2 className="text-xl font-semibold tracking-tight text-[#191918]">
                계약서 발송 확인 및 검토
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className={`px-3.5 h-9 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                isEditing
                  ? 'bg-[#191918] text-white border-[#191918]'
                  : 'bg-white text-[#191918] border-[#DFDCD5] hover:border-[#191918]'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditing ? '수정 완료' : '내용 수정'}</span>
            </button>
          </div>

          {errorMessage && (
            <div className="p-3.5 bg-[#FDF2F0] border border-[#F2C9C2] rounded-xl text-xs text-[#A33627] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="break-keep leading-relaxed">{errorMessage}</span>
            </div>
          )}

          {/* V2 에디토리얼 명세서 단일 카드 */}
          <div className="bg-white border border-[#E6E3DC] rounded-2xl overflow-hidden">
            {/* 상단 고객/예식 요약 헤더 */}
            <div className="p-5 bg-[#F6F5F1] border-b border-[#E6E3DC] space-y-1">
              <h3 className="text-base sm:text-lg font-semibold text-[#191918]">
                {formData.groomName} · {formData.brideName} 고객님
              </h3>
              <p className="text-xs text-[#6E6A64] break-keep">
                {weddingDateFormatted}
                {pricing.isSunday ? ' (일)' : ''} {formData.weddingTime} · {formData.weddingVenue} (
                {formData.weddingHall})
              </p>
              <p className="text-xs text-[#78746E] break-all pt-0.5">
                신랑 {formData.groomPhone} · 신부 {formData.bridePhone} · {formData.email}
              </p>
            </div>

            {/* 1. 내용 수정 모드 폼 */}
            {isEditing && (
              <div className="p-5 bg-[#FAFAF8] border-b border-[#E6E3DC] space-y-4 text-xs">
                <h4 className="font-semibold text-[#191918] text-sm flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-[#8E795E]" />
                  <span>계약 내용 수정 (수정 시 금액 자동 재계산)</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#57534E] font-medium mb-1">신랑 성명</label>
                    <input
                      type="text"
                      value={formData.groomName}
                      disabled={adminRevision !== undefined}
                      onChange={(e) => setFormData({ ...formData, groomName: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs disabled:bg-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#57534E] font-medium mb-1">신랑 연락처</label>
                    <input
                      type="text"
                      value={formData.groomPhone}
                      onChange={(e) => setFormData({ ...formData, groomPhone: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[#57534E] font-medium mb-1">
                      신랑 직계 가족구성원
                    </label>
                    <input
                      type="text"
                      value={formData.groomFamilyMembers || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, groomFamilyMembers: e.target.value })
                      }
                      placeholder="예: 부모님, 누나 1명"
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#57534E] font-medium mb-1">신부 성명</label>
                    <input
                      type="text"
                      value={formData.brideName}
                      disabled={adminRevision !== undefined}
                      onChange={(e) => setFormData({ ...formData, brideName: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs disabled:bg-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#57534E] font-medium mb-1">신부 연락처</label>
                    <input
                      type="text"
                      value={formData.bridePhone}
                      onChange={(e) => setFormData({ ...formData, bridePhone: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[#57534E] font-medium mb-1">
                      신부 직계 가족구성원
                    </label>
                    <input
                      type="text"
                      value={formData.brideFamilyMembers || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, brideFamilyMembers: e.target.value })
                      }
                      placeholder="예: 부모님, 남동생 1명"
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[#57534E] font-medium mb-1">
                      계약서 수신 이메일
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      disabled={adminRevision !== undefined}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl font-medium text-xs disabled:bg-[#F3F1EC]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E6E3DC]">
                  <div>
                    <label className="block text-[#57534E] font-medium mb-1">예식일자</label>
                    <input
                      type="date"
                      value={formData.weddingDate}
                      disabled={adminRevision !== undefined}
                      onChange={(e) => setFormData({ ...formData, weddingDate: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs disabled:bg-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#57534E] font-medium mb-1">예식시간</label>
                    <input
                      type="time"
                      value={formData.weddingTime}
                      disabled={adminRevision !== undefined}
                      onChange={(e) => setFormData({ ...formData, weddingTime: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs disabled:bg-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#57534E] font-medium mb-1">웨딩홀</label>
                    <input
                      type="text"
                      value={formData.weddingVenue}
                      disabled={adminRevision !== undefined}
                      onChange={(e) => setFormData({ ...formData, weddingVenue: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs disabled:bg-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#57534E] font-medium mb-1">홀명칭</label>
                    <input
                      type="text"
                      value={formData.weddingHall}
                      disabled={adminRevision !== undefined}
                      onChange={(e) => setFormData({ ...formData, weddingHall: e.target.value })}
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs disabled:bg-[#F3F1EC]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[#57534E] font-medium mb-1">
                      메이크업 장소 / in, out 시간
                    </label>
                    <input
                      type="text"
                      value={formData.makeupLocation || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, makeupLocation: e.target.value })
                      }
                      placeholder="예: 꼼나나 비앙 / in 07:00, out 10:30 (미정이면 미정)"
                      className="w-full h-10 px-3 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs"
                    />
                  </div>
                </div>

                {/* 촬영 상품 변경 */}
                <div className="pt-3 border-t border-[#E6E3DC]">
                  <label className="block text-[#57534E] mb-1.5 font-medium">촬영 상품 변경</label>
                  <div className="grid grid-cols-2 gap-2">
                    {PRODUCTS_CONFIG.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, productId: p.id })}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          formData.productId === p.id
                            ? 'bg-white border-2 border-[#191918]'
                            : 'bg-white border-[#DFDCD5] hover:border-[#8C8881]'
                        }`}
                      >
                        <div className="font-semibold text-[#191918]">{p.name}</div>
                        <div className="text-[11px] text-[#78746E] tabular-nums">
                          {formatKRW(p.basePrice)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 추가 옵션 토글 */}
                <div className="pt-3 border-t border-[#E6E3DC]">
                  <label className="block text-[#57534E] mb-1.5 font-medium">추가 옵션</label>
                  <div className="grid grid-cols-2 gap-2">
                    {OPTIONS_CONFIG.map((opt) => {
                      const hasOpt = formData.optionIds.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const newOpts = hasOpt
                              ? formData.optionIds.filter((id) => id !== opt.id)
                              : [...formData.optionIds, opt.id];
                            setFormData({ ...formData, optionIds: newOpts });
                          }}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            hasOpt
                              ? 'bg-white border-2 border-[#191918]'
                              : 'bg-white border-[#DFDCD5] hover:border-[#8C8881]'
                          }`}
                        >
                          <div className="font-medium text-[#191918]">{opt.name}</div>
                          <div className="text-[11px] text-[#78746E] tabular-nums">
                            +{formatKRW(opt.price)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 할인 및 동의 */}
                <div className="pt-3 border-t border-[#E6E3DC] space-y-2">
                  <label className="block text-[#57534E] mb-1 font-medium">할인 및 동의</label>
                  <label className="flex items-center gap-2 cursor-pointer text-[#191918]">
                    <input
                      type="checkbox"
                      checked={formData.partnerDiscount}
                      disabled={adminRevision !== undefined}
                      onChange={(e) =>
                        setFormData({ ...formData, partnerDiscount: e.target.checked })
                      }
                      className="rounded accent-[#191918]"
                    />
                    <span>짝꿍 할인 (-50,000원)</span>
                  </label>
                  {formData.partnerDiscount && (
                    <input
                      type="text"
                      placeholder="짝꿍 성함"
                      value={formData.partnerName}
                      disabled={adminRevision !== undefined}
                      onChange={(e) => setFormData({ ...formData, partnerName: e.target.value })}
                      className="w-full h-9 px-3 bg-white border border-[#DFDCD5] rounded-xl text-xs disabled:bg-[#F3F1EC]"
                    />
                  )}

                  <label className="flex items-center gap-2 cursor-pointer text-[#191918]">
                    <input
                      type="checkbox"
                      checked={formData.portfolioConsent}
                      onChange={(e) =>
                        setFormData({ ...formData, portfolioConsent: e.target.checked })
                      }
                      className="rounded accent-[#191918]"
                    />
                    <span>사진 공개 감사 할인 (-100,000원)</span>
                  </label>
                </div>

                {/* 대표 특별 할인 및 금액 직접 조정 */}
                <div className="pt-3 border-t border-[#E6E3DC]">
                  <ManualAdjustmentControl
                    manualAmount={manualAmount}
                    manualAmountInput={manualAmountInput}
                    manualReason={manualReason}
                    targetTotalInput={targetTotalInput}
                    basePlusOptionsMinusDiscounts={basePlusOptionsMinusDiscounts}
                    contractTotal={pricing.contractTotal}
                    onAmountChange={(amt) => setManualAmount(amt)}
                    onAmountInputChange={(raw) => setManualAmountInput(raw)}
                    onReasonChange={(rsn) => setManualReason(rsn)}
                    onTargetTotalChange={(tgt) => setTargetTotalInput(tgt)}
                    onReset={() => {
                      setManualAmount(0);
                      setManualAmountInput('');
                      setManualReason('');
                      setTargetTotalInput('');
                    }}
                  />
                </div>

                {/* 세부 요청사항 및 참고정보 */}
                <div className="pt-3 border-t border-[#E6E3DC] space-y-3">
                  <label className="block text-[#57534E] font-medium">
                    세부 요청사항 및 참고정보
                  </label>
                  <div>
                    <label className="block text-[#78746E] mb-1">촬영 시 요청사항</label>
                    <textarea
                      rows={2}
                      value={formData.shootRequestNotes || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, shootRequestNotes: e.target.value })
                      }
                      placeholder="예: 신부 좌측 얼굴 선호, 양가 부모님 사진 다양하게"
                      className="w-full p-2.5 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#78746E] mb-1">후보정 시 요청사항</label>
                    <textarea
                      rows={2}
                      value={formData.retouchRequestNotes || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, retouchRequestNotes: e.target.value })
                      }
                      placeholder="예: 자연스러운 피부톤, 체형 라인 보정"
                      className="w-full p-2.5 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#78746E] mb-1">기타 요청사항</label>
                    <textarea
                      rows={2}
                      value={formData.requestNotes || ''}
                      onChange={(e) => setFormData({ ...formData, requestNotes: e.target.value })}
                      placeholder="추가 전달사항"
                      className="w-full p-2.5 bg-white border border-[#DFDCD5] focus:border-[#191918] focus:outline-none rounded-xl text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[#78746E] mb-1">알게 된 경로</label>
                      <input
                        type="text"
                        value={formData.referralSource || ''}
                        onChange={(e) =>
                          setFormData({ ...formData, referralSource: e.target.value })
                        }
                        placeholder="인스타그램, 블로그 등"
                        className="w-full h-9 px-2.5 bg-white border border-[#DFDCD5] rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[#78746E] mb-1">인스타그램 ID</label>
                      <input
                        type="text"
                        value={formData.instagramId || ''}
                        onChange={(e) => setFormData({ ...formData, instagramId: e.target.value })}
                        placeholder="@아이디"
                        className="w-full h-9 px-2.5 bg-white border border-[#DFDCD5] rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[#78746E] mb-1">블로그 주소</label>
                      <input
                        type="text"
                        value={formData.blogUrl || ''}
                        onChange={(e) => setFormData({ ...formData, blogUrl: e.target.value })}
                        placeholder="블로그 URL"
                        className="w-full h-9 px-2.5 bg-white border border-[#DFDCD5] rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. 금액 정산 내역 */}
            <div className="p-5 space-y-2.5 text-xs border-b border-[#F1EFEA]">
              <div className="flex justify-between items-center gap-3">
                <span className="font-medium text-sm text-[#191918]">
                  {product?.name} ({product?.subtitle})
                </span>
                <span className="font-medium text-sm text-[#191918] tabular-nums shrink-0">
                  {formatKRW(pricing.basePrice)}
                </span>
              </div>

              {selectedOptionObjects.length > 0 ? (
                selectedOptionObjects.map((opt) => (
                  <div key={opt.id} className="flex justify-between items-center gap-3 text-[#6E6A64]">
                    <span>+ {opt.name}</span>
                    <span className="tabular-nums shrink-0">+{formatKRW(opt.price)}</span>
                  </div>
                ))
              ) : (
                <div className="flex justify-between items-center text-[#8C8881]">
                  <span>추가 옵션</span>
                  <span>없음</span>
                </div>
              )}

              {pricing.isSunday && (
                <div className="flex justify-between items-center gap-3 text-[#8E795E]">
                  <span>일요일 예식 특별 할인</span>
                  <span className="tabular-nums shrink-0">-100,000원</span>
                </div>
              )}

              {formData.partnerDiscount && (
                <div className="flex justify-between items-center gap-3 text-[#8E795E]">
                  <span className="break-keep">
                    짝꿍 추천 할인 {formData.partnerName ? `(${formData.partnerName})` : ''}
                  </span>
                  <span className="tabular-nums shrink-0">-50,000원</span>
                </div>
              )}

              {formData.portfolioConsent && (
                <div className="flex justify-between items-center gap-3 text-[#8E795E]">
                  <span>사진 공개 감사 할인 (포트폴리오)</span>
                  <span className="tabular-nums shrink-0">-100,000원</span>
                </div>
              )}

              {pricing.manualAdjustmentAmount !== 0 && (
                <div className="flex justify-between items-center gap-3 text-[#8E795E] font-medium">
                  <span>
                    {manualReason.trim() ||
                      (pricing.manualAdjustmentAmount < 0 ? '지인 특별 할인' : '수동 금액 조정')}
                  </span>
                  <span className="tabular-nums shrink-0">
                    {pricing.manualAdjustmentAmount > 0 ? '+' : ''}
                    {formatKRW(pricing.manualAdjustmentAmount)}
                  </span>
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
                  <span className="text-[#78746E]">계약금 (PDF 발송 후 입금 안내)</span>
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
                    <span>후기 이벤트 (잔금 차감 또는 페이백)</span>
                    <span className="font-semibold tabular-nums shrink-0">
                      최대 {formatKRW(pricing.futureCashbackTotal)}
                    </span>
                  </div>
                )}
              </div>

              {adminRevisionSettlement && (
                <div className="p-3.5 bg-[#F6F5F1] border border-[#E6E3DC] rounded-xl text-xs space-y-1.5 text-[#57534E]">
                  <div className="flex justify-between">
                    <span>기존 확인 입금액</span>
                    <strong className="text-[#191918] tabular-nums">
                      {formatKRW(adminRevisionSettlement.paid)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>변경 후 정산 잔금</span>
                    <strong className="text-[#191918] tabular-nums">
                      {formatKRW(
                        Math.max(
                          0,
                          pricing.contractTotal +
                            (formData.partnerDiscount && !adminRevisionSettlement.legacyPartnerDiscount
                              ? 50000
                              : 0) -
                            adminRevisionSettlement.paid -
                            adminRevisionSettlement.benefitDeduction
                        )
                      )}
                    </strong>
                  </div>
                  <p className="text-[11px] text-[#78746E]">
                    입금 기록과 기존 추천 혜택은 변경되지 않습니다.
                  </p>
                </div>
              )}
            </div>

            {/* 3. 대표 수동 특약 금액 조정 카드 (상시 노출) */}
            {!isEditing && (
              <div className="p-5 border-b border-[#F1EFEA]">
                <ManualAdjustmentControl
                  manualAmount={manualAmount}
                  manualAmountInput={manualAmountInput}
                  manualReason={manualReason}
                  targetTotalInput={targetTotalInput}
                  basePlusOptionsMinusDiscounts={basePlusOptionsMinusDiscounts}
                  contractTotal={pricing.contractTotal}
                  onAmountChange={(amt) => setManualAmount(amt)}
                  onAmountInputChange={(raw) => setManualAmountInput(raw)}
                  onReasonChange={(rsn) => setManualReason(rsn)}
                  onTargetTotalChange={(tgt) => setTargetTotalInput(tgt)}
                  onReset={() => {
                    setManualAmount(0);
                    setManualAmountInput('');
                    setManualReason('');
                    setTargetTotalInput('');
                  }}
                />
              </div>
            )}

            {/* 4. 고객 신청 세부 정보 */}
            <div className="p-5 space-y-2.5 text-xs text-[#6E6A64]">
              <h4 className="font-semibold text-[#191918] pb-1">고객 신청 세부 정보</h4>

              {formData.makeupLocation && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#8C8881] shrink-0">메이크업 샵</span>
                  <span className="text-[#191918] text-right break-keep">
                    {formData.makeupLocation}
                  </span>
                </div>
              )}
              {(formData.groomFamilyMembers || formData.brideFamilyMembers) && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#8C8881] shrink-0">직계 가족</span>
                  <span className="text-[#191918] text-right break-keep">
                    {[
                      formData.groomFamilyMembers && `신랑(${formData.groomFamilyMembers})`,
                      formData.brideFamilyMembers && `신부(${formData.brideFamilyMembers})`,
                    ]
                      .filter(Boolean)
                      .join(' / ')}
                  </span>
                </div>
              )}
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

              {(formData.shootRequestNotes ||
                formData.retouchRequestNotes ||
                formData.requestNotes) && (
                <div className="pt-2 border-t border-[#F1EFEA] space-y-2">
                  {formData.shootRequestNotes && (
                    <div>
                      <span className="text-[#8C8881] block mb-0.5">촬영 시 요청사항</span>
                      <p className="text-[#191918] whitespace-pre-wrap leading-relaxed bg-[#FAFAF8] p-2.5 rounded-lg border border-[#ECEAE4]">
                        {formData.shootRequestNotes}
                      </p>
                    </div>
                  )}
                  {formData.retouchRequestNotes && (
                    <div>
                      <span className="text-[#8C8881] block mb-0.5">후보정 시 요청사항</span>
                      <p className="text-[#191918] whitespace-pre-wrap leading-relaxed bg-[#FAFAF8] p-2.5 rounded-lg border border-[#ECEAE4]">
                        {formData.retouchRequestNotes}
                      </p>
                    </div>
                  )}
                  {formData.requestNotes && (
                    <div>
                      <span className="text-[#8C8881] block mb-0.5">기타 요청사항</span>
                      <p className="text-[#191918] whitespace-pre-wrap leading-relaxed bg-[#FAFAF8] p-2.5 rounded-lg border border-[#ECEAE4]">
                        {formData.requestNotes}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 발송 액션 버튼 */}
          <div className="pt-1 space-y-2">
            <button
              type="button"
              onClick={handleApproveAndSend}
              disabled={isSubmitting || isAlreadySent}
              className="w-full h-14 bg-[#191918] hover:bg-[#2C2B29] text-white rounded-2xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>계약서 PDF 생성 및 발송 중...</span>
                </div>
              ) : (
                <>
                  <span>
                    {adminRevision === undefined
                      ? '최종 계약서 발송하기'
                      : '수정 계약서 재발송하기'}
                  </span>
                  <Send className="w-4 h-4" />
                </>
              )}
            </button>
            <p className="text-center text-xs text-[#8C8881]">
              최종 발송 버튼 클릭 시 PDF가 생성되어 고객 및 대표 메일로 즉시 자동 전송됩니다.
            </p>
          </div>
        </div>
      )}

      {/* 백그라운드 계약서 렌더링 (PDF/JPG 캡처 소스: DOM 상에 상시 존재하되 화면 밖 배치) */}
      <div
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          zIndex: -100,
          pointerEvents: 'none',
          opacity: 1,
        }}
        aria-hidden="true"
      >
        <ContractDocument
          id="review-contract-doc-preview"
          contractNumber={contractNumber}
          data={{
            ...formData,
            manualAdjustment:
              manualAmount !== 0
                ? {
                    amount: manualAmount,
                    reason:
                      manualReason.trim() ||
                      (manualAmount < 0 ? '지인 특별 할인' : '대표 특약 금액 조정'),
                  }
                : undefined,
          }}
          pricing={pricing}
        />
      </div>
    </>
  );
};

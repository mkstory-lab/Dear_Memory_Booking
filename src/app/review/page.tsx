'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { RepresentativeReviewView } from '@/components/review/RepresentativeReviewView';
import { ContractFormData, PriceCalculationResult } from '@/types/contract';
import { AlertTriangle, Loader2 } from 'lucide-react';

function ReviewPageContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [contractData, setContractData] = useState<{
    contractId: string;
    data: ContractFormData;
    pricing: PriceCalculationResult;
    isAlreadySent: boolean;
    sentAt?: string;
    contractNumber?: string;
    isPreviewMode?: boolean;
  } | null>(null);

  useEffect(() => {
    // 서버로 GET 요청하여 토큰 복호화 및 데이터 조회 (주의: 절대 발송 처리 안 됨!)
    const fetchContractDetails = async () => {
      try {
        const url = token
          ? `/api/review-contract?token=${encodeURIComponent(token)}`
          : '/api/review-contract';
        const res = await fetch(url);
        const result = await res.json();

        if (!res.ok || !result.success) {
          throw new Error(result.error || '계약 정보를 불러올 수 없습니다.');
        }

        setContractData({
          contractId: result.contractId,
          data: result.data,
          pricing: result.pricing,
          isAlreadySent: result.isAlreadySent,
          sentAt: result.sentAt,
          contractNumber: result.contractNumber,
          isPreviewMode: result.isPreviewMode,
        });
      } catch (err: any) {
        setError(err.message || '데이터를 불러오는 중 오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchContractDetails();
  }, [token]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#191918] antialiased">
      {/* V2 미니멀 브랜드 헤더 */}
      <header className="bg-[#FAFAF8]/95 backdrop-blur border-b border-[#ECEAE4] sticky top-0 z-30">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-[15px] font-semibold tracking-[0.22em] text-[#191918]">
              DEAR MEMORY
            </span>
            <span className="text-xs text-[#8C8881] hidden sm:inline">
              Wedding Photography
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#F3F1EC] text-[#57534E] text-xs font-medium shrink-0">
            계약서 검토 · 발송
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-8">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3 text-[#8C8881]">
            <Loader2 className="w-7 h-7 animate-spin text-[#191918]" />
            <p className="text-xs">보안 토큰을 검증하고 계약정보를 불러오는 중입니다...</p>
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto my-12 p-6 bg-white border border-[#F2C9C2] rounded-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#FDF2F0] text-[#B84A39] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#191918]">확인 링크 접근 오류</h3>
            <p className="text-xs text-[#6E6A64] leading-relaxed break-keep">{error}</p>
          </div>
        ) : contractData ? (
          <>
            {contractData.isPreviewMode && (
              <div className="mb-6 p-4 bg-white border border-[#E6E3DC] rounded-2xl flex items-start gap-2.5 text-xs text-[#6E6A64]">
                <span className="px-2 py-0.5 bg-[#191918] text-white font-semibold rounded text-[11px] shrink-0">
                  화면 테스트 모드
                </span>
                <span className="leading-relaxed break-keep">
                  이메일 승인 링크 없이 <strong>/review</strong> 주소로 직접 접속하셨습니다. 화면 점검 및 PDF 테스트를 위해{' '}
                  <strong className="text-[#191918]">강태양 · 이지은</strong> 고객님의 샘플 데이터로 표시됩니다.
                </span>
              </div>
            )}
            <RepresentativeReviewView
              token={token || 'preview-mode-token'}
              contractId={contractData.contractId}
              initialData={contractData.data}
              initialPricing={contractData.pricing}
              isAlreadySent={contractData.isAlreadySent}
              sentAt={contractData.sentAt}
              contractNumber={contractData.contractNumber}
            />
          </>
        ) : null}
      </main>

      {/* V2 미니멀 푸터 */}
      <footer className="border-t border-[#ECEAE4] py-8 bg-[#FAFAF8] text-center text-xs text-[#8C8881]">
        <p>DEAR MEMORY FOR BOOKING &bull; 대표 전용 승인 페이지</p>
      </footer>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAF8] text-[#191918]">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
      }
    >
      <ReviewPageContent />
    </Suspense>
  );
}

'use client';

import React from 'react';
import { PRODUCTS_CONFIG } from '@/config/products';
import { OPTIONS_CONFIG } from '@/config/options';
import { formatKRW } from '@/lib/pricing';
import { Check } from 'lucide-react';

interface V2PackageStepProps {
  productId: string;
  optionIds: string[];
  portfolioConsent: boolean;
  sundayActive: boolean;
  hasWeddingDate: boolean;
  partnerName: string;
  reviewContractCashback: boolean;
  reviewMainCashback: boolean;
  onSelectProduct: (id: string) => void;
  onToggleOption: (id: string) => void;
  onTogglePortfolio: () => void;
  onToggleSundayPreview: () => void;
  onChangePartnerName: (value: string) => void;
  onToggleReviewContract: () => void;
  onToggleReviewMain: () => void;
  onBack: () => void;
  onNext: () => void;
}

export const V2PackageStep: React.FC<V2PackageStepProps> = ({
  productId,
  optionIds,
  portfolioConsent,
  sundayActive,
  hasWeddingDate,
  partnerName,
  reviewContractCashback,
  reviewMainCashback,
  onSelectProduct,
  onToggleOption,
  onTogglePortfolio,
  onToggleSundayPreview,
  onChangePartnerName,
  onToggleReviewContract,
  onToggleReviewMain,
  onBack,
  onNext,
}) => {
  const renderCheckbox = (checked: boolean) => (
    <span
      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
        checked
          ? 'border-[#191918] bg-[#191918] text-white'
          : 'border-[#D4D0C8] bg-white text-transparent'
      }`}
    >
      <Check className="w-3.5 h-3.5 stroke-[3]" />
    </span>
  );

  return (
    <section className="space-y-7 animate-fade-in">
      <div className="space-y-1">
        <span className="text-xs font-semibold text-[#8E795E]">STEP 2 / 3</span>
        <h2 className="text-xl font-semibold tracking-tight text-[#191918]">
          상품 및 할인 선택
        </h2>
        <p className="text-xs text-[#6E6A64] break-keep">
          스냅 + 원판(신부대기실~연회장)은 모든 패키지에 기본 포함됩니다.
        </p>
      </div>

      {/* A. 기본 패키지 선택 */}
      <div className="space-y-2.5">
        <label className="text-xs font-semibold text-[#57534E] block">
          기본 패키지 선택 *
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PRODUCTS_CONFIG.map((product) => {
            const isSelected = productId === product.id;
            const isPlus = product.isPlusPackage;

            return (
              <div
                key={product.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => onSelectProduct(product.id)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    onSelectProduct(product.id);
                  }
                }}
                className={`cursor-pointer rounded-2xl p-4 bg-white transition-all select-none ${
                  isSelected
                    ? 'border-2 border-[#191918] shadow-sm'
                    : 'border border-[#E6E3DC] hover:border-[#B8B3A9]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-5 h-5 mt-0.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'border-2 border-[#191918] bg-[#191918]'
                          : 'border-[#CFCBC3] bg-white'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-white" />
                    </span>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-semibold text-[#191918]">
                          {product.name}
                        </span>
                        {isPlus ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#F3EFE8] text-[#7A6548] text-xs font-semibold">
                            대표 추천 · 앨범 3권
                          </span>
                        ) : (
                          <span className="text-xs text-[#8C8881]">앨범 1권</span>
                        )}
                      </div>
                      <p className="text-xs text-[#6E6A64] break-keep leading-relaxed">
                        {isPlus
                          ? '부부 80p 1권 + 부모님 40p 2권 · 보정 80장 · 원본 3,000장+'
                          : '부부 15×12 70p 1권 · 보정 70장 · 원본 2,000장+'}
                      </p>
                    </div>
                  </div>

                  <span className="text-base font-bold text-[#191918] tabular-nums shrink-0">
                    {formatKRW(product.basePrice)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* B. 추가 촬영 옵션 (디폴트 미체크) */}
      <div className="space-y-2.5">
        <label className="text-xs font-semibold text-[#57534E] block">
          추가 촬영 옵션 <span className="font-normal text-[#8C8881]">(해당 시 체크)</span>
        </label>
        <div className="bg-white border border-[#E6E3DC] rounded-2xl divide-y divide-[#F1EFEA]">
          {OPTIONS_CONFIG.map((opt) => {
            const checked = optionIds.includes(opt.id);
            return (
              <div
                key={opt.id}
                role="checkbox"
                aria-checked={checked}
                tabIndex={0}
                onClick={() => onToggleOption(opt.id)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    onToggleOption(opt.id);
                  }
                }}
                className="p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAFAF8] transition-colors select-none"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {renderCheckbox(checked)}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#191918] break-keep">
                      {opt.name}{' '}
                      {opt.subtitle && (
                        <span className="text-xs text-[#8C8881] font-normal">
                          {opt.subtitle}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-[#191918] tabular-nums shrink-0">
                  +{formatKRW(opt.price)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* C. 즉시 할인 (디폴트 모두 미체크) */}
      <div className="space-y-2.5">
        <label className="text-xs font-semibold text-[#57534E] block">
          즉시 할인 <span className="font-normal text-[#8C8881]">(계약금액 바로 차감)</span>
        </label>
        <div className="bg-white border border-[#E6E3DC] rounded-2xl divide-y divide-[#F1EFEA]">
          {/* 사진 공개 감사 할인 */}
          <div
            role="checkbox"
            aria-checked={portfolioConsent}
            tabIndex={0}
            onClick={onTogglePortfolio}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onTogglePortfolio();
              }
            }}
            className="p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAFAF8] transition-colors select-none"
          >
            <div className="flex items-center gap-3 min-w-0">
              {renderCheckbox(portfolioConsent)}
              <div>
                <p className="text-sm font-medium text-[#191918]">사진 공개 감사 할인</p>
                <p className="text-xs text-[#8C8881] break-keep">
                  공식 SNS · 웹사이트 포트폴리오 게재 동의 시
                </p>
              </div>
            </div>
            <span className="text-sm font-semibold text-[#8E795E] tabular-nums shrink-0">
              -100,000원
            </span>
          </div>

          {/* 일요일 예식 프로모션 */}
          <div
            role="checkbox"
            aria-checked={sundayActive}
            tabIndex={0}
            onClick={() => {
              if (!hasWeddingDate) onToggleSundayPreview();
            }}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !hasWeddingDate) {
                e.preventDefault();
                onToggleSundayPreview();
              }
            }}
            className={`p-4 flex items-center justify-between gap-3 transition-colors select-none ${
              hasWeddingDate ? 'cursor-default' : 'cursor-pointer hover:bg-[#FAFAF8]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {renderCheckbox(sundayActive)}
              <div>
                <p className="text-sm font-medium text-[#191918]">일요일 예식 프로모션</p>
                <p className="text-xs text-[#8C8881] break-keep">
                  {hasWeddingDate
                    ? sundayActive
                      ? '선택하신 예식일(일요일) 기준으로 자동 적용됨'
                      : '선택하신 예식일이 일요일일 때 자동 적용됩니다'
                    : '일요일 예식 진행 시 적용 (다음 단계 날짜 선택 시 자동 확인)'}
                </p>
              </div>
            </div>
            <span className="text-sm font-semibold text-[#8E795E] tabular-nums shrink-0">
              -100,000원
            </span>
          </div>

          {/* 짝꿍 추천 할인 */}
          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {renderCheckbox(!!partnerName.trim())}
                <div>
                  <p className="text-sm font-medium text-[#191918]">짝꿍 추천 할인</p>
                  <p className="text-xs text-[#8C8881] break-keep">
                    코드 또는 추천인 성함 입력 시 자동 체크
                  </p>
                </div>
              </div>
              <span className="text-sm font-semibold text-[#8E795E] tabular-nums shrink-0">
                -50,000원
              </span>
            </div>
            <input
              type="text"
              maxLength={200}
              value={partnerName}
              onChange={(e) => onChangePartnerName(e.target.value)}
              placeholder="짝꿍코드(DM-...) 또는 추천인 성함 입력 (선택)"
              className="w-full h-10 px-3 rounded-xl bg-[#FAFAF8] border border-[#E2DFD8] focus:bg-white focus:border-[#191918] focus:outline-none text-xs sm:text-sm text-[#191918] placeholder:text-[#9A958D]"
            />
          </div>
        </div>
      </div>

      {/* D. 사후 후기 혜택 (디폴트 모두 미체크) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[#57534E]">
            사후 후기 혜택 <span className="font-normal text-[#8C8881]">(잔금 차감 또는 페이백)</span>
          </label>
          <span className="text-xs text-[#8E795E] font-medium">최대 10만원</span>
        </div>
        <div className="bg-white border border-[#E6E3DC] rounded-2xl divide-y divide-[#F1EFEA]">
          <div
            role="checkbox"
            aria-checked={reviewContractCashback}
            tabIndex={0}
            onClick={onToggleReviewContract}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onToggleReviewContract();
              }
            }}
            className="p-3.5 px-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAFAF8] transition-colors select-none"
          >
            <div className="flex items-center gap-3 min-w-0">
              {renderCheckbox(reviewContractCashback)}
              <span className="text-sm text-[#191918] break-keep">
                계약 후기 작성 <span className="text-xs text-[#8C8881]">(다이렉트카페 제외)</span>
              </span>
            </div>
            <span className="text-xs font-semibold text-[#57534E] bg-[#F4F2EE] px-2 py-1 rounded-md tabular-nums shrink-0">
              50,000원
            </span>
          </div>

          <div
            role="checkbox"
            aria-checked={reviewMainCashback}
            tabIndex={0}
            onClick={onToggleReviewMain}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onToggleReviewMain();
              }
            }}
            className="p-3.5 px-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAFAF8] transition-colors select-none"
          >
            <div className="flex items-center gap-3 min-w-0">
              {renderCheckbox(reviewMainCashback)}
              <span className="text-sm text-[#191918] break-keep">본식 촬영 후기 작성</span>
            </div>
            <span className="text-xs font-semibold text-[#57534E] bg-[#F4F2EE] px-2 py-1 rounded-md tabular-nums shrink-0">
              50,000원
            </span>
          </div>
        </div>
      </div>

      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="h-12 px-5 rounded-xl border border-[#DFDCD5] bg-white hover:bg-[#F5F4F0] text-xs font-semibold text-[#57534E] transition-colors cursor-pointer"
        >
          이전
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex-1 h-12 rounded-xl bg-[#191918] hover:bg-[#2C2B29] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          예식 · 고객 정보 입력하기 →
        </button>
      </div>
    </section>
  );
};

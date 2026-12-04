'use client';

import React, { useState, useMemo, useRef } from 'react';
import { ContractFormData } from '@/types/contract';
import { calculateContractPrice, checkIsSunday } from '@/lib/pricing';
import { DEAR_MEMORY_LOGO_BASE64 } from '@/assets/images';
import { V2Header, V2Step } from '@/components/contract-v2/V2Header';
import { V2HomeStep } from '@/components/contract-v2/V2HomeStep';
import { V2TermsStep } from '@/components/contract-v2/V2TermsStep';
import { V2PackageStep } from '@/components/contract-v2/V2PackageStep';
import { V2InfoStep } from '@/components/contract-v2/V2InfoStep';
import { V2ConfirmStep } from '@/components/contract-v2/V2ConfirmStep';
import { V2SuccessStep } from '@/components/contract-v2/V2SuccessStep';
import { V2StickyBar } from '@/components/contract-v2/V2StickyBar';
import { V2TermsModal } from '@/components/contract-v2/V2TermsModal';

const INITIAL_FORM_DATA: ContractFormData = {
  weddingDate: '',
  weddingTime: '',
  weddingVenue: '',
  weddingHall: '',
  makeupLocation: '',
  groomName: '',
  groomPhone: '',
  groomFamilyMembers: '',
  brideName: '',
  bridePhone: '',
  brideFamilyMembers: '',
  email: '',
  productId: 'standard',
  optionIds: [],
  partnerDiscount: false,
  partnerName: '',
  referralCode: '',
  sundayDiscount: false,
  portfolioConsent: false,
  reviewContractCashback: false,
  reviewMainCashback: false,
  shootRequestNotes: '',
  retouchRequestNotes: '',
  requestNotes: '',
  referralSource: '',
  instagramId: '',
  blogUrl: '',
  termsAgreed: false,
};

function generateFallbackId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function computeFingerprint(payload: ContractFormData): Promise<string> {
  const serialized = JSON.stringify(payload);
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(serialized)
    );
    return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('');
  }
  return serialized;
}

const FLOW_ORDER: V2Step[] = ['terms', 'package', 'info', 'confirm'];

export default function DearMemoryV2Page() {
  const submissionRef = useRef<{ fingerprint: string; id: string } | null>(null);

  const [step, setStep] = useState<V2Step>('home');
  const [maxReachedIndex, setMaxReachedIndex] = useState<number>(0);
  const [sundayPreview, setSundayPreview] = useState<boolean>(false);
  const [formData, setFormData] = useState<ContractFormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isTermsModalOpen, setIsTermsModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const pricing = useMemo(() => {
    const previewDate = formData.weddingDate
      ? formData.weddingDate
      : sundayPreview
      ? '2027-04-18'
      : '';

    return calculateContractPrice({
      productId: formData.productId,
      optionIds: formData.optionIds,
      weddingDate: previewDate,
      partnerDiscount: formData.partnerDiscount,
      partnerName: formData.partnerName,
      portfolioConsent: formData.portfolioConsent,
      reviewContractCashback: formData.reviewContractCashback,
      reviewMainCashback: formData.reviewMainCashback,
      manualAdjustment: formData.manualAdjustment,
    });
  }, [formData, sundayPreview]);

  const navigateStep = (nextStep: V2Step) => {
    const idx = FLOW_ORDER.indexOf(nextStep);
    if (idx !== -1) {
      setMaxReachedIndex((prev) => Math.max(prev, idx));
    }
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFieldChange = (fields: Partial<ContractFormData>) => {
    setFormData((prev) => {
      const next = { ...prev, ...fields };
      if (fields.weddingDate !== undefined) {
        const sun = checkIsSunday(fields.weddingDate);
        next.sundayDiscount = sun;
        setSundayPreview(sun);
      }
      return next;
    });

    const updatedKeys = Object.keys(fields);
    if (updatedKeys.length > 0) {
      setErrors((prev) => {
        const next = { ...prev };
        updatedKeys.forEach((key) => delete next[key]);
        return next;
      });
    }
  };

  const handleToggleOption = (optionId: string) => {
    setFormData((prev) => {
      const exists = prev.optionIds.includes(optionId);
      return {
        ...prev,
        optionIds: exists
          ? prev.optionIds.filter((id) => id !== optionId)
          : [...prev.optionIds, optionId],
      };
    });
  };

  const validateInfo = (): boolean => {
    const errs: Record<string, string> = {};

    if (!formData.weddingDate) errs.weddingDate = '예식일을 선택해 주세요.';
    if (!formData.weddingTime.trim()) errs.weddingTime = '예식 시간을 입력해 주세요.';
    if (!formData.weddingVenue.trim()) errs.weddingVenue = '웨딩홀 명을 입력해 주세요.';
    if (!formData.weddingHall.trim()) errs.weddingHall = '홀 명칭/층수를 입력해 주세요.';
    if (!formData.makeupLocation?.trim()) {
      errs.makeupLocation = '메이크업 샵 및 시간(미정이면 "미정")을 입력해 주세요.';
    }

    if (!formData.groomName.trim()) errs.groomName = '신랑 성명을 입력해 주세요.';
    if (!formData.groomPhone.trim()) {
      errs.groomPhone = '신랑 연락처를 입력해 주세요.';
    } else if (formData.groomPhone.replace(/\D/g, '').length < 9) {
      errs.groomPhone = '올바른 연락처(9자리 이상)를 입력해 주세요.';
    }
    if (!formData.groomFamilyMembers?.trim()) {
      errs.groomFamilyMembers = '신랑 직계 가족 구성원(예: 부모님, 형, 남동생)을 입력해 주세요.';
    }

    if (!formData.brideName.trim()) errs.brideName = '신부 성명을 입력해 주세요.';
    if (!formData.bridePhone.trim()) {
      errs.bridePhone = '신부 연락처를 입력해 주세요.';
    } else if (formData.bridePhone.replace(/\D/g, '').length < 9) {
      errs.bridePhone = '올바른 연락처(9자리 이상)를 입력해 주세요.';
    }
    if (!formData.brideFamilyMembers?.trim()) {
      errs.brideFamilyMembers = '신부 직계 가족 구성원(예: 부모님, 언니)을 입력해 주세요.';
    }

    if (!formData.email.trim()) {
      errs.email = '계약서를 받으실 이메일을 입력해 주세요.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = '올바른 이메일 형식이 아닙니다.';
    }

    if (!formData.shootRequestNotes?.trim()) {
      errs.shootRequestNotes = '촬영 요청사항을 입력해 주세요.';
    }
    if (!formData.retouchRequestNotes?.trim()) {
      errs.retouchRequestNotes = '보정 요청사항을 입력해 주세요.';
    }
    if (!formData.referralSource?.trim()) {
      errs.referralSource = '알게 된 경로를 선택해 주세요.';
    } else if (formData.referralSource === '기타 경로') {
      errs.referralSource = '기타 경로의 상세 내용을 입력해 주세요.';
    }

    setErrors(errs);

    const firstKey = Object.keys(errs)[0];
    if (firstKey) {
      const target = document.querySelector(`[data-field="${firstKey}"]`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return false;
    }
    return true;
  };

  const handleGoToConfirm = () => {
    if (!formData.termsAgreed) {
      navigateStep('terms');
      return;
    }
    if (validateInfo()) {
      setSubmitError(null);
      navigateStep('confirm');
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!formData.termsAgreed) {
      navigateStep('terms');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const payloadData: ContractFormData = {
        ...formData,
        email: formData.email.trim(),
        sundayDiscount: checkIsSunday(formData.weddingDate),
      };

      const fingerprint = await computeFingerprint(payloadData);
      if (!submissionRef.current) {
        try {
          submissionRef.current = JSON.parse(
            sessionStorage.getItem('dm-v2-submission') || 'null'
          );
        } catch {
          // Storage can be unavailable in private/in-app browsers.
        }
      }
      if (submissionRef.current?.fingerprint !== fingerprint) {
        submissionRef.current = { fingerprint, id: generateFallbackId() };
      }
      try {
        sessionStorage.setItem(
          'dm-v2-submission',
          JSON.stringify(submissionRef.current)
        );
      } catch {
        // Keep in-memory request ID.
      }

      const res = await fetch('/api/submit-contract', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payloadData,
          submissionId: submissionRef.current.id,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || '계약정보 제출에 실패했습니다.');
      }

      submissionRef.current = null;
      try {
        sessionStorage.removeItem('dm-v2-submission');
      } catch {
        // Ignore storage error.
      }
      navigateStep('success');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : '네트워크 오류가 발생했습니다.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    submissionRef.current = null;
    try {
      sessionStorage.removeItem('dm-v2-submission');
    } catch {
      // Ignore storage error.
    }
    setFormData(INITIAL_FORM_DATA);
    setSundayPreview(false);
    setErrors({});
    setSubmitError(null);
    setMaxReachedIndex(0);
    navigateStep('home');
  };

  const sundayActive = formData.weddingDate
    ? checkIsSunday(formData.weddingDate)
    : sundayPreview;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#191918] antialiased">
      <V2Header
        step={step}
        maxReachedIndex={maxReachedIndex}
        onGoStep={navigateStep}
        onOpenTermsModal={() => setIsTermsModalOpen(true)}
      />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 pt-7 pb-16">
        {step === 'home' && (
          <V2HomeStep onStart={() => navigateStep('terms')} />
        )}

        {step === 'terms' && (
          <V2TermsStep
            termsAgreed={formData.termsAgreed}
            onAgreeChange={(agreed) => handleFieldChange({ termsAgreed: agreed })}
            onProceed={() => navigateStep('package')}
          />
        )}

        {step === 'package' && (
          <V2PackageStep
            productId={formData.productId}
            optionIds={formData.optionIds}
            portfolioConsent={formData.portfolioConsent}
            sundayActive={sundayActive}
            hasWeddingDate={!!formData.weddingDate}
            partnerName={formData.partnerName}
            reviewContractCashback={formData.reviewContractCashback}
            reviewMainCashback={formData.reviewMainCashback}
            onSelectProduct={(id) => handleFieldChange({ productId: id })}
            onToggleOption={handleToggleOption}
            onTogglePortfolio={() =>
              handleFieldChange({ portfolioConsent: !formData.portfolioConsent })
            }
            onToggleSundayPreview={() => {
              if (!formData.weddingDate) {
                setSundayPreview((prev) => !prev);
              }
            }}
            onChangePartnerName={(value) =>
              handleFieldChange({
                partnerName: value,
                partnerDiscount: !!value.trim(),
                referralCode: '',
              })
            }
            onToggleReviewContract={() =>
              handleFieldChange({
                reviewContractCashback: !formData.reviewContractCashback,
              })
            }
            onToggleReviewMain={() =>
              handleFieldChange({
                reviewMainCashback: !formData.reviewMainCashback,
              })
            }
            onBack={() => navigateStep('terms')}
            onNext={() => navigateStep('info')}
          />
        )}

        {step === 'info' && (
          <V2InfoStep
            formData={formData}
            onChange={handleFieldChange}
            errors={errors}
            onBack={() => navigateStep('package')}
            onProceedToConfirm={handleGoToConfirm}
          />
        )}

        {step === 'confirm' && (
          <V2ConfirmStep
            formData={formData}
            pricing={pricing}
            isSubmitting={isSubmitting}
            submitError={submitError}
            onEditInfo={() => navigateStep('info')}
            onEditPackage={() => navigateStep('package')}
            onSubmit={handleSubmit}
          />
        )}

        {step === 'success' && (
          <V2SuccessStep email={formData.email} onReset={handleReset} />
        )}
      </main>

      {(step === 'package' || step === 'info') && (
        <V2StickyBar
          pricing={pricing}
          ctaLabel={step === 'package' ? '정보 입력 →' : '최종 확인 →'}
          onNext={() => {
            if (step === 'package') navigateStep('info');
            else handleGoToConfirm();
          }}
        />
      )}

      <footer className="border-t border-[#ECEAE4] py-8 bg-[#FAFAF8] text-center text-xs text-[#8C8881]">
        <div className="max-w-2xl mx-auto px-4 flex flex-col items-center space-y-2.5">
          <img
            src={DEAR_MEMORY_LOGO_BASE64}
            alt="Dear Memory Photography Logo"
            className="h-8 w-auto object-contain select-none opacity-80"
          />
          <div className="space-y-0.5">
            <p className="font-medium text-[#191918] text-xs">
              본식스냅 스튜디오 디어메모리
            </p>
            <p className="text-[11px] text-[#9A958D]">
              Copyright &copy; {new Date().getFullYear()} DEAR MEMORY. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      <V2TermsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
      />
    </div>
  );
}

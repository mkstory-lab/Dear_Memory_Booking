'use client';

import React, { useState } from 'react';
import { Check, Mail } from 'lucide-react';

interface V2SuccessStepProps {
  email: string;
  onReset: () => void;
}

export const V2SuccessStep: React.FC<V2SuccessStepProps> = ({ email, onReset }) => {
  const [closedNotice, setClosedNotice] = useState(false);

  const handleCloseWindow = () => {
    if (typeof window !== 'undefined') {
      window.close();
      setTimeout(() => setClosedNotice(true), 200);
    }
  };

  return (
    <section className="py-8 text-center space-y-6 animate-fade-in">
      <div className="w-12 h-12 rounded-full bg-[#191918] text-white flex items-center justify-center mx-auto">
        <Check className="w-6 h-6 stroke-[2.5]" />
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-[#191918]">
          계약 신청서가 접수되었습니다
        </h2>
        <p className="text-xs sm:text-sm text-[#6E6A64] leading-relaxed max-w-md mx-auto break-keep">
          대표 확인 후 입력하신 이메일(<strong className="text-[#191918]">{email}</strong>)로 정식 계약서(PDF)를 발송해 드립니다.
        </p>
      </div>

      <div className="bg-white border border-[#E6E3DC] rounded-2xl p-4 text-xs text-[#6E6A64] text-left space-y-2 max-w-md mx-auto">
        <div className="flex items-start gap-2">
          <Mail className="w-4 h-4 text-[#8E795E] mt-0.5 shrink-0" />
          <span className="break-keep leading-relaxed">
            이메일로 전달된 PDF 계약서를 확인하신 뒤, 안내된 계좌로{' '}
            <strong className="text-[#191918]">계약금 30만원</strong>을 입금해 주시면 예식 스케줄이 최종 확정됩니다.
          </span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2.5 pt-2">
        <button
          type="button"
          onClick={handleCloseWindow}
          className="px-6 h-11 rounded-xl bg-[#191918] hover:bg-[#2C2B29] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          창 닫기
        </button>
        <button
          type="button"
          onClick={onReset}
          className="px-5 h-11 rounded-xl border border-[#DFDCD5] bg-white hover:bg-[#F5F4F0] text-xs font-semibold text-[#57534E] transition-colors cursor-pointer"
        >
          처음 화면으로
        </button>
      </div>

      {closedNotice && (
        <p className="text-xs text-[#8C8881] break-keep">
          창이 자동으로 닫히지 않는 경우 브라우저 상단의 탭 닫기를 눌러주세요.
        </p>
      )}
    </section>
  );
};

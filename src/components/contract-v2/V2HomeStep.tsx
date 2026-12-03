'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';

interface V2HomeStepProps {
  onStart: () => void;
}

export const V2HomeStep: React.FC<V2HomeStepProps> = ({ onStart }) => {
  return (
    <section className="space-y-8 animate-fade-in">
      <div className="space-y-2.5 pt-2">
        <p className="text-xs tracking-[0.18em] text-[#8E795E] font-medium uppercase">
          Private Contract
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#191918] leading-snug">
          본식스냅 계약정보 작성
        </h1>
        <p className="text-sm text-[#6E6A64] leading-relaxed break-keep">
          상담이 완료된 신랑·신부님 전용 링크입니다. 아래 순서에 따라 계약정보를 작성해 주시면 확인 후 이메일로 정식 계약서를 발송해 드립니다.
        </p>
      </div>

      <div className="bg-white border border-[#E6E3DC] rounded-2xl divide-y divide-[#F1EFEA]">
        <div className="p-4 flex items-center gap-3.5">
          <span className="w-7 h-7 rounded-full bg-[#F5F3EE] text-[#8E795E] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
            01
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#191918]">계약서 작성</p>
            <p className="text-xs text-[#78746E] mt-0.5 break-keep">
              약관 동의 후 상품·할인 및 예식 정보 입력
            </p>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3.5">
          <span className="w-7 h-7 rounded-full bg-[#F5F3EE] text-[#8E795E] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
            02
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#191918]">
              PDF 발송 · 이메일로 계약서 받기
            </p>
            <p className="text-xs text-[#78746E] mt-0.5 break-keep">
              대표 내용 확인 후 기재하신 이메일로 계약서(PDF) 발송
            </p>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3.5">
          <span className="w-7 h-7 rounded-full bg-[#F5F3EE] text-[#8E795E] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
            03
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#191918]">
              메일 확인 후 계약금 30만원 입금
            </p>
            <p className="text-xs text-[#78746E] mt-0.5 break-keep">
              발송된 계약서 확인 후 안내 계좌로 입금 시 예약 최종 확정
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <button
          type="button"
          onClick={onStart}
          className="w-full h-14 bg-[#191918] hover:bg-[#2C2B29] text-white rounded-2xl px-5 transition-all flex items-center justify-between group shadow-sm cursor-pointer"
        >
          <span className="text-base font-semibold">계약정보 작성하기</span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/70 font-normal">약 2분 소요</span>
            <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </button>

        <p className="text-center text-xs text-[#9A958D] break-keep">
          작성하신 정보는 계약서 발행 및 본식 일정 관리 목적으로만 안전하게 사용됩니다.
        </p>
      </div>
    </section>
  );
};

'use client';

import React, { useState } from 'react';
import { Calendar, Check } from 'lucide-react';
import { checkIsSunday } from '@/lib/pricing';
import { ContractFormData } from '@/types/contract';
import { V2CalendarModal } from './V2CalendarModal';

interface V2InfoStepProps {
  formData: ContractFormData;
  onChange: (fields: Partial<ContractFormData>) => void;
  errors: Record<string, string>;
  onBack: () => void;
  onProceedToConfirm: () => void;
}

const REFERRAL_OPTIONS = [
  '인스타그램',
  '블로그 후기',
  '카페 후기',
  '지인소개',
  '기타 경로',
];

function formatKoreanDate(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [y, m, d] = dateStr.split('-');
  const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  return `${y}년 ${parseInt(m, 10)}월 ${parseInt(d, 10)}일 (${dayNames[dateObj.getDay()]}요일)`;
}

export const V2InfoStep: React.FC<V2InfoStepProps> = ({
  formData,
  onChange,
  errors,
  onBack,
  onProceedToConfirm,
}) => {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [showSnsFields, setShowSnsFields] = useState(
    !!(
      formData.reviewContractCashback ||
      formData.reviewMainCashback ||
      formData.instagramId ||
      formData.blogUrl
    )
  );

  const referralSource = formData.referralSource || '';
  const isCustomReferral =
    referralSource === '기타 경로' ||
    (referralSource.startsWith('기타: ') &&
      !REFERRAL_OPTIONS.slice(0, 4).includes(referralSource));

  const [customReferralText, setCustomReferralText] = useState(
    referralSource.startsWith('기타: ') ? referralSource.replace('기타: ', '') : ''
  );

  const isSunday = checkIsSunday(formData.weddingDate);

  const handleSelectReferral = (opt: string) => {
    if (opt === '기타 경로') {
      onChange({
        referralSource: customReferralText.trim()
          ? `기타: ${customReferralText.trim()}`
          : '기타 경로',
      });
    } else {
      onChange({ referralSource: opt });
    }
  };

  const handleCustomReferralChange = (val: string) => {
    setCustomReferralText(val);
    onChange({
      referralSource: val.trim() ? `기타: ${val.trim()}` : '기타 경로',
    });
  };

  const inputClass = (field: string) =>
    `w-full h-11 px-3.5 rounded-xl border bg-white text-sm text-[#191918] placeholder:text-[#9A958D] focus:outline-none transition-colors ${
      errors[field]
        ? 'border-[#C94A38] focus:border-[#C94A38]'
        : 'border-[#DFDCD5] focus:border-[#191918]'
    }`;

  return (
    <section className="space-y-7 animate-fade-in">
      <div className="space-y-1">
        <span className="text-xs font-semibold text-[#8E795E]">STEP 3 / 3</span>
        <h2 className="text-xl font-semibold tracking-tight text-[#191918]">
          예식 및 고객 정보
        </h2>
        <p className="text-xs text-[#6E6A64]">
          미정인 항목은 ‘미정’으로 적어주셔도 괜찮습니다.
        </p>
      </div>

      {/* 1) 예식 일정 및 장소 */}
      <div className="bg-white border border-[#E6E3DC] rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#191918] pb-2 border-b border-[#F2F0EB]">
          예식 일정 · 장소
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div data-field="weddingDate">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              예식일 *
            </label>
            <button
              type="button"
              onClick={() => setIsCalendarOpen(true)}
              className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                errors.weddingDate
                  ? 'border-[#C94A38]'
                  : 'border-[#DFDCD5] hover:border-[#191918]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Calendar className="w-4 h-4 text-[#8E795E] shrink-0" />
                {formData.weddingDate ? (
                  <span className="font-medium text-[#191918] truncate">
                    {formatKoreanDate(formData.weddingDate)}
                  </span>
                ) : (
                  <span className="text-[#9A958D] truncate">달력에서 선택</span>
                )}
              </div>
              <span className="text-xs text-[#78746E] font-medium shrink-0">
                {formData.weddingDate ? '변경' : '선택'}
              </span>
            </button>
            {errors.weddingDate && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.weddingDate}</p>
            )}
          </div>

          <div data-field="weddingTime">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              예식 시간 *
            </label>
            <input
              type="text"
              value={formData.weddingTime}
              onChange={(e) => onChange({ weddingTime: e.target.value })}
              placeholder="예: 13:00, 13시 30분"
              className={inputClass('weddingTime')}
            />
            {errors.weddingTime && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.weddingTime}</p>
            )}
          </div>

          {formData.weddingDate && isSunday && (
            <div className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-[#F6F4EF] border border-[#E5DEC9] text-xs text-[#5C4E3C] flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#8E795E] shrink-0" />
              <span>
                <strong>일요일 예식 프로모션(-100,000원)</strong>이 자동 적용되었습니다.
              </span>
            </div>
          )}

          <div data-field="weddingVenue">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              웨딩홀 명 *
            </label>
            <input
              type="text"
              value={formData.weddingVenue}
              onChange={(e) => onChange({ weddingVenue: e.target.value })}
              placeholder="예: 더채플앳청담, 엘타워"
              className={inputClass('weddingVenue')}
            />
            {errors.weddingVenue && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.weddingVenue}</p>
            )}
          </div>

          <div data-field="weddingHall">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              홀 명칭 / 층수 *
            </label>
            <input
              type="text"
              value={formData.weddingHall}
              onChange={(e) => onChange({ weddingHall: e.target.value })}
              placeholder="예: 6층 커스티홀, 그랜드볼룸"
              className={inputClass('weddingHall')}
            />
            {errors.weddingHall && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.weddingHall}</p>
            )}
          </div>

          <div className="sm:col-span-2" data-field="makeupLocation">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              메이크업 샵 · in/out 시간 *
            </label>
            <input
              type="text"
              value={formData.makeupLocation || ''}
              onChange={(e) => onChange({ makeupLocation: e.target.value })}
              placeholder="예: 정샘물 웨스트 / in 07:00, out 10:00 (미정이면 '미정')"
              className={inputClass('makeupLocation')}
            />
            {errors.makeupLocation && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.makeupLocation}</p>
            )}
          </div>
        </div>

        <V2CalendarModal
          isOpen={isCalendarOpen}
          onClose={() => setIsCalendarOpen(false)}
          selectedDate={formData.weddingDate}
          onSelectDate={(date) => onChange({ weddingDate: date })}
        />
      </div>

      {/* 2) 신랑 · 신부 정보 */}
      <div className="bg-white border border-[#E6E3DC] rounded-2xl p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#F2F0EB]">
          <h3 className="text-sm font-semibold text-[#191918]">신랑 · 신부 정보</h3>
          <span className="text-xs text-[#8C8881]">가족 구성원은 원판 촬영 동선용</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div data-field="groomName">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              신랑 성명 *
            </label>
            <input
              type="text"
              value={formData.groomName}
              onChange={(e) => onChange({ groomName: e.target.value })}
              placeholder="예: 김민우"
              className={inputClass('groomName')}
            />
            {errors.groomName && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.groomName}</p>
            )}
          </div>

          <div data-field="groomPhone">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              신랑 연락처 *
            </label>
            <input
              type="tel"
              value={formData.groomPhone}
              onChange={(e) => onChange({ groomPhone: e.target.value })}
              placeholder="010-0000-0000"
              className={inputClass('groomPhone')}
            />
            {errors.groomPhone && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.groomPhone}</p>
            )}
          </div>

          <div className="sm:col-span-2" data-field="groomFamilyMembers">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              신랑 직계 가족 *
            </label>
            <input
              type="text"
              value={formData.groomFamilyMembers || ''}
              onChange={(e) => onChange({ groomFamilyMembers: e.target.value })}
              placeholder="예: 부모님, 형, 남동생"
              className={inputClass('groomFamilyMembers')}
            />
            {errors.groomFamilyMembers && (
              <p className="text-xs text-[#C94A38] mt-1">
                {errors.groomFamilyMembers}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-[#F2F0EB] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div data-field="brideName">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              신부 성명 *
            </label>
            <input
              type="text"
              value={formData.brideName}
              onChange={(e) => onChange({ brideName: e.target.value })}
              placeholder="예: 이서연"
              className={inputClass('brideName')}
            />
            {errors.brideName && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.brideName}</p>
            )}
          </div>

          <div data-field="bridePhone">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              신부 연락처 *
            </label>
            <input
              type="tel"
              value={formData.bridePhone}
              onChange={(e) => onChange({ bridePhone: e.target.value })}
              placeholder="010-0000-0000"
              className={inputClass('bridePhone')}
            />
            {errors.bridePhone && (
              <p className="text-xs text-[#C94A38] mt-1">{errors.bridePhone}</p>
            )}
          </div>

          <div className="sm:col-span-2" data-field="brideFamilyMembers">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              신부 직계 가족 *
            </label>
            <input
              type="text"
              value={formData.brideFamilyMembers || ''}
              onChange={(e) => onChange({ brideFamilyMembers: e.target.value })}
              placeholder="예: 부모님, 언니, 여동생"
              className={inputClass('brideFamilyMembers')}
            />
            {errors.brideFamilyMembers && (
              <p className="text-xs text-[#C94A38] mt-1">
                {errors.brideFamilyMembers}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-[#F2F0EB] pt-4" data-field="email">
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            계약서(PDF) 수신 이메일 *
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => onChange({ email: e.target.value })}
            placeholder="example@naver.com"
            className={inputClass('email')}
          />
          {errors.email && (
            <p className="text-xs text-[#C94A38] mt-1">{errors.email}</p>
          )}
        </div>
      </div>

      {/* 3) 요청사항 및 방문 경로 */}
      <div className="bg-white border border-[#E6E3DC] rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#191918] pb-2 border-b border-[#F2F0EB]">
          요청사항 · 방문 경로
        </h3>

        <div data-field="shootRequestNotes">
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            촬영 요청사항 *
          </label>
          <textarea
            rows={2}
            value={formData.shootRequestNotes || ''}
            onChange={(e) => onChange({ shootRequestNotes: e.target.value })}
            placeholder="예: 신랑·신부 자연스러운 스냅 위주 / 양가 부모님 표정도 많이 담아주세요"
            className={`w-full p-3 rounded-xl border bg-white text-sm text-[#191918] placeholder:text-[#9A958D] focus:outline-none resize-none leading-relaxed ${
              errors.shootRequestNotes
                ? 'border-[#C94A38]'
                : 'border-[#DFDCD5] focus:border-[#191918]'
            }`}
          />
          {errors.shootRequestNotes && (
            <p className="text-xs text-[#C94A38] mt-1">
              {errors.shootRequestNotes}
            </p>
          )}
        </div>

        <div data-field="retouchRequestNotes">
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            보정 요청사항 *
          </label>
          <textarea
            rows={2}
            value={formData.retouchRequestNotes || ''}
            onChange={(e) => onChange({ retouchRequestNotes: e.target.value })}
            placeholder="예: 피부톤은 화사하고 깨끗하게 / 턱선·승모근 라인을 자연스럽게 보정해 주세요"
            className={`w-full p-3 rounded-xl border bg-white text-sm text-[#191918] placeholder:text-[#9A958D] focus:outline-none resize-none leading-relaxed ${
              errors.retouchRequestNotes
                ? 'border-[#C94A38]'
                : 'border-[#DFDCD5] focus:border-[#191918]'
            }`}
          />
          {errors.retouchRequestNotes && (
            <p className="text-xs text-[#C94A38] mt-1">
              {errors.retouchRequestNotes}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#57534E] mb-1.5">
            기타 요청사항 <span className="font-normal text-[#8C8881]">(선택)</span>
          </label>
          <textarea
            rows={2}
            value={formData.requestNotes}
            onChange={(e) => onChange({ requestNotes: e.target.value })}
            placeholder="식순 특이사항(축가·이벤트 등)이나 미리 전달할 메모가 있다면 적어주세요."
            className="w-full p-3 rounded-xl border border-[#DFDCD5] focus:border-[#191918] focus:outline-none bg-white text-sm text-[#191918] placeholder:text-[#9A958D] resize-none leading-relaxed"
          />
        </div>

        <div data-field="referralSource">
          <label className="block text-xs font-medium text-[#57534E] mb-2">
            알게 된 경로 *
          </label>
          <div className="flex flex-wrap gap-1.5">
            {REFERRAL_OPTIONS.map((opt) => {
              const isSelected =
                opt === '기타 경로' ? isCustomReferral : referralSource === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelectReferral(opt)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#191918] bg-[#191918] text-white font-medium'
                      : 'border-[#DFDCD5] bg-white text-[#6E6A64] hover:border-[#191918]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {isCustomReferral && (
            <div className="mt-2.5">
              <input
                type="text"
                value={customReferralText}
                onChange={(e) => handleCustomReferralChange(e.target.value)}
                placeholder="경로를 직접 입력해 주세요 (예: 웨딩북, 플래너 추천, 유튜브)"
                className="w-full h-10 px-3 rounded-xl border border-[#DFDCD5] focus:border-[#191918] focus:outline-none text-xs sm:text-sm text-[#191918]"
              />
            </div>
          )}

          {errors.referralSource && (
            <p className="text-xs text-[#C94A38] mt-1.5">{errors.referralSource}</p>
          )}
        </div>

        {/* SNS 계정 (후기 참여 시 자동 펼침, 미참여 시 토글) */}
        <div className="pt-2 border-t border-[#F2F0EB]">
          {!showSnsFields ? (
            <button
              type="button"
              onClick={() => setShowSnsFields(true)}
              className="text-xs font-medium text-[#78746E] hover:text-[#191918] underline underline-offset-4 cursor-pointer"
            >
              + SNS 계정 입력 (후기 페이백 확인용 · 선택)
            </button>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#57534E]">
                SNS 계정 <span className="font-normal text-[#8C8881]">(후기 페이백 확인용 · 선택)</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={formData.instagramId || ''}
                  onChange={(e) => onChange({ instagramId: e.target.value })}
                  placeholder="인스타그램 아이디 (@id)"
                  className="w-full h-10 px-3 rounded-xl border border-[#DFDCD5] focus:border-[#191918] focus:outline-none text-xs sm:text-sm text-[#191918] placeholder:text-[#9A958D]"
                />
                <input
                  type="text"
                  value={formData.blogUrl || ''}
                  onChange={(e) => onChange({ blogUrl: e.target.value })}
                  placeholder="블로그 주소 (blog.naver.com/...)"
                  className="w-full h-10 px-3 rounded-xl border border-[#DFDCD5] focus:border-[#191918] focus:outline-none text-xs sm:text-sm text-[#191918] placeholder:text-[#9A958D]"
                />
              </div>
            </div>
          )}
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
          onClick={onProceedToConfirm}
          className="flex-1 h-12 rounded-xl bg-[#191918] hover:bg-[#2C2B29] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          계약 내용 최종 확인 →
        </button>
      </div>
    </section>
  );
};

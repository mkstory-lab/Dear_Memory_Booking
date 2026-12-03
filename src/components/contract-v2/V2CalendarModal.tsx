'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface V2CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export const V2CalendarModal: React.FC<V2CalendarModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
}) => {
  const today = new Date();
  const currentYear = today.getFullYear();

  const [viewYear, setViewYear] = useState<number>(currentYear);
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth());

  useEffect(() => {
    if (selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      const [y, m] = selectedDate.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
    }
  }, [isOpen, selectedDate]);

  if (!isOpen) return null;

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((prev) => prev - 1);
      setViewMonth(11);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((prev) => prev + 1);
      setViewMonth(0);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const weekDays = ['일', '월', '화', '수', '목', '금', '토'];
  const availableYears = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2, currentYear + 3];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E6E3DC] rounded-2xl p-5 w-full max-w-sm shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#F1EFEA] pb-3">
          <div>
            <h3 className="text-base font-semibold text-[#191918]">예식일 선택</h3>
            <p className="text-xs text-[#8C8881] mt-0.5">
              일요일 선택 시 100,000원 할인이 자동 적용됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-full hover:bg-[#F3F1EC] text-[#78746E] hover:text-[#191918] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="이전 달"
            className="p-2 rounded-xl hover:bg-[#F3F1EC] text-[#191918] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 font-semibold text-sm text-[#191918]">
            <select
              value={viewYear}
              onChange={(e) => setViewYear(Number(e.target.value))}
              className="bg-transparent font-semibold focus:outline-none cursor-pointer py-1 px-1.5 rounded hover:bg-[#F3F1EC]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>

            <select
              value={viewMonth}
              onChange={(e) => setViewMonth(Number(e.target.value))}
              className="bg-transparent font-semibold focus:outline-none cursor-pointer py-1 px-1.5 rounded hover:bg-[#F3F1EC]"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1}월
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="다음 달"
            className="p-2 rounded-xl hover:bg-[#F3F1EC] text-[#191918] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 text-center text-xs font-medium py-1.5 border-b border-[#F1EFEA]">
          {weekDays.map((d, idx) => (
            <div
              key={d}
              className={
                idx === 0
                  ? 'text-[#B84A39]'
                  : idx === 6
                  ? 'text-[#3B6EA5]'
                  : 'text-[#78746E]'
              }
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-10" />
          ))}

          {Array.from({ length: daysInMonth }, (_, idx) => {
            const dayNum = idx + 1;
            const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
              dayNum
            ).padStart(2, '0')}`;
            const dayOfWeek = (firstDayOfWeek + idx) % 7;
            const isSunday = dayOfWeek === 0;
            const isSaturday = dayOfWeek === 6;
            const isSelected = selectedDate === dateStr;

            return (
              <button
                key={dayNum}
                type="button"
                onClick={() => {
                  onSelectDate(dateStr);
                  onClose();
                }}
                className={`h-10 rounded-xl flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#191918] text-white font-semibold'
                    : isSunday
                    ? 'hover:bg-[#FDF2F0] text-[#B84A39] font-medium'
                    : isSaturday
                    ? 'hover:bg-[#F1F6FB] text-[#3B6EA5] font-medium'
                    : 'hover:bg-[#F5F4F0] text-[#191918]'
                }`}
              >
                <span className="text-xs leading-none tabular-nums">{dayNum}</span>
                {isSunday && (
                  <span
                    className={`text-[9px] leading-none mt-0.5 ${
                      isSelected ? 'text-white/80' : 'text-[#8E795E]'
                    }`}
                  >
                    할인
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl border border-[#DFDCD5] bg-[#FAFAF8] hover:bg-[#F1EFEA] text-xs font-semibold text-[#57534E] transition-colors cursor-pointer"
        >
          닫기
        </button>
      </div>
    </div>
  );
};

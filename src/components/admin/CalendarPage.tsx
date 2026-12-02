'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAdminCrm } from './useAdminCrm';
import { seoulToday, type AdminContract, type AdminManualSchedule } from './types';

const weekdays = ['일', '월', '화', '수', '목', '금', '토'];

function shiftMonth(month: string, change: number) {
  const [year, value] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, value - 1 + change, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function CalendarPage() {
  const { data, error, isPending, mutate } = useAdminCrm();
  const [month, setMonth] = useState(seoulToday().slice(0, 7));
  const [editing, setEditing] = useState<AdminContract | null>(null);
  const [manualDetail, setManualDetail] = useState<AdminManualSchedule | null>(null);
  const [createDate, setCreateDate] = useState('');
  const [form, setForm] = useState({ weddingTime: '', weddingVenue: '', weddingHall: '', groomPhone: '', bridePhone: '', staffIds: [] as string[] });
  const [manual, setManual] = useState({ title: '', time: '', venue: '', contact: '', details: '', staffIds: [] as string[] });
  const [message, setMessage] = useState('');
  const [originalStaffIds, setOriginalStaffIds] = useState<string[]>([]);
  const [listScope, setListScope] = useState<'month' | 'upcoming' | 'all'>('upcoming');
  const [listStaff, setListStaff] = useState('');

  const [year, monthNumber] = month.split('-').map(Number);
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  const contractsByDate = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>['contracts']>();
    for (const contract of data?.contracts || []) {
      if (!contract.weddingDate.startsWith(month) || contract.status === 'cancelled') continue;
      map.set(contract.weddingDate, [...(map.get(contract.weddingDate) || []), contract]);
    }
    return map;
  }, [data, month]);

  const manualByDate = useMemo(() => {
    const map = new Map<string, AdminManualSchedule[]>();
    for (const item of data?.manualSchedules || []) {
      if (!item.date.startsWith(month) || !item.active) continue;
      map.set(item.date, [...(map.get(item.date) || []), item]);
    }
    return map;
  }, [data, month]);

  const cells = Array.from({ length: firstDay + days }, (_, index) => index < firstDay ? null : index - firstDay + 1);
  const assignees = (contractId: string) => data?.staffAssignments?.[contractId] || [];
  const manualAssignees = (item: AdminManualSchedule) =>
    item.staffIds.map(id => data?.staff.find(staff => staff.id === id)?.displayName).filter((name): name is string => !!name);

  type ListEntry = { date: string; time: string; title: string; venue: string; names: string[]; memo: string; contract?: AdminContract; manual?: AdminManualSchedule };
  const listEntries: ListEntry[] = [
    ...(data?.contracts || []).filter(item => item.status !== 'cancelled' && /^\d{4}-\d{2}-\d{2}$/.test(item.weddingDate)).map(item => ({
      date: item.weddingDate, time: item.weddingTime, title: [item.groom, item.bride].filter(Boolean).join(' · ') || '고객명 확인',
      venue: [item.weddingVenue, item.weddingHall].filter(Boolean).join(' · '), names: assignees(item.id), memo: item.memo || '', contract: item,
    })),
    ...(data?.manualSchedules || []).filter(item => item.active && /^\d{4}-\d{2}-\d{2}$/.test(item.date)).map(item => ({
      date: item.date, time: item.time, title: item.title, venue: item.venue, names: manualAssignees(item), memo: item.details || '', manual: item,
    })),
  ];
  const assignedIds = (id: string) => data?.staffAssignmentIds?.[id] || [];
  function timeOrder(value: string) {
    const match = value.trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
    return match ? Number(match[1]) * 60 + Number(match[2] || 0) : 1440;
  }
  const listGroups = new Map<string, ListEntry[]>();
  for (const entry of listEntries.filter(item =>
    (listScope === 'all' || (listScope === 'month' ? item.date.startsWith(month) : item.date >= seoulToday())) &&
    (!listStaff || (listStaff === '__unassigned' ? !item.names.length : item.manual ? item.manual.staffIds.includes(listStaff) : !!item.contract && assignedIds(item.contract.id).includes(listStaff)))
  ).sort((a, b) => a.date.localeCompare(b.date) || timeOrder(a.time) - timeOrder(b.time) || a.title.localeCompare(b.title, 'ko'))) {
    listGroups.set(entry.date, [...(listGroups.get(entry.date) || []), entry]);
  }
  const listCount = [...listGroups.values()].reduce((total, items) => total + items.length, 0);

  function openManual(item: AdminManualSchedule) {
    setManualDetail(item);
    setMessage('');
    setManual({ title: item.title, time: item.time, venue: item.venue, contact: item.contact, details: item.details, staffIds: [...item.staffIds] });
  }

  function openEdit(contract: AdminContract) {
    setOriginalStaffIds(assignedIds(contract.id));
    setEditing(contract);
    setMessage('');
    setForm({
      weddingTime: contract.weddingTime,
      weddingVenue: contract.weddingVenue,
      weddingHall: contract.weddingHall,
      groomPhone: contract.groomPhone,
      bridePhone: contract.bridePhone,
      staffIds: assignedIds(contract.id),
    });
  }

  function openCreate(date: string) {
    setCreateDate(date);
    setMessage('');
    setManual({ title: '', time: '', venue: '', contact: '', details: '', staffIds: [] });
  }

  async function saveEdit() {
    if (!editing) return;
    setMessage('');
    const assignmentsChanged = originalStaffIds.length !== form.staffIds.length || form.staffIds.some(id => !originalStaffIds.includes(id));
    const updated = await mutate({
      type: 'update_customer',
      contractId: editing.id,
      ...(assignmentsChanged && { staffIds: form.staffIds }),
      weddingTime: form.weddingTime,
      weddingVenue: form.weddingVenue,
      weddingHall: form.weddingHall,
      groomPhone: form.groomPhone,
      bridePhone: form.bridePhone,
    });
    if (updated) {
      setOriginalStaffIds(form.staffIds);
      setMessage('촬영 일정과 작가 배정을 저장했습니다.');
    }
  }

  async function saveManual() {
    if (!createDate) return;
    const saved = await mutate({ type: 'create_manual_schedule', date: createDate, ...manual });
    if (!saved) return;
    setCreateDate('');
    setManual({ title: '', time: '', venue: '', contact: '', details: '', staffIds: [] });
  }

  async function deleteManual() {
    if (!manualDetail) return;
    const saved = await mutate({ type: 'delete_manual_schedule', id: manualDetail.id });
    if (!saved) return;
    setManualDetail(null);
  }

  if (error && !data) return <div className="admin-error">{error}</div>;

  return <main className="admin-page">
    <div className="admin-page-heading">
      <div>
        <p className="admin-kicker">SHOOTING CALENDAR</p>
        <h1>촬영 캘린더</h1>
        <p>날짜를 클릭하면 그 날짜에 수동 일정을 바로 추가할 수 있습니다. 기존 계약 일정은 일정 카드를 눌러 상세를 수정합니다.</p>
      </div>
    </div>

    <section className="admin-card calendar-card">
      <div className="admin-calendar-head">
        <button className="admin-button" onClick={() => setMonth(value => shiftMonth(value, -1))} aria-label="이전 달"><ChevronLeft size={16} /></button>
        <h2>{year}년 {monthNumber}월</h2>
        <button className="admin-button" onClick={() => setMonth(value => shiftMonth(value, 1))} aria-label="다음 달"><ChevronRight size={16} /></button>
      </div>

      <div className="admin-calendar-grid">
        {weekdays.map(day => <div className="admin-calendar-weekday" key={day}>{day}</div>)}
        {cells.map((day, index) => {
          if (!day) return <div className="admin-calendar-day is-empty" key={`empty-${index}`} />;
          const date = `${month}-${String(day).padStart(2, '0')}`;
          const contracts = contractsByDate.get(date) || [];
          const manuals = manualByDate.get(date) || [];
          const count = contracts.length + manuals.length;
          return <div
            className={`admin-calendar-day ${count > 1 ? 'is-double' : ''}`}
            key={date}
            role="button"
            tabIndex={0}
            aria-label={`${date} 수동 일정 추가`}
            onClick={() => openCreate(date)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openCreate(date);
              }
            }}
            style={{ textAlign: 'left', cursor: 'pointer' }}
          >
            <span className="admin-calendar-number">{day}{count > 1 ? ` · ${count}건` : ''}</span>

            {contracts.map(contract => {
              const names = assignees(contract.id);
              return <button
                type="button"
                className="admin-calendar-event"
                key={contract.id}
                onClick={event => { event.stopPropagation(); openEdit(contract); }}
                style={{ width: '100%', border: 0, cursor: 'pointer', textAlign: 'left' }}
              >
                <strong>{contract.groom} · {contract.bride}</strong>
                <span>{contract.weddingTime || '시간 확인'} · {contract.weddingVenue || '장소 확인'}</span>
                <small style={{ display: 'block', marginTop: 3, fontWeight: 700 }}>{names.length ? `작가: ${names.join(', ')}` : '작가 미배정'}</small>
              </button>;
            })}

            {manuals.map(item => {
              const names = manualAssignees(item);
              return <button
                type="button"
                className="admin-calendar-event"
                key={item.id}
                onClick={event => {
                  event.stopPropagation();
                  openManual(item);
                }}
                style={{ width: '100%', border: 0, cursor: 'pointer', textAlign: 'left', opacity: .88 }}
              >
                <strong>[수동] {item.title}</strong>
                <span>{item.time || '시간 미입력'} · {item.venue || '장소 미입력'}</span>
                <small style={{ display: 'block', marginTop: 3, fontWeight: 700 }}>{names.length ? `작가: ${names.join(', ')}` : '작가 미배정'}</small>
              </button>;
            })}
          </div>;
        })}
      </div>
    </section>

    <section className="admin-card" style={{ marginTop: 18, padding: '16px 12px' }} aria-label="날짜별 촬영 일정 목록">
      <div className="admin-card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ fontSize: 18 }}>날짜별 촬영 일정</h2>
        <span className="admin-badge">{listCount}건</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <label className="admin-field" style={{ marginTop: 0, flex: '1 1 135px', minWidth: 0 }}>조회 기간
          <select value={listScope} onChange={event => setListScope(event.target.value as typeof listScope)} style={{ width: '100%', minWidth: 0 }}>
            <option value="upcoming">오늘 이후 전체</option>
            <option value="month">선택한 달 ({year}년 {monthNumber}월)</option>
            <option value="all">전체 일정 (지난 일정 포함)</option>
          </select>
        </label>
        <label className="admin-field" style={{ marginTop: 0, flex: '1 1 135px', minWidth: 0 }}>배정 작가
          <select value={listStaff} onChange={event => setListStaff(event.target.value)} style={{ width: '100%', minWidth: 0 }}>
            <option value="">전체 작가 및 미배정</option>
            <option value="__unassigned">미배정 일정</option>
            {(data?.staff || []).map(item => <option key={item.id} value={item.id}>{item.displayName} ({item.username}){item.active ? '' : ' · 비활성'}</option>)}
          </select>
        </label>
      </div>
      {!data ? <p className="admin-empty">일정을 불러오는 중입니다.</p> : !listCount ? <p className="admin-empty">조건에 맞는 일정이 없습니다.</p> : null}
      {[...listGroups.entries()].map(([date, entries]) => {
        const [y, m, d] = date.split('-').map(Number);
        const weekday = weekdays[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
        return <div key={date} style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '10px 12px', background: '#f6f2ec', borderRadius: 9 }}>
            <strong style={{ fontSize: 15 }}>{y}년 {m}월 {d}일 ({weekday})</strong>
            <span style={{ fontSize: 12, color: 'var(--admin-muted)', flexShrink: 0 }}>{entries.length}건</span>
          </div>
          {entries.map(item => <button type="button" key={item.contract ? 'contract:' + item.contract.id : 'manual:' + item.manual?.id}
            onClick={() => item.contract ? openEdit(item.contract) : item.manual && openManual(item.manual)}
            style={{ display: 'flex', alignItems: 'flex-start', gap: 10, width: '100%', padding: '14px 5px', border: 0, borderBottom: '1px solid var(--admin-line)', background: 'transparent', color: 'var(--admin-ink)', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
            <strong style={{ fontSize: 15, minWidth: 55, flexShrink: 0, color: 'var(--admin-accent)', fontVariantNumeric: 'tabular-nums' }}>{item.time || '미정'}</strong>
            <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 5, overflowWrap: 'anywhere' }}>
              <strong style={{ fontSize: 15 }}>{item.title}</strong>
              <span style={{ fontSize: 14 }}>{item.venue || '장소 미입력'}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: item.names.length ? 'var(--admin-green)' : 'var(--admin-muted)' }}>{item.names.length ? '작가: ' + item.names.join(', ') : '작가 미배정'}</span>
              {item.memo ? <span style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--admin-muted)', whiteSpace: 'pre-wrap' }}>{item.memo}</span> : null}
              {item.manual ? <span style={{ fontSize: 11, color: 'var(--admin-muted)' }}>수동 등록 일정</span> : null}
            </div>
            <ChevronRight size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--admin-muted)' }} />
          </button>)}
        </div>;
      })}
    </section>

    {createDate ? <div onClick={() => setCreateDate('')} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', padding: 18, zIndex: 80 }}>
      <section className="admin-card" onClick={event => event.stopPropagation()} style={{ width: 'min(640px, 100%)', maxHeight: '90vh', overflow: 'auto', position: 'relative' }}>
        <button onClick={() => setCreateDate('')} aria-label="닫기" style={{ position: 'absolute', right: 18, top: 18, border: 0, background: 'transparent', cursor: 'pointer' }}><X size={22} /></button>
        <p className="admin-kicker">MANUAL SCHEDULE</p>
        <h2>{createDate} 일정 직접 입력</h2>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-toolbar" style={{ marginTop: 18 }}>
          <label className="admin-field">일정 제목<input value={manual.title} onChange={e => setManual(v => ({ ...v, title: e.target.value }))} placeholder="예: 외부 웨딩 서브 촬영" /></label>
          <label className="admin-field">시간<input value={manual.time} onChange={e => setManual(v => ({ ...v, time: e.target.value }))} placeholder="예: 13:00" /></label>
          <label className="admin-field">장소<input value={manual.venue} onChange={e => setManual(v => ({ ...v, venue: e.target.value }))} placeholder="예: 지타워컨벤션 2층" /></label>
          <label className="admin-field">연락처<input value={manual.contact} onChange={e => setManual(v => ({ ...v, contact: e.target.value }))} placeholder="고객/현장 담당자 연락처" /></label>
        </div>
        <label className="admin-field" style={{ marginTop: 12 }}>상세 메모<textarea value={manual.details} onChange={e => setManual(v => ({ ...v, details: e.target.value }))} placeholder="도착시간, 촬영범위, 준비사항 등" /></label>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
          {(data?.staff || []).filter(staff => staff.active).map(staff => <label key={staff.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <input type="checkbox" checked={manual.staffIds.includes(staff.id)} onChange={e => setManual(v => ({ ...v, staffIds: e.target.checked ? [...v.staffIds, staff.id] : v.staffIds.filter(id => id !== staff.id) }))} />
            {staff.displayName} ({staff.username})
          </label>)}
        </div>
        <button className="admin-button primary" style={{ marginTop: 18 }} disabled={isPending || !manual.title || !manual.staffIds.length} onClick={() => void saveManual()}>{isPending ? '등록 중' : '이 날짜에 일정 등록'}</button>
      </section>
    </div> : null}

    {editing ? <div onClick={() => setEditing(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', padding: 18, zIndex: 80 }}>
      <section className="admin-card" onClick={event => event.stopPropagation()} style={{ width: 'min(620px, 100%)', maxHeight: '90vh', overflow: 'auto', position: 'relative' }}>
        <button onClick={() => setEditing(null)} aria-label="닫기" style={{ position: 'absolute', right: 18, top: 18, border: 0, background: 'transparent', cursor: 'pointer' }}><X size={22} /></button>
        <p className="admin-kicker">SHOOT DETAIL</p>
        <h2>{editing.groom} · {editing.bride}</h2>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <p style={{ marginTop: 4 }}>{editing.weddingDate} · {assignees(editing.id).length ? `배정 작가: ${assignees(editing.id).join(', ')}` : '작가 미배정'}</p>
        <div className="admin-toolbar" style={{ marginTop: 18 }}>
          <label className="admin-field">예식 시간<input value={form.weddingTime} onChange={e => setForm(value => ({ ...value, weddingTime: e.target.value }))} placeholder="예: 13:00" /></label>
          <label className="admin-field">예식장<input value={form.weddingVenue} onChange={e => setForm(value => ({ ...value, weddingVenue: e.target.value }))} placeholder="예식장명" /></label>
          <label className="admin-field">홀명<input value={form.weddingHall} onChange={e => setForm(value => ({ ...value, weddingHall: e.target.value }))} placeholder="홀명" /></label>
          <label className="admin-field">신부 연락처<input value={form.bridePhone} onChange={e => setForm(value => ({ ...value, bridePhone: e.target.value }))} placeholder="010-0000-0000" /></label>
          <label className="admin-field">신랑 연락처<input value={form.groomPhone} onChange={e => setForm(value => ({ ...value, groomPhone: e.target.value }))} placeholder="010-0000-0000" /></label>
        </div>
        <div style={{ marginTop: 14 }}>
          <strong style={{ display: 'block', marginBottom: 8 }}>배정 작가</strong>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {(data?.staff || []).filter(staff => staff.active || assignedIds(editing.id).includes(staff.id)).map(staff => <label key={staff.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <input type="checkbox" checked={form.staffIds.includes(staff.id)} onChange={e => setForm(v => ({ ...v, staffIds: e.target.checked ? [...v.staffIds, staff.id] : v.staffIds.filter(id => id !== staff.id) }))} />
              {staff.displayName} ({staff.username}){staff.active ? '' : ' · 비활성'}
            </label>)}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18, alignItems: 'center' }}>
          <button className="admin-button primary" disabled={isPending} onClick={() => void saveEdit()}>{isPending ? '저장 중' : '수정 저장'}</button>
          <Link className="admin-button" href={`/admin/customers/${editing.id}`}>고객 상세</Link>
          {message ? <span className={error ? "admin-badge orange" : "admin-badge green"}>{message}</span> : null}
        </div>
      </section>
    </div> : null}

    {manualDetail ? <div onClick={() => setManualDetail(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', padding: 18, zIndex: 80 }}>
      <section className="admin-card" onClick={event => event.stopPropagation()} style={{ width: 'min(640px, 100%)', maxHeight: '90vh', overflow: 'auto', position: 'relative' }}>
        <button onClick={() => setManualDetail(null)} aria-label="닫기" style={{ position: 'absolute', right: 18, top: 18, border: 0, background: 'transparent', cursor: 'pointer' }}><X size={22} /></button>
        <p className="admin-kicker">MANUAL SCHEDULE</p>
        <h2>{manualDetail.date} 수동 일정 수정</h2>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-toolbar" style={{ marginTop: 18 }}>
          <label className="admin-field">일정 제목<input value={manual.title} onChange={e => setManual(v => ({ ...v, title: e.target.value }))} /></label>
          <label className="admin-field">시간<input value={manual.time} onChange={e => setManual(v => ({ ...v, time: e.target.value }))} placeholder="예: 13:00" /></label>
          <label className="admin-field">장소<input value={manual.venue} onChange={e => setManual(v => ({ ...v, venue: e.target.value }))} /></label>
          <label className="admin-field">연락처<input value={manual.contact} onChange={e => setManual(v => ({ ...v, contact: e.target.value }))} /></label>
        </div>
        <label className="admin-field" style={{ marginTop: 12 }}>상세 메모<textarea value={manual.details} onChange={e => setManual(v => ({ ...v, details: e.target.value }))} /></label>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
          {(data?.staff || []).filter(staff => staff.active).map(staff => <label key={staff.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <input type="checkbox" checked={manual.staffIds.includes(staff.id)} onChange={e => setManual(v => ({ ...v, staffIds: e.target.checked ? [...v.staffIds, staff.id] : v.staffIds.filter(id => id !== staff.id) }))} />
            {staff.displayName} ({staff.username})
          </label>)}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          <button className="admin-button primary" disabled={isPending || !manual.title || !manual.staffIds.length} onClick={async () => {
            const saved = await mutate({ type: 'update_manual_schedule', id: manualDetail.id, date: manualDetail.date, ...manual });
            if (!saved) return;
            setManualDetail(null);
          }}>{isPending ? '저장 중' : '수정 저장'}</button>
          <button className="admin-button" disabled={isPending} onClick={() => void deleteManual()}>삭제</button>
        </div>
      </section>
    </div> : null}
  </main>;
}

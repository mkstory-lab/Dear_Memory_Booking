'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, LogOut } from 'lucide-react';

type Schedule = {
  id: string; source: 'contract' | 'manual'; number: string; title: string; groom: string; bride: string; groomPhone: string; bridePhone: string;
  weddingDate: string; weddingTime: string; weddingVenue: string; weddingHall: string; productId: string; stage: string; memo: string; details: string; contact: string;
};
type Staff = { id: string; username: string; displayName: string };
const weekdays = ['일','월','화','수','목','금','토'];
const productName = (id: string) => id === 'album_plus' ? '화보형' : id === 'standard' ? '실속형' : '상품 확인';

function monthShift(month: string, delta: number) {
  const [y,m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`;
}
function currentMonth() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year:'numeric', month:'2-digit' }).format(new Date());
}

export default function StaffClient({ hasSession }: { hasSession: boolean }) {
  const [auth, setAuth] = useState(hasSession);
  const [loadingSchedules, setLoadingSchedules] = useState(hasSession);
  const [scheduleError, setScheduleError] = useState('');
  const requestRef = useRef<AbortController | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [month, setMonth] = useState(currentMonth());
  const [selectedId, setSelectedId] = useState('');

  async function loadSchedule() {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoadingSchedules(true); setScheduleError('');
    try {
      const response = await fetch('/api/staff/schedule', { cache: 'no-store', signal: controller.signal });
      const result = await response.json();
      if (controller.signal.aborted) return;
      if (response.status === 401 || response.status === 403 || result.error === '사용할 수 없는 작가 계정입니다.') {
        setStaff(null); setSchedules([]); setAuth(false);
        return;
      }
      if (!response.ok || !result.staff || !Array.isArray(result.schedules)) throw new Error(result.error || '스케줄을 불러오지 못했습니다.');
      setStaff(result.staff); setSchedules(result.schedules); setAuth(true);
    } catch (cause) {
      if (!controller.signal.aborted) setScheduleError(cause instanceof Error ? cause.message : '스케줄을 불러오지 못했습니다.');
    } finally {
      if (!controller.signal.aborted) setLoadingSchedules(false);
    }
  }
  useEffect(() => {
    if (hasSession) void loadSchedule();
    return () => requestRef.current?.abort();
  }, [hasSession]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    if (loggingIn) return;
    setError(''); setLoggingIn(true);
    try {
      const response = await fetch('/api/staff/schedule', { method:'POST', cache:'no-store', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ username, password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '로그인할 수 없습니다.');
      if (!result.staff || !Array.isArray(result.schedules)) throw new Error('스케줄을 불러오지 못했습니다. 다시 시도해 주세요.');
      setStaff(result.staff); setSchedules(result.schedules); setAuth(true); setLoadingSchedules(false); setScheduleError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '로그인할 수 없습니다.');
    } finally {
      setPassword(''); setLoggingIn(false);
    }
  }
  async function logout() {
    requestRef.current?.abort();
    setLoadingSchedules(false); setScheduleError(''); setSelectedId('');
    try {
      const response = await fetch('/api/staff/session', { method:'DELETE' });
      if (!response.ok) throw new Error('로그아웃하지 못했습니다.');
      setAuth(false); setStaff(null); setSchedules([]);
    } catch {
      setStaff(null); setSchedules([]); setScheduleError('로그아웃하지 못했습니다. 다시 시도해 주세요.');
    }
  }

  const [year, monthNumber] = month.split('-').map(Number);
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const monthSchedules = useMemo(() => schedules.filter(item => item.weddingDate.startsWith(month)), [schedules, month]);
  const allScheduleGroups = useMemo(() => {
    const sorted = [...schedules].sort((a, b) => `${a.weddingDate} ${a.weddingTime}`.localeCompare(`${b.weddingDate} ${b.weddingTime}`));
    const groups: Array<{ month: string; items: Schedule[] }> = [];
    for (const item of sorted) {
      const key = item.weddingDate.slice(0, 7);
      const last = groups[groups.length - 1];
      if (!last || last.month !== key) groups.push({ month: key, items: [item] });
      else last.items.push(item);
    }
    return groups;
  }, [schedules]);
  const byDate = useMemo(() => {
    const map = new Map<string, Schedule[]>();
    for (const item of monthSchedules) map.set(item.weddingDate, [...(map.get(item.weddingDate) || []), item]);
    return map;
  }, [monthSchedules]);
  const selected = schedules.find(item => item.id === selectedId);
  const cells = Array.from({length:firstDay + days}, (_,i) => i < firstDay ? null : i-firstDay+1);

  if (!auth) return <main className="staff-login"><section className="staff-login-card"><p className="staff-kicker">DEAR MEMORY</p><h1>작가 스케줄 로그인</h1><p>대표에게 받은 아이디와 비밀번호로 로그인해 주세요.</p><form onSubmit={login}><label>아이디<input value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" required /></label><label>비밀번호<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required /></label><button type="submit" disabled={loggingIn} aria-busy={loggingIn}>{loggingIn ? '로그인 중…' : '로그인'}</button></form>{error ? <p className="staff-error">{error}</p> : null}</section></main>;

  return <main className="staff-app">
    <header className="staff-header"><div><p className="staff-kicker">DEAR MEMORY · STAFF</p><h1>{staff ? staff.displayName + ' 작가님 스케줄' : '작가 스케줄'}</h1></div><button onClick={logout}><LogOut size={16}/>로그아웃</button></header>
    <section className="staff-summary"><CalendarDays size={18}/><strong aria-live="polite">{loadingSchedules ? '일정 동기화 중…' : scheduleError ? '일정 조회 실패' : '전체 배정 ' + schedules.length + '건'}</strong><span>본인에게 배정된 일정만 표시됩니다.</span></section>
    {scheduleError ? <section className="staff-summary" role="alert"><span>{scheduleError}</span><button type="button" onClick={()=>void loadSchedule()}>다시 불러오기</button></section> : null}
    <section className="staff-calendar-card" aria-busy={loadingSchedules}>
      <div className="staff-calendar-head"><button onClick={()=>setMonth(v=>monthShift(v,-1))}>‹</button><h2>{year}년 {monthNumber}월</h2><button onClick={()=>setMonth(v=>monthShift(v,1))}>›</button></div>
      <div className="staff-calendar-grid">{weekdays.map(day=><div className="staff-weekday" key={day}>{day}</div>)}{cells.map((day,index)=>{
        if(!day) return <div className="staff-day empty" key={`empty-${index}`}/>;
        const date=`${month}-${String(day).padStart(2,'0')}`;
        const items=byDate.get(date)||[];
        return <div className="staff-day" key={date}><span className="staff-date">{day}</span>{items.map(item=><button key={item.id} onClick={()=>setSelectedId(item.id)}><strong>{item.weddingTime || '시간 확인'}</strong><span>{item.source === 'manual' ? item.title : item.bride + ' 신부'}</span><small>{item.weddingVenue || '장소 확인'}</small></button>)}</div>;
      })}</div>
    </section>
    <section className="staff-list">
      <h2>전체 배정 일정</h2>
      {loadingSchedules ? <p role="status">최신 배정 일정을 확인하는 중입니다.</p> : scheduleError ? <p>일정 조회를 다시 시도해 주세요.</p> : allScheduleGroups.length ? allScheduleGroups.map(group => {
        const [groupYear, groupMonth] = group.month.split('-');
        return <div key={group.month} className="staff-month-group">
          <h3>{groupYear}년 {Number(groupMonth)}월 <span>{group.items.length}건</span></h3>
          {group.items.map(item => <button key={item.id} onClick={()=>setSelectedId(item.id)}>
            <div><strong>{item.weddingDate} {item.weddingTime || ''}</strong><span>{item.source === 'manual' ? item.title : item.groom + ' · ' + item.bride}</span></div>
            <span>{item.weddingVenue} {item.weddingHall}</span>
          </button>)}
        </div>;
      }) : <p>배정된 일정이 없습니다.</p>}
    </section>
    {selected ? <div className="staff-modal-backdrop" onClick={()=>setSelectedId('')}><section className="staff-modal" onClick={e=>e.stopPropagation()}><button className="staff-close" onClick={()=>setSelectedId('')}>×</button><p className="staff-kicker">{selected.source === 'manual' ? 'MANUAL SCHEDULE' : 'SHOOT DETAIL'}</p><h2>{selected.source === 'manual' ? selected.title : selected.groom + ' · ' + selected.bride}</h2><dl><div><dt>일시</dt><dd>{selected.weddingDate} {selected.weddingTime || '-'}</dd></div><div><dt>장소</dt><dd>{selected.weddingVenue || '-'} {selected.weddingHall}</dd></div>{selected.source === 'manual' ? <><div><dt>연락처</dt><dd>{selected.contact || '-'}</dd></div>{selected.details ? <div><dt>상세 메모</dt><dd>{selected.details}</dd></div> : null}</> : <><div><dt>신부 연락처</dt><dd>{selected.bridePhone || '-'}</dd></div><div><dt>신랑 연락처</dt><dd>{selected.groomPhone || '-'}</dd></div><div><dt>상품</dt><dd>{productName(selected.productId)}</dd></div><div><dt>진행 상태</dt><dd>{selected.stage}</dd></div>{selected.memo ? <div><dt>대표 메모</dt><dd>{selected.memo}</dd></div>:null}</>}</dl></section></div>:null}
  </main>;
}

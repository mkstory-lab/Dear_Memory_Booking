'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { currentSeoulDay, staffPayoutKey, staffPayoutStatus, type StaffPayout, type StaffPayoutStatus, type StaffPayoutTargetType } from '@/lib/admin/staffPayout';

type Staff = { id: string; username: string; displayName: string; active: boolean; createdAt: string; updatedAt: string };
type Assignment = { contractId: string; staffIds: string[]; updatedAt: string };
type Contract = { id: string; number: string; groom: string; bride: string; weddingDate: string; weddingTime: string; weddingVenue: string; weddingHall: string; status: string };
type ManualSchedule = { id: string; title: string; date: string; time: string; venue: string; details: string; contact: string; staffIds: string[]; active: boolean; createdAt: string; updatedAt: string };
type StaffData = { today?: string; staff: Staff[]; assignments: Record<string, Assignment>; manualSchedules: ManualSchedule[]; payouts?: Record<string, StaffPayout>; contracts: Contract[] };
type PayoutFilter = 'due' | 'unpaid' | 'paid' | 'all';
type PayoutRow = {
  key: string;
  targetType: StaffPayoutTargetType;
  targetId: string;
  staffId: string;
  staffName: string;
  staffActive: boolean;
  date: string;
  time: string;
  title: string;
  venue: string;
  refLabel: string;
  paid: boolean;
  paidAt: string | null;
  status: StaffPayoutStatus;
};

export default function StaffAdminPage() {
  const [data, setData] = useState<StaffData | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [pendingPayoutKey, setPendingPayoutKey] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [manual, setManual] = useState({ title: '', date: '', time: '', venue: '', details: '', contact: '', staffIds: [] as string[] });
  const [payoutFilter, setPayoutFilter] = useState<PayoutFilter>('due');
  const [payoutStaffFilter, setPayoutStaffFilter] = useState('all');

  const load = useCallback(async () => {
    const response = await fetch('/api/referrals/admin/staff', { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '작가 정보를 불러오지 못했습니다.');
    setData(result);
  }, []);

  useEffect(() => { void load().catch(cause => setError(cause instanceof Error ? cause.message : '불러오지 못했습니다.')); }, [load]);

  async function mutate(command: Record<string, unknown>) {
    setPending(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/referrals/admin/staff', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: crypto.randomUUID(), command }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '저장하지 못했습니다.');
      setData(result);
      setMessage('저장했습니다.');
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '저장하지 못했습니다.');
      return false;
    } finally { setPending(false); }
  }

  const today = data?.today || currentSeoulDay();

  const activeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (!data) return counts;
    for (const assignment of Object.values(data.assignments)) {
      for (const id of assignment.staffIds) counts.set(id, (counts.get(id) || 0) + 1);
    }
    for (const schedule of data.manualSchedules || []) {
      for (const id of schedule.staffIds) counts.set(id, (counts.get(id) || 0) + 1);
    }
    return counts;
  }, [data]);

  const payoutRows = useMemo<PayoutRow[]>(() => {
    if (!data) return [];
    const staffMap = new Map(data.staff.map(item => [item.id, item]));
    const payouts = data.payouts || {};
    const rows: PayoutRow[] = [];

    const pushRow = (
      targetType: StaffPayoutTargetType,
      targetId: string,
      staffId: string,
      info: { date: string; time: string; title: string; venue: string; refLabel: string },
    ) => {
      const staff = staffMap.get(staffId);
      if (!staff) return;
      const key = staffPayoutKey(targetType, targetId, staffId);
      const payout = payouts[key];
      const paid = payout?.paid === true;
      rows.push({
        key,
        targetType,
        targetId,
        staffId,
        staffName: staff.displayName,
        staffActive: staff.active,
        date: info.date,
        time: info.time,
        title: info.title,
        venue: info.venue,
        refLabel: info.refLabel,
        paid,
        paidAt: paid ? payout?.paidAt || null : null,
        status: staffPayoutStatus(info.date, today, paid),
      });
    };

    for (const contract of data.contracts) {
      if (contract.status === 'cancelled') continue;
      for (const staffId of data.assignments[contract.id]?.staffIds || []) {
        pushRow('contract', contract.id, staffId, {
          date: contract.weddingDate,
          time: contract.weddingTime,
          title: `${contract.groom} · ${contract.bride}`,
          venue: `${contract.weddingVenue} ${contract.weddingHall}`.trim() || '장소 미입력',
          refLabel: contract.number,
        });
      }
    }

    for (const schedule of data.manualSchedules || []) {
      for (const staffId of schedule.staffIds) {
        pushRow('manual', schedule.id, staffId, {
          date: schedule.date,
          time: schedule.time,
          title: schedule.title,
          venue: schedule.venue || '장소 미입력',
          refLabel: '수동 일정',
        });
      }
    }

    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time) || a.staffName.localeCompare(b.staffName, 'ko'));
  }, [data, today]);

  const payoutSummary = useMemo(() => {
    const scoped = payoutStaffFilter === 'all' ? payoutRows : payoutRows.filter(row => row.staffId === payoutStaffFilter);
    return {
      dueCount: scoped.filter(row => row.date <= today || row.paid).length,
      unpaidCount: scoped.filter(row => row.status === 'unpaid').length,
      paidCount: scoped.filter(row => row.paid).length,
      allCount: scoped.length,
    };
  }, [payoutRows, payoutStaffFilter, today]);

  const filteredPayoutRows = useMemo(() => {
    return payoutRows.filter(row => {
      if (payoutStaffFilter !== 'all' && row.staffId !== payoutStaffFilter) return false;
      if (payoutFilter === 'due') return row.date <= today || row.paid;
      if (payoutFilter === 'unpaid') return row.status === 'unpaid';
      if (payoutFilter === 'paid') return row.paid;
      return true;
    });
  }, [payoutRows, payoutFilter, payoutStaffFilter, today]);

  async function togglePayout(row: PayoutRow) {
    setPendingPayoutKey(row.key);
    try {
      await mutate({
        type: 'set_staff_payout',
        targetType: row.targetType,
        targetId: row.targetId,
        staffId: row.staffId,
        paid: !row.paid,
      });
    } finally {
      setPendingPayoutKey('');
    }
  }

  return <main className="admin-page">
    <div className="admin-page-heading"><div><p className="admin-kicker">TEAM</p><h1>작가 계정 · 스케줄 관리</h1><p>작가 계정을 만들고 계약별 촬영 스케줄을 배정합니다. 작가는 /staff에서 본인 일정만 확인합니다.</p></div></div>
    {error ? <p className="admin-error">{error}</p> : null}{message ? <p className="admin-badge green">{message}</p> : null}
    <section className="admin-card">
      <div className="admin-card-header"><h2>작가 계정 만들기</h2><span className="admin-badge">{data?.staff.length || 0}명</span></div>
      <div className="admin-toolbar">
        <label className="admin-field">작가 이름<input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="예: 김동준" /></label>
        <label className="admin-field">로그인 아이디<input value={username} onChange={e => setUsername(e.target.value)} placeholder="예: dongjun" /></label>
        <label className="admin-field">비밀번호<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="8자 이상" /></label>
        <button className="admin-button primary" disabled={pending || !displayName || !username || password.length < 8} onClick={async () => {
          if (await mutate({ type: 'create_staff', displayName, username, password })) { setDisplayName(''); setUsername(''); setPassword(''); }
        }}>계정 생성</button>
      </div>
    </section>
    <section className="admin-card" style={{ marginTop: 18 }}>
      <div className="admin-card-header"><h2>작가 목록</h2><span className="admin-badge">로그인 주소 /staff</span></div>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>작가</th><th>아이디</th><th>상태</th><th>배정 일정</th><th>관리</th></tr></thead><tbody>
        {(data?.staff || []).map(staff => <tr key={staff.id}>
          <td><strong>{staff.displayName}</strong></td><td>{staff.username}</td>
          <td><span className={`admin-badge ${staff.active ? 'green' : 'red'}`}>{staff.active ? '활성' : '비활성'}</span></td>
          <td>{activeCounts.get(staff.id) || 0}건</td>
          <td><div className="admin-toolbar">
            <button className="admin-button" disabled={pending} onClick={() => {
              const next = prompt('새 비밀번호를 입력하세요. (8자 이상)');
              if (next) void mutate({ type: 'change_staff_password', staffId: staff.id, password: next });
            }}>비밀번호 변경</button>
            <button className="admin-button" disabled={pending} onClick={() => void mutate({ type: 'set_staff_active', staffId: staff.id, active: !staff.active })}>{staff.active ? '로그인 중지' : '다시 활성화'}</button>
          </div></td>
        </tr>)}
      </tbody></table>{!data ? <p className="admin-empty">불러오는 중입니다.</p> : !data.staff.length ? <p className="admin-empty">아직 등록한 작가가 없습니다.</p> : null}</div>
    </section>
    <section className="admin-card" style={{ marginTop: 18 }}>
      <div className="admin-card-header">
        <div>
          <h2>촬영 페이 지급 현황</h2>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--admin-muted)' }}>촬영 날짜가 지난 건은 미지급으로 표시되며, 토글 시 작가 포털(/staff)에 즉시 반영됩니다.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className={`admin-badge ${payoutSummary.unpaidCount ? 'orange' : ''}`}>미지급 {payoutSummary.unpaidCount}건</span>
          <span className="admin-badge green">지급 완료 {payoutSummary.paidCount}건</span>
        </div>
      </div>
      <div className="staff-payout-filters">
        <div className="staff-payout-tabs">
          <button type="button" className={`staff-payout-tab ${payoutFilter === 'due' ? 'is-active' : ''}`} onClick={() => setPayoutFilter('due')}>정산 대상 ({payoutSummary.dueCount})</button>
          <button type="button" className={`staff-payout-tab ${payoutFilter === 'unpaid' ? 'is-active' : ''}`} onClick={() => setPayoutFilter('unpaid')}>미지급만 ({payoutSummary.unpaidCount})</button>
          <button type="button" className={`staff-payout-tab ${payoutFilter === 'paid' ? 'is-active' : ''}`} onClick={() => setPayoutFilter('paid')}>지급 완료 ({payoutSummary.paidCount})</button>
          <button type="button" className={`staff-payout-tab ${payoutFilter === 'all' ? 'is-active' : ''}`} onClick={() => setPayoutFilter('all')}>예정 포함 전체 ({payoutSummary.allCount})</button>
        </div>
        <select aria-label="작가 필터" value={payoutStaffFilter} onChange={e => setPayoutStaffFilter(e.target.value)} style={{ minHeight: 36, padding: '0 10px', border: '1px solid var(--admin-line)', borderRadius: 10, background: '#fff' }}>
          <option value="all">전체 작가</option>
          {(data?.staff || []).map(staff => <option key={staff.id} value={staff.id}>{staff.displayName}{staff.active ? '' : ' (비활성)'}</option>)}
        </select>
      </div>
      <div>
        {filteredPayoutRows.map(row => {
          const isSaving = pendingPayoutKey === row.key;
          const badgeClass = row.status === 'paid' ? 'green' : row.status === 'unpaid' ? 'orange' : '';
          const statusLabel = row.status === 'paid'
            ? `지급 완료${row.paidAt ? ` (${row.paidAt})` : ''}`
            : row.status === 'unpaid'
              ? '미지급'
              : row.date === today ? '오늘 촬영' : '촬영 예정';
          return <div className="staff-payout-row" key={row.key}>
            <div className="staff-payout-meta">
              <strong>{row.date} {row.time || ''} · {row.title} · {row.staffName}{row.staffActive ? '' : ' (비활성)'}</strong>
              <span>{row.venue} · {row.refLabel}</span>
            </div>
            <div className="staff-payout-actions">
              <span className={`admin-badge ${badgeClass}`}>{statusLabel}</span>
              <button
                type="button"
                role="switch"
                aria-checked={row.paid}
                aria-label={`${row.date} ${row.title} ${row.staffName} 페이 지급 완료 전환`}
                className={`staff-payout-toggle ${row.paid ? 'is-paid' : ''}`}
                disabled={pending}
                onClick={() => void togglePayout(row)}
              >
                <span className="staff-payout-track"><span className="staff-payout-thumb" /></span>
                <span>{isSaving ? '저장 중…' : row.paid ? '지급 완료' : '미지급'}</span>
              </button>
            </div>
          </div>;
        })}
        {!data ? <p className="admin-empty">불러오는 중입니다.</p> : !filteredPayoutRows.length ? <p className="admin-empty">해당 조건의 페이 지급 내역이 없습니다.</p> : null}
      </div>
    </section>
    <section className="admin-card" style={{ marginTop: 18 }}>
      <div className="admin-card-header"><h2>수동 스케줄 추가</h2><span className="admin-badge">계약/Drive 자료 없어도 등록</span></div>
      <div className="admin-toolbar">
        <label className="admin-field">일정 제목<input value={manual.title} onChange={e => setManual(v => ({ ...v, title: e.target.value }))} placeholder="예: 영등포 웨딩 서브 촬영" /></label>
        <label className="admin-field">날짜<input type="date" value={manual.date} onChange={e => setManual(v => ({ ...v, date: e.target.value }))} /></label>
        <label className="admin-field">시간<input value={manual.time} onChange={e => setManual(v => ({ ...v, time: e.target.value }))} placeholder="예: 12:30" /></label>
        <label className="admin-field">장소<input value={manual.venue} onChange={e => setManual(v => ({ ...v, venue: e.target.value }))} placeholder="예: 영등포 ○○웨딩홀" /></label>
        <label className="admin-field">연락처<input value={manual.contact} onChange={e => setManual(v => ({ ...v, contact: e.target.value }))} placeholder="현장 담당자 연락처 등" /></label>
      </div>
      <label className="admin-field" style={{ marginTop: 12 }}>상세 메모<textarea value={manual.details} onChange={e => setManual(v => ({ ...v, details: e.target.value }))} placeholder="도착 시간, 촬영 범위, 페이, 준비물 등" /></label>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
        {(data?.staff || []).filter(staff => staff.active).map(staff => <label key={staff.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <input type="checkbox" checked={manual.staffIds.includes(staff.id)} onChange={e => setManual(v => ({ ...v, staffIds: e.target.checked ? [...v.staffIds, staff.id] : v.staffIds.filter(id => id !== staff.id) }))} />{staff.displayName}
        </label>)}
      </div>
      <button className="admin-button primary" style={{ marginTop: 14 }} disabled={pending || !manual.title || !manual.date || !manual.staffIds.length} onClick={async () => {
        if (await mutate({ type: 'create_manual_schedule', ...manual })) setManual({ title: '', date: '', time: '', venue: '', details: '', contact: '', staffIds: [] });
      }}>수동 일정 등록</button>
    </section>
    <section className="admin-card" style={{ marginTop: 18 }}>
      <div className="admin-card-header"><h2>수동 일정 목록</h2><span className="admin-badge">{data?.manualSchedules?.length || 0}건</span></div>
      <div className="admin-list">{(data?.manualSchedules || []).map(schedule => <div className="admin-list-item" key={schedule.id}>
        <div><strong>{schedule.date} {schedule.time} · {schedule.title}</strong><span>{schedule.venue || '장소 미입력'} · 배정: {schedule.staffIds.map(id => data?.staff.find(s => s.id === id)?.displayName).filter(Boolean).join(', ') || '-'}</span>{schedule.details ? <small>{schedule.details}</small> : null}</div>
        <button className="admin-button" disabled={pending} onClick={() => { if (confirm('이 수동 일정을 삭제할까요?')) void mutate({ type: 'delete_manual_schedule', id: schedule.id }); }}>삭제</button>
      </div>)}{data && !data.manualSchedules.length ? <p className="admin-empty">수동 등록 일정이 없습니다.</p> : null}</div>
    </section>
    <section className="admin-card" style={{ marginTop: 18 }}>
      <div className="admin-card-header"><h2>촬영 스케줄 배정</h2><span className="admin-badge">계약별 다중 배정 가능</span></div>
      <div className="admin-list">
        {(data?.contracts || []).filter(contract => contract.status !== 'cancelled').slice().sort((a,b) => a.weddingDate.localeCompare(b.weddingDate)).map(contract => {
          const assigned = new Set(data?.assignments[contract.id]?.staffIds || []);
          return <div className="admin-list-item" key={contract.id} style={{ alignItems: 'flex-start' }}>
            <div><strong>{contract.weddingDate} {contract.weddingTime} · {contract.groom} · {contract.bride}</strong><span>{contract.weddingVenue} {contract.weddingHall} · {contract.number}</span></div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              {(data?.staff || []).filter(staff => staff.active).map(staff => <label key={staff.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <input type="checkbox" checked={assigned.has(staff.id)} disabled={pending} onChange={event => {
                  const next = new Set(assigned);
                  if (event.target.checked) next.add(staff.id); else next.delete(staff.id);
                  void mutate({ type: 'assign_contract', contractId: contract.id, staffIds: [...next] });
                }} />{staff.displayName}
              </label>)}
            </div>
          </div>;
        })}
      </div>
    </section>
  </main>;
}

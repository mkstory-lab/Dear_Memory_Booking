import { createHash } from 'node:crypto';
import { createGasJournalTransport } from '@/lib/referrals/gasStore';
import { NextRequest, NextResponse } from 'next/server';
import { projectAdminCrm } from '@/lib/admin/crm';
import { normalizeStaffUsername, projectStaff, staffPasswordMatches, type StaffState, type StaffRecord } from '@/lib/admin/staff';
import type { Event } from '@/lib/referrals/ledger';
import { sameOrigin } from '@/lib/referrals/adminAuth';
import { createStaffSession, STAFF_SESSION_COOKIE, STAFF_SESSION_SECONDS, verifyStaffSession } from '@/lib/admin/staffAuth';
import { rateLimit, referralSettings, referralStore } from '@/lib/referrals/server';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };

function assignedSchedule(history: Event[], staffState: StaffState, staff: StaffRecord) {
  const crm = projectAdminCrm(history);
  const assignedIds = new Set(Object.values(staffState.assignments)
    .filter(item => item.staffIds.includes(staff.id))
    .map(item => item.contractId));
  const contractSchedules = crm.contracts
    .filter(contract => assignedIds.has(contract.id) && contract.status !== 'cancelled')
    .map(contract => ({
      id: contract.id,
      source: 'contract' as const,
      number: contract.number,
      title: `${contract.groom} · ${contract.bride}`,
      groom: contract.groom,
      bride: contract.bride,
      groomPhone: contract.groomPhone,
      bridePhone: contract.bridePhone,
      weddingDate: contract.weddingDate,
      weddingTime: contract.weddingTime,
      weddingVenue: contract.weddingVenue,
      weddingHall: contract.weddingHall,
      productId: contract.productId,
      stage: contract.stage,
      memo: contract.memo,
      details: '',
      contact: '',
    }));
  const manualSchedules = Object.values(staffState.manualSchedules)
    .filter(item => item.active && item.staffIds.includes(staff.id))
    .map(item => ({
      id: item.id,
      source: 'manual' as const,
      number: '',
      title: item.title,
      groom: '',
      bride: '',
      groomPhone: '',
      bridePhone: '',
      weddingDate: item.date,
      weddingTime: item.time,
      weddingVenue: item.venue,
      weddingHall: '',
      productId: '',
      stage: '수동 일정',
      memo: '',
      details: item.details,
      contact: item.contact,
    }));
  const schedules = [...contractSchedules, ...manualSchedules]
    .sort((a, b) => `${a.weddingDate} ${a.weddingTime}`.localeCompare(`${b.weddingDate} ${b.weddingTime}`));
  return { staff: { id: staff.id, username: staff.username, displayName: staff.displayName }, schedules };
}

export async function GET(request: NextRequest) {
  try {
    const settings = referralSettings();
    const session = verifyStaffSession(request.cookies.get(STAFF_SESSION_COOKIE)?.value, settings.sessionSecret);
    if (!session) return NextResponse.json({ error: '작가 로그인이 필요합니다.' }, { status: 401, headers });

    const result = await referralStore().transaction(history => {
      const staffState = projectStaff(history);
      const staff = staffState.staff[session.staffId];
      if (!staff?.active || staff.username !== session.username) throw new Error('사용할 수 없는 작가 계정입니다.');
      return { events: [], result: assignedSchedule(history, staffState, staff) };
    });
    return NextResponse.json(result, { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '작가 스케줄을 불러오지 못했습니다.' }, { status: 503, headers });
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: '허용되지 않은 요청입니다.' }, { status: 403, headers });
  try {
    const settings = referralSettings();
    const text = await request.text();
    if (text.length > 2048) throw new Error('입력값을 확인해 주세요.');
    const body = JSON.parse(text);
    const username = normalizeStaffUsername(String(body.username || ''));
    if (!/^[a-z0-9._-]{3,32}$/.test(username) || typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128) {
      return NextResponse.json({ error: '아이디 또는 비밀번호를 확인해 주세요.' }, { status: 401, headers });
    }
    // Enable only after the existing Apps Script deployment supports limit_read.
    const startedAt = performance.now();
    let history: Event[];
    if (process.env.STAFF_LOGIN_COMBINED_JOURNAL === 'true') {
      const ip = request.headers.get('x-vercel-forwarded-for') || 'unknown';
      const key = createHash('sha256').update(settings.secret + ':login:' + ip).digest('hex');
      const combined = await createGasJournalTransport(settings.url, settings.secret).limitRead(key, 10);
      if (!combined.allowed) throw new Error('요청이 많습니다. 잠시 후 다시 시도해 주세요.');
      if (!combined.snapshot || !Array.isArray(combined.snapshot.events)) throw new Error('추천 저장소 응답을 확인해 주세요.');
      history = combined.snapshot.events;
    } else {
      const [, events] = await Promise.all([
        rateLimit(request, 'login'),
        referralStore().transaction(events => ({ events: [], result: events })),
      ]);
      history = events;
    }
    const journalMs = performance.now() - startedAt;
    const staffState = projectStaff(history);
    const staff = Object.values(staffState.staff).find(item => item.username === username && item.active);
    const result = staff && staffPasswordMatches(body.password, staff.passwordHash)
      ? assignedSchedule(history, staffState, staff) : null;
    if (!result) return NextResponse.json({ error: '아이디 또는 비밀번호를 확인해 주세요.' }, { status: 401, headers });
    const response = NextResponse.json({ authenticated: true, ...result }, { headers: { ...headers, 'Server-Timing': 'journal;dur=' + journalMs.toFixed(0) + ', total;dur=' + (performance.now() - startedAt).toFixed(0) } });
    response.cookies.set(STAFF_SESSION_COOKIE, createStaffSession(settings.sessionSecret, result.staff.id, result.staff.username), {
      httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: STAFF_SESSION_SECONDS,
    });
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : '로그인할 수 없습니다.' }, { status: 503, headers });
  }
}

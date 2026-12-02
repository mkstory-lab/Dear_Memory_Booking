import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Event } from '@/lib/referrals/ledger';
import {
  currentSeoulDay,
  staffPayoutKey,
  staffPayoutStatus,
  type StaffPayout,
  type StaffPayoutStatus,
  type StaffPayoutTargetType,
} from './staffPayout';

export {
  currentSeoulDay,
  staffPayoutKey,
  staffPayoutStatus,
  type StaffPayout,
  type StaffPayoutStatus,
  type StaffPayoutTargetType,
};

export type StaffRecord = {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type StaffAssignment = {
  contractId: string;
  staffIds: string[];
  updatedAt: string;
};

export type ManualStaffSchedule = {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  details: string;
  contact: string;
  staffIds: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type StaffState = {
  staff: Record<string, StaffRecord>;
  assignments: Record<string, StaffAssignment>;
  manualSchedules: Record<string, ManualStaffSchedule>;
  payouts: Record<string, StaffPayout>;
};

function uniqueStringIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map(item => String(item)))];
}

export function normalizeStaffUsername(value: string) {
  return value.trim().toLowerCase();
}

export function validateStaffUsername(value: string) {
  const username = normalizeStaffUsername(value);
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error('작가 아이디는 영문 소문자, 숫자, ., _, - 조합 3~32자로 입력해 주세요.');
  return username;
}

export function hashStaffPassword(password: string, salt = randomBytes(16).toString('hex')) {
  if (password.length < 8 || password.length > 128) throw new Error('작가 비밀번호는 8~128자로 입력해 주세요.');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function staffPasswordMatches(password: unknown, stored: string) {
  if (typeof password !== 'string' || password.length > 128) return false;
  const [salt, hex, extra] = stored.split(':');
  if (extra || !/^[a-f0-9]{32}$/.test(salt || '') || !/^[a-f0-9]{128}$/.test(hex || '')) return false;
  const expected = Buffer.from(hex, 'hex');
  const supplied = scryptSync(password, salt, 64);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export function projectStaff(events: Event[]): StaffState {
  const state: StaffState = { staff: {}, assignments: {}, manualSchedules: {}, payouts: {} };
  for (const event of events) {
    const data = event.data || {};
    if (event.type === 'crm_staff_created') {
      state.staff[data.id] = {
        id: data.id,
        username: data.username,
        displayName: data.displayName,
        passwordHash: data.passwordHash,
        active: data.active !== false,
        createdAt: event.at,
        updatedAt: event.at,
      };
    } else if (event.type === 'crm_staff_password_changed' && state.staff[data.staffId]) {
      state.staff[data.staffId].passwordHash = data.passwordHash;
      state.staff[data.staffId].updatedAt = event.at;
    } else if (event.type === 'crm_staff_status_changed' && state.staff[data.staffId]) {
      state.staff[data.staffId].active = !!data.active;
      state.staff[data.staffId].updatedAt = event.at;
    } else if (event.type === 'crm_staff_name_changed' && state.staff[data.staffId]) {
      state.staff[data.staffId].displayName = data.displayName;
      state.staff[data.staffId].updatedAt = event.at;
    } else if (event.type === 'crm_staff_assignment_set') {
      state.assignments[data.contractId] = {
        contractId: data.contractId,
        staffIds: uniqueStringIds(data.staffIds),
        updatedAt: event.at,
      };
    } else if (event.type === 'crm_staff_manual_schedule_created') {
      state.manualSchedules[data.id] = {
        id: data.id,
        title: data.title,
        date: data.date,
        time: data.time || '',
        venue: data.venue || '',
        details: data.details || '',
        contact: data.contact || '',
        staffIds: uniqueStringIds(data.staffIds),
        active: true,
        createdAt: event.at,
        updatedAt: event.at,
      };
    } else if (event.type === 'crm_staff_manual_schedule_updated' && state.manualSchedules[data.id]) {
      state.manualSchedules[data.id] = {
        ...state.manualSchedules[data.id],
        title: data.title,
        date: data.date,
        time: data.time || '',
        venue: data.venue || '',
        details: data.details || '',
        contact: data.contact || '',
        staffIds: uniqueStringIds(data.staffIds),
        updatedAt: event.at,
      };
    } else if (event.type === 'crm_staff_manual_schedule_status' && state.manualSchedules[data.id]) {
      state.manualSchedules[data.id].active = !!data.active;
      state.manualSchedules[data.id].updatedAt = event.at;
    } else if (event.type === 'crm_staff_payout_set') {
      const targetType: StaffPayoutTargetType | '' =
        data.targetType === 'contract' || data.targetType === 'manual' ? data.targetType : '';
      const targetId = String(data.targetId || '');
      const staffId = String(data.staffId || '');
      if (targetType && targetId && staffId) {
        const key = staffPayoutKey(targetType, targetId, staffId);
        const paid = data.paid === true;
        state.payouts[key] = {
          key,
          targetType,
          targetId,
          staffId,
          paid,
          paidAt: paid ? (typeof data.paidAt === 'string' && data.paidAt ? data.paidAt : currentSeoulDay(event.at)) : null,
          updatedAt: event.at,
        };
      }
    }
  }
  return state;
}

export function publicStaff(state: StaffState) {
  return Object.values(state.staff).map(({ passwordHash: _passwordHash, ...staff }) => staff)
    .sort((a, b) => a.displayName.localeCompare(b.displayName, 'ko'));
}

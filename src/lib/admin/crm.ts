import { readApprovalTokenForAdmin } from '@/lib/token';
import { amounts, project, remainingBalance, type Event, type State } from '@/lib/referrals/ledger';
import { ownerTotals, projectBuddy } from '@/lib/buddy/ledger';
import { projectStaff, publicStaff } from '@/lib/admin/staff';
import type { ContractFormData } from '@/types/contract';
import { DELIVERY_KEYS, seoulDay, type DeliveryDates } from './delivery';
import { legacyBookingDates } from './legacyBookingDates';

export const CUSTOMER_STAGES = [
  '계약', '사전안내', '촬영', '촬영완료', '사진 셀렉', '보정', '수정요청', '앨범제작', '출고완료',
] as const;

export type CustomerStage = (typeof CUSTOMER_STAGES)[number];

export type AdminContract = {
  id: string;
  number: string;
  groom: string;
  bride: string;
  groomPhone: string;
  bridePhone: string;
  email: string;
  weddingDate: string;
  weddingTime: string;
  weddingVenue: string;
  weddingHall: string;
  productId: string;
  optionIds: string[];
  total: number;
  deposit: number;
  paid: number;
  balance: number;
  depositConfirmedAt?: string;
  balanceConfirmedAt?: string;
  deliveryDates: DeliveryDates;
  sentAt?: string;
  bookingDate?: string;
  createdAt: string;
  updatedAt: string;
  status: 'active' | 'completed' | 'cancelled';
  stage: CustomerStage;
  memo: string;
  reviewUrl?: string;
  driveFolderUrl?: string;
  excelFileUrl?: string;
  calendarEventId?: string;
  calendarSaved: boolean;
  referralCode?: string;
  buddyCode?: string;
  benefitGranted: number;
  benefitPaid: number;
  benefitOutstanding: number;
};

export type AdminBuddyUsage = {
  id: string;
  code: string;
  ownerName: string;
  referredBrideName: string;
  referredWeddingDate: string;
  status: string;
  createdAt: string;
};

export type AdminCrmSnapshot = {
  contracts: AdminContract[];
  buddyUsages: AdminBuddyUsage[];
  buddyOwners: Array<{ id: string; brideName: string; weddingDate: string; code: string; memo: string; active: boolean }>;
  staffAssignments: Record<string, string[]>;
  staff: Array<{ id: string; username: string; displayName: string; active: boolean; createdAt: string; updatedAt: string }>;
  manualSchedules: Array<{ id: string; title: string; date: string; time: string; venue: string; details: string; contact: string; staffIds: string[]; active: boolean; createdAt: string; updatedAt: string }>;
  generatedAt: string;
};

type CrmMeta = { stage?: CustomerStage; memo?: string; groomPhone?: string; bridePhone?: string; weddingTime?: string; weddingVenue?: string; weddingHall?: string; updatedAt: string };

function eventDate(event: Event | undefined) {
  return event?.at || new Date(0).toISOString();
}

function latest(events: Event[], type: string, contractId: string) {
  return [...events].reverse().find(event => event.type === type && event.data?.contractId === contractId);
}

function contractData(events: Event[], state: State, contractId: string): Partial<ContractFormData> {
  const revision = latest(events, 'contract_revision_completed', contractId);
  if (revision?.data?.finalData) return revision.data.finalData as ContractFormData;
  const delivery = latest(events, 'contract_delivery_started', contractId);
  if (delivery?.data?.finalData) return delivery.data.finalData as ContractFormData;
  const contract = state.contracts[contractId];
  if (!contract?.reviewUrl) return {};
  try {
    const token = new URL(contract.reviewUrl).searchParams.get('token');
    return token ? readApprovalTokenForAdmin(token).data : {};
  } catch {
    return {};
  }
}

function crmMeta(events: Event[], contractId: string): CrmMeta {
  const meta: CrmMeta = { updatedAt: new Date(0).toISOString() };
  for (const event of events) {
    if (event.data?.contractId !== contractId) continue;
    if (event.type === 'crm_import_metadata_recovered') {
      // Restore a field masked by an earlier empty manual edit, without overriding existing values.
      for (const field of ['groomPhone','bridePhone','weddingTime','weddingVenue','weddingHall'] as const) {
        const value = event.data.patch?.[field];
        if (meta[field] !== undefined && !meta[field]?.trim() && typeof value === 'string' && value.trim()) meta[field] = value;
      }
      meta.updatedAt = event.at;
      continue;
    }
    if (event.type !== 'crm_customer_updated') continue;
    if (CUSTOMER_STAGES.includes(event.data.stage)) meta.stage = event.data.stage;
    if (typeof event.data.memo === 'string') meta.memo = event.data.memo;
    if (typeof event.data.groomPhone === 'string') meta.groomPhone = event.data.groomPhone;
    if (typeof event.data.bridePhone === 'string') meta.bridePhone = event.data.bridePhone;
    if (typeof event.data.weddingTime === 'string') meta.weddingTime = event.data.weddingTime;
    if (typeof event.data.weddingVenue === 'string') meta.weddingVenue = event.data.weddingVenue;
    if (typeof event.data.weddingHall === 'string') meta.weddingHall = event.data.weddingHall;
    meta.updatedAt = event.at;
  }
  return meta;
}

function benefitTotals(state: State, contractId: string) {
  return Object.values(state.benefits)
    .filter(benefit => benefit.contractId === contractId)
    .reduce((total, benefit) => {
      const value = amounts(state, benefit);
      total.granted += value.granted;
      total.paid += value.paid + value.balance;
      total.outstanding += value.available;
      return total;
    }, { granted: 0, paid: 0, outstanding: 0 });
}

function defaultStage(weddingDate: string, status: string): CustomerStage {
  if (status === 'completed') return '촬영완료';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  return weddingDate && weddingDate < today ? '촬영완료' : '계약';
}

export function projectAdminCrm(events: Event[]): AdminCrmSnapshot {
  const state = project(events);
  const buddy = projectBuddy(events);
  const staffState = projectStaff(events);
  const buddyCodeByContract = new Map(
    Object.values(buddy.referrals)
      .filter(referral => referral.sourceContractId)
      .map(referral => [referral.sourceContractId as string, referral.code]),
  );

  const deletedContractIds = new Set(
    events
      .filter(event => event.type === 'crm_contract_deleted' && typeof event.data?.contractId === 'string')
      .map(event => event.data.contractId as string),
  );

  const contracts = Object.values(state.contracts).filter(contract => !deletedContractIds.has(contract.id)).map(contract => {
    const data = contractData(events, state, contract.id);
    const registered = events.find(event => event.type === 'contract_registered' && event.data?.id === contract.id);
    const delivery = latest(events, 'contract_delivery_result', contract.id);
    const lastContractEvent = [...events].reverse().find(event =>
      (event.type === 'contract_updated' && event.data?.id === contract.id)
      || event.data?.contractId === contract.id,
    );
    const meta = crmMeta(events, contract.id);
    const benefits = benefitTotals(state, contract.id);
    const balance = remainingBalance(state, contract.id);
    const balanceEvent = [...events].reverse().find(event =>
      event.type === 'command' && event.data?.type === 'payment' && event.data?.contractId === contract.id && balance === 0,
    );
    const result = delivery?.data?.result || {};
    const deliveryDates: DeliveryDates = {};
    for (const e of events) { if (e.type !== 'crm_delivery_date_set' || e.data?.contractId !== contract.id || !DELIVERY_KEYS.includes(e.data.key)) continue; if (e.data.date) deliveryDates[e.data.key as keyof DeliveryDates] = e.data.date; else delete deliveryDates[e.data.key as keyof DeliveryDates]; }

    return {
      id: contract.id,
      number: contract.number,
      groom: contract.groom,
      bride: contract.bride,
      groomPhone: meta.groomPhone ?? (data.groomPhone || contract.crmData?.groomPhone || ''),
      bridePhone: meta.bridePhone ?? (data.bridePhone || contract.crmData?.bridePhone || ''),
      email: data.email || contract.crmData?.email || '',
      weddingDate: contract.weddingDate,
      weddingTime: meta.weddingTime ?? (data.weddingTime || contract.crmData?.weddingTime || ''),
      weddingVenue: meta.weddingVenue ?? (data.weddingVenue || contract.crmData?.weddingVenue || ''),
      weddingHall: meta.weddingHall ?? (data.weddingHall || contract.crmData?.weddingHall || ''),
      productId: data.productId || contract.crmData?.productId || '',
      optionIds: data.optionIds || contract.crmData?.optionIds || [],
      total: contract.total,
      deposit: contract.deposit,
      paid: contract.paid,
      balance,
      depositConfirmedAt: contract.depositConfirmedAt,
      balanceConfirmedAt: balanceEvent?.at,
      deliveryDates,
      sentAt: contract.sentAt,
      bookingDate: legacyBookingDates[contract.id]?.day || (!contract.id.startsWith('drive_') && contract.sentAt && Number.isFinite(Date.parse(contract.sentAt)) ? seoulDay(contract.sentAt) : undefined),
      createdAt: eventDate(registered),
      updatedAt: meta.updatedAt > eventDate(lastContractEvent) ? meta.updatedAt : eventDate(lastContractEvent),
      status: contract.status,
      stage: meta.stage || defaultStage(contract.weddingDate, contract.status),
      memo: meta.memo || '',
      reviewUrl: contract.reviewUrl,
      driveFolderUrl: result.driveFolderUrl || contract.driveFolderUrl,
      excelFileUrl: result.excelFileUrl || contract.excelFileUrl,
      calendarEventId: result.calendarEventId,
      calendarSaved: result.calendarSaved === true,
      referralCode: Object.values(state.referrals).find(referral => referral.contractId === contract.id && !referral.cancelledAt)?.code,
      buddyCode: buddyCodeByContract.get(contract.id),
      benefitGranted: benefits.granted,
      benefitPaid: benefits.paid,
      benefitOutstanding: benefits.outstanding,
    } satisfies AdminContract;
  }).sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  const buddyUsages = Object.values(buddy.referrals).map(referral => {
    const owner = buddy.customers[referral.ownerCustomerId];
    return {
      id: referral.id,
      code: referral.code,
      ownerName: owner?.brideName || '확인 필요',
      referredBrideName: referral.referredBrideName,
      referredWeddingDate: referral.referredWeddingDate,
      status: referral.status,
      createdAt: referral.createdAt,
    };
  }).sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  const staffAssignments = Object.fromEntries(Object.values(staffState.assignments).map(assignment => [assignment.contractId, assignment.staffIds.map(id => staffState.staff[id]?.displayName).filter((name): name is string => !!name)]));
  const staff = publicStaff(staffState);
  const manualSchedules = Object.values(staffState.manualSchedules).filter(item => item.active).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const buddyOwners = Object.values(buddy.codes).flatMap(code => {
    const owner = buddy.customers[code.customerId];
    return owner ? [{ id: owner.id, brideName: owner.brideName, weddingDate: owner.weddingDate, code: code.value, memo: owner.memo || '', active: code.active }] : [];
  });
  return { contracts, buddyUsages, buddyOwners, staffAssignments, staff, manualSchedules, generatedAt: new Date().toISOString() };
}


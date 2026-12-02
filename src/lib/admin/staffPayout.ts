export type StaffPayoutTargetType = 'contract' | 'manual';

export type StaffPayout = {
  key: string;
  targetType: StaffPayoutTargetType;
  targetId: string;
  staffId: string;
  paid: boolean;
  paidAt: string | null;
  updatedAt: string;
};

export type StaffPayoutStatus = 'paid' | 'unpaid' | 'scheduled';

export function currentSeoulDay(now = new Date().toISOString()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date(now));
}

export function staffPayoutKey(targetType: StaffPayoutTargetType, targetId: string, staffId: string) {
  return `${targetType}:${targetId}:${staffId}`;
}

export function staffPayoutStatus(shootDate: string, todaySeoul: string, paid: boolean): StaffPayoutStatus {
  if (paid) return 'paid';
  if (shootDate && shootDate < todaySeoul) return 'unpaid';
  return 'scheduled';
}

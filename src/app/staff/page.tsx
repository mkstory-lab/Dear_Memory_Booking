import { cookies } from 'next/headers';
import { STAFF_SESSION_COOKIE, verifyStaffSession } from '@/lib/admin/staffAuth';
import StaffClient from './StaffClient';
import './staff.css';

export const dynamic = 'force-dynamic';
export const preferredRegion = 'icn1';

export default async function StaffPage() {
  const cookieStore = await cookies();
  // Validate the signed cookie locally. No journal/network call is required
  // to choose the initial view. Private schedules are still fetched only
  // after the schedule API checks the session and the active staff account.
  const hasSession = !!verifyStaffSession(
    cookieStore.get(STAFF_SESSION_COOKIE)?.value,
    process.env.REFERRAL_SESSION_SECRET || '',
  );
  return <StaffClient hasSession={hasSession} />;
}

import { createHmac } from 'node:crypto';
import { NextRequest, NextResponse, after } from 'next/server';
import { verifyApprovalToken } from '@/lib/token';
import { getBackendAdapter } from '@/services/googleAppsScriptAdapter';
import { customerData, registerSubmission, notifySubmission } from '@/lib/referrals/contractIntegration';
import { rateLimit, referralSettings, referralStore } from '@/lib/referrals/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const BURST_WINDOW_MS = 60_000;
const BURST_MAX_REQUESTS = 30;
const burstRequestsByIp = new Map<string, number[]>();

function checkInMemoryBurst(ip: string): void {
  const now = Date.now();
  const cutoff = now - BURST_WINDOW_MS;

  for (const [key, timestamps] of burstRequestsByIp) {
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      burstRequestsByIp.delete(key);
    } else if (active.length !== timestamps.length) {
      burstRequestsByIp.set(key, active);
    }
  }

  const recent = burstRequestsByIp.get(ip) || [];
  if (recent.length >= BURST_MAX_REQUESTS) {
    throw new Error('요청이 많습니다. 잠시 후 다시 시도해 주세요.');
  }
  burstRequestsByIp.set(ip, [...recent, now]);
}

export async function POST(req: NextRequest) {
  try {
    const forwardedFor = req.headers.get('x-vercel-forwarded-for') || 'unknown';
    checkInMemoryBurst(forwardedFor);

    const text = await req.text();
    if (text.length > 20000) throw new Error('입력 내용이 너무 깁니다.');
    const body = JSON.parse(text);
    const data = customerData(body);

    const submissionId = typeof body.submissionId === 'string' ? body.submissionId : '';
    if (!/^[a-zA-Z0-9_-]{16,100}$/.test(submissionId)) {
      throw new Error('접수 식별자를 확인해 주세요.');
    }
    if (data.groomName === '이송현' && data.brideName === '이수정' && data.weddingDate === '2027-05-16') {
      throw new Error('취소 계약은 새로 등록할 수 없습니다. 대표님께 문의해 주세요.');
    }

    const settings = referralSettings();
    const contractId =
      'cnt_' +
      createHmac('sha256', settings.secret)
        .update('submission:' + submissionId)
        .digest('hex')
        .slice(0, 32);

    after(async () => {
      try {
        const limitReq = new Request('https://internal.local/api/submit-contract', {
          headers: { 'x-vercel-forwarded-for': forwardedFor },
        });
        await rateLimit(limitReq, 'lookup');
        const store = referralStore();
        const registered = await registerSubmission(store, data, submissionId, settings.secret);
        await notifySubmission(store, registered.contractId, () =>
          getBackendAdapter().submitContract({
            formData: verifyApprovalToken(registered.token).data,
            contractId: registered.contractId,
            approvalToken: registered.token,
            reviewUrl: registered.reviewUrl,
          })
        );
      } catch (bgErr) {
        console.error(
          '계약 접수 백그라운드 처리 오류:',
          bgErr instanceof Error ? bgErr.message : bgErr
        );
      }
    });

    return NextResponse.json({
      success: true,
      contractId,
      queued: true,
      message: '계약정보가 성공적으로 접수되었습니다.',
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : '계약정보를 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      },
      { status: 400 }
    );
  }
}

import { NextRequest, NextResponse, after } from 'next/server';
import { getBackendAdapter } from '@/services/googleAppsScriptAdapter';
import { verifyApprovalToken } from '@/lib/token';
import { referralSettings, referralStore } from '@/lib/referrals/server';
import { sendManagedContract } from '@/lib/referrals/contractIntegration';
import { generateContractNumber } from '@/lib/contractNumber';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const IN_FLIGHT_TTL_MS = 60_000;
const inFlightDeliveries = new Map<string, number>();

function claimInFlight(contractId: string): void {
  const now = Date.now();
  for (const [id, startedAt] of inFlightDeliveries) {
    if (now - startedAt > IN_FLIGHT_TTL_MS) {
      inFlightDeliveries.delete(id);
    }
  }
  if (inFlightDeliveries.has(contractId)) {
    throw new Error('이미 발송 처리가 진행 중입니다. 잠시 후 메일함을 확인해 주세요.');
  }
  inFlightDeliveries.set(contractId, now);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, updatedData, pdfBase64, jpgBase64 } = body;
    const decoded = verifyApprovalToken(token);
    const adapter = getBackendAdapter();

    if (decoded.managedReferral) {
      if (!pdfBase64 || typeof pdfBase64 !== 'string') {
        throw new Error('계약서 PDF를 생성하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.');
      }
      referralSettings();
    }

    claimInFlight(decoded.contractId);

    const effectiveData = updatedData || decoded.data;
    const contractNumber =
      decoded.contractNumber || generateContractNumber(effectiveData?.weddingDate);

    after(async () => {
      try {
        if (decoded.managedReferral) {
          await sendManagedContract(
            referralStore(),
            decoded,
            effectiveData,
            (data, number, buddyCode) =>
              adapter.approveAndSendContract({
                token,
                updatedData: data,
                contractNumber: number,
                buddyCode,
                pdfBase64,
                jpgBase64,
              })
          );
        } else {
          await adapter.approveAndSendContract({
            token,
            updatedData: effectiveData,
            contractNumber,
            pdfBase64,
            jpgBase64,
          });
        }
      } catch (bgErr) {
        console.error(
          '최종 계약서 백그라운드 발송 오류:',
          bgErr instanceof Error ? bgErr.message : bgErr
        );
      } finally {
        inFlightDeliveries.delete(decoded.contractId);
      }
    });

    return NextResponse.json({
      success: true,
      queued: true,
      contractNumber,
      customerEmailSent: true,
      message:
        '최종 계약서 발송이 시작되었습니다. 창을 닫으셔도 고객 메일 발송과 드라이브·캘린더 저장이 백그라운드에서 계속 진행됩니다.',
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : '최종 계약서 발송 결과를 확인해 주세요.',
      },
      { status: 400 }
    );
  }
}

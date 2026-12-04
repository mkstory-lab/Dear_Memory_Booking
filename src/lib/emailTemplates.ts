import { ContractFormData, PriceCalculationResult } from '@/types/contract';
import { getProductById } from '@/config/products';
import { getOptionById } from '@/config/options';
import { formatKRW } from './pricing';

function escapeHtml(value: string | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 1. 신규 계약정보 접수 시 대표에게 발송되는 알림 이메일 HTML (V2 에디토리얼 톤)
 */
export function generateRepresentativeNotificationEmail(
  data: ContractFormData,
  pricing: PriceCalculationResult,
  reviewUrl: string
): { subject: string; html: string } {
  const weddingDateFormatted = data.weddingDate.replace(/-/g, '.');
  const subject = `[DEAR MEMORY] 신규 계약정보 | ${data.groomName} · ${data.brideName} | ${weddingDateFormatted}`;

  const product = getProductById(data.productId);
  const selectedOptionObjects = data.optionIds
    .map((id) => getOptionById(id))
    .filter((opt): opt is NonNullable<typeof opt> => Boolean(opt));

  const snsSummary = [
    data.instagramId && `인스타 @${data.instagramId.replace(/^@/, '')}`,
    data.blogUrl && `블로그 ${data.blogUrl}`,
  ]
    .filter(Boolean)
    .join(' / ');

  const familySummary = [
    data.groomFamilyMembers && `신랑(${data.groomFamilyMembers})`,
    data.brideFamilyMembers && `신부(${data.brideFamilyMembers})`,
  ]
    .filter(Boolean)
    .join(' / ');

  const html = `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #FAFAF8; font-family: -apple-system, BlinkMacSystemFont, 'Pretendard', 'Apple SD Gothic Neo', sans-serif; color: #191918; line-height: 1.6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 540px; background-color: #FFFFFF; border: 1px solid #E6E3DC; border-radius: 16px; overflow: hidden; border-collapse: separate; border-spacing: 0;">

          <!-- 상단 브랜드 헤더 -->
          <tr>
            <td style="background-color: #191918; padding: 26px 24px; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 11px; letter-spacing: 3px; color: #8E795E; font-weight: 600; text-transform: uppercase;">WEDDING PHOTOGRAPHY</p>
              <h1 style="margin: 0; font-size: 20px; color: #FFFFFF; font-weight: 600; letter-spacing: 4px;">DEAR MEMORY</h1>
              <p style="margin: 8px 0 0 0; font-size: 13px; color: #CFCBC3;">신규 본식스냅 계약정보가 접수되었습니다.</p>
            </td>
          </tr>

          <!-- 고객 & 예식 요약 밴드 -->
          <tr>
            <td style="background-color: #F6F5F1; border-bottom: 1px solid #E6E3DC; padding: 20px 24px; text-align: center;">
              <span style="display: inline-block; padding: 3px 10px; background-color: #FFFFFF; border: 1px solid #E6E3DC; color: #8E795E; border-radius: 999px; font-size: 11px; font-weight: 600; margin-bottom: 8px;">신규 접수</span>
              <h2 style="margin: 0 0 4px 0; font-size: 19px; color: #191918; font-weight: 600;">
                ${escapeHtml(data.groomName)} &middot; ${escapeHtml(data.brideName)} 고객님
              </h2>
              <p style="margin: 0; font-size: 14px; color: #57534E; font-weight: 500;">
                ${escapeHtml(weddingDateFormatted)}${pricing.isSunday ? ' (일)' : ''} ${escapeHtml(data.weddingTime)}
              </p>
              <p style="margin: 2px 0 0 0; font-size: 13px; color: #78746E;">
                ${escapeHtml(data.weddingVenue)} ${escapeHtml(data.weddingHall)}
              </p>
            </td>
          </tr>

          <!-- 본문 -->
          <tr>
            <td style="padding: 24px;">

              <!-- 고객 연락처 & 기본정보 -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAFAF8; border: 1px solid #ECEAE4; border-radius: 12px; border-collapse: separate; border-spacing: 0; margin-bottom: 20px;">
                <tr>
                  <td style="padding: 14px 16px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size: 13px; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 3px 0; color: #8C8881; width: 92px;">신랑 연락처</td>
                        <td style="padding: 3px 0; color: #191918; font-weight: 500; text-align: right;">${escapeHtml(data.groomPhone)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 3px 0; color: #8C8881;">신부 연락처</td>
                        <td style="padding: 3px 0; color: #191918; font-weight: 500; text-align: right;">${escapeHtml(data.bridePhone)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 3px 0; color: #8C8881;">수신 이메일</td>
                        <td style="padding: 3px 0; color: #191918; font-weight: 600; text-align: right;">${escapeHtml(data.email)}</td>
                      </tr>
                      ${data.makeupLocation ? `
                      <tr>
                        <td style="padding: 3px 0; color: #8C8881;">메이크업 샵</td>
                        <td style="padding: 3px 0; color: #191918; text-align: right;">${escapeHtml(data.makeupLocation)}</td>
                      </tr>` : ''}
                      ${familySummary ? `
                      <tr>
                        <td style="padding: 3px 0; color: #8C8881;">직계 가족</td>
                        <td style="padding: 3px 0; color: #191918; text-align: right;">${escapeHtml(familySummary)}</td>
                      </tr>` : ''}
                      ${data.referralSource ? `
                      <tr>
                        <td style="padding: 3px 0; color: #8C8881;">알게 된 경로</td>
                        <td style="padding: 3px 0; color: #191918; text-align: right;">${escapeHtml(data.referralSource)}</td>
                      </tr>` : ''}
                      ${snsSummary ? `
                      <tr>
                        <td style="padding: 3px 0; color: #8C8881;">SNS 계정</td>
                        <td style="padding: 3px 0; color: #191918; text-align: right;">${escapeHtml(snsSummary)}</td>
                      </tr>` : ''}
                    </table>
                  </td>
                </tr>
              </table>

              <!-- 상품 및 정산 내역 -->
              <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: 600; letter-spacing: 1px; color: #8E795E; text-transform: uppercase;">선택 상품 및 금액 정산</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #E6E3DC; border-radius: 12px; border-collapse: separate; border-spacing: 0; margin-bottom: 20px;">
                <tr>
                  <td style="padding: 16px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size: 13px; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 4px 0; color: #191918; font-weight: 600;">${escapeHtml(product?.name)} (${escapeHtml(product?.subtitle)})</td>
                        <td style="padding: 4px 0; text-align: right; color: #191918; font-weight: 600; font-variant-numeric: tabular-nums;">${formatKRW(pricing.basePrice)}</td>
                      </tr>
                      ${selectedOptionObjects.length > 0 ? selectedOptionObjects.map((opt) => `
                      <tr>
                        <td style="padding: 4px 0; color: #6E6A64;">+ ${escapeHtml(opt.name)}</td>
                        <td style="padding: 4px 0; text-align: right; color: #191918; font-variant-numeric: tabular-nums;">+${formatKRW(opt.price)}</td>
                      </tr>`).join('') : `
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">추가 옵션</td>
                        <td style="padding: 4px 0; text-align: right; color: #8C8881;">없음</td>
                      </tr>`}
                      ${pricing.isSunday ? `
                      <tr>
                        <td style="padding: 4px 0; color: #8E795E;">일요일 예식 프로모션</td>
                        <td style="padding: 4px 0; text-align: right; color: #8E795E; font-weight: 600; font-variant-numeric: tabular-nums;">-100,000원</td>
                      </tr>` : ''}
                      ${data.partnerDiscount ? `
                      <tr>
                        <td style="padding: 4px 0; color: #8E795E;">짝꿍 추천 할인${data.partnerName ? ` (${escapeHtml(data.partnerName)})` : ''}</td>
                        <td style="padding: 4px 0; text-align: right; color: #8E795E; font-weight: 600; font-variant-numeric: tabular-nums;">-50,000원</td>
                      </tr>` : ''}
                      ${data.portfolioConsent ? `
                      <tr>
                        <td style="padding: 4px 0; color: #8E795E;">사진 공개 감사 할인</td>
                        <td style="padding: 4px 0; text-align: right; color: #8E795E; font-weight: 600; font-variant-numeric: tabular-nums;">-100,000원</td>
                      </tr>` : ''}
                      ${pricing.manualAdjustmentAmount !== 0 ? `
                      <tr>
                        <td style="padding: 4px 0; color: #8E795E;">${escapeHtml(data.manualAdjustment?.reason || '대표 수동 조정')}</td>
                        <td style="padding: 4px 0; text-align: right; color: #8E795E; font-weight: 600; font-variant-numeric: tabular-nums;">${pricing.manualAdjustmentAmount > 0 ? '+' : ''}${formatKRW(pricing.manualAdjustmentAmount)}</td>
                      </tr>` : ''}
                      <tr>
                        <td colspan="2" style="padding-top: 10px; border-bottom: 1px solid #191918;"></td>
                      </tr>
                      <tr>
                        <td style="padding: 12px 0 4px 0; font-size: 14px; font-weight: 600; color: #191918;">최종 계약금액</td>
                        <td style="padding: 12px 0 4px 0; text-align: right; font-size: 18px; font-weight: 700; color: #191918; font-variant-numeric: tabular-nums;">${formatKRW(pricing.contractTotal)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 2px 0; font-size: 12px; color: #78746E;">계약금 / 잔금</td>
                        <td style="padding: 2px 0; text-align: right; font-size: 12px; color: #57534E; font-variant-numeric: tabular-nums;">${formatKRW(pricing.depositAmount)} / ${formatKRW(pricing.balanceAmount)}</td>
                      </tr>
                      ${pricing.futureCashbackTotal > 0 ? `
                      <tr>
                        <td style="padding: 6px 0 0 0; font-size: 12px; color: #8E795E;">후기 이벤트 페이백 예정</td>
                        <td style="padding: 6px 0 0 0; text-align: right; font-size: 12px; font-weight: 600; color: #8E795E; font-variant-numeric: tabular-nums;">최대 ${formatKRW(pricing.futureCashbackTotal)}</td>
                      </tr>` : ''}
                    </table>
                  </td>
                </tr>
              </table>

              <!-- 요청사항 -->
              ${(data.shootRequestNotes || data.retouchRequestNotes || data.requestNotes) ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAFAF8; border: 1px solid #ECEAE4; border-radius: 12px; border-collapse: separate; border-spacing: 0; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 14px 16px; font-size: 12px; color: #191918;">
                    <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: 600; letter-spacing: 0.5px; color: #8E795E; text-transform: uppercase;">고객 요청사항</p>
                    ${data.shootRequestNotes ? `<p style="margin: 0 0 8px 0; color: #191918; white-space: pre-wrap;"><strong style="color: #78746E;">촬영:</strong> ${escapeHtml(data.shootRequestNotes)}</p>` : ''}
                    ${data.retouchRequestNotes ? `<p style="margin: 0 0 8px 0; color: #191918; white-space: pre-wrap;"><strong style="color: #78746E;">보정:</strong> ${escapeHtml(data.retouchRequestNotes)}</p>` : ''}
                    ${data.requestNotes ? `<p style="margin: 0; color: #191918; white-space: pre-wrap;"><strong style="color: #78746E;">기타:</strong> ${escapeHtml(data.requestNotes)}</p>` : ''}
                  </td>
                </tr>
              </table>` : ''}

              <!-- CTA 버튼 -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
                <tr>
                  <td align="center">
                    <a href="${escapeHtml(reviewUrl)}" style="display: block; width: 100%; box-sizing: border-box; background-color: #191918; color: #FFFFFF; text-decoration: none; padding: 15px 20px; font-size: 14px; font-weight: 600; border-radius: 12px; text-align: center;">
                      계약서 확인 및 발송하기 &rarr;
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top: 10px; font-size: 11px; color: #8C8881;">
                    보안 승인 링크를 통해 내용을 확인·수정한 뒤 최종 계약서 PDF를 발송할 수 있습니다.
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- 푸터 -->
          <tr>
            <td style="background-color: #FAFAF8; padding: 16px 24px; text-align: center; border-top: 1px solid #ECEAE4; font-size: 11px; color: #8C8881;">
              DEAR MEMORY FOR BOOKING
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  return { subject, html };
}

/**
 * 2. 최종 계약서 발송 시 고객에게 전달되는 이메일 HTML (V2 에디토리얼 톤)
 */
export function generateCustomerContractEmail(
  data: ContractFormData,
  pricing: PriceCalculationResult,
  contractNumber: string,
  buddyCode?: string
): { subject: string; html: string } {
  const weddingDateFormatted = data.weddingDate.replace(/-/g, '.');
  const subject = `[DEAR MEMORY] 본식스냅 촬영 계약서 안내 (${data.groomName} · ${data.brideName} 고객님)`;

  const product = getProductById(data.productId);
  const selectedOptionObjects = data.optionIds
    .map((id) => getOptionById(id))
    .filter((opt): opt is NonNullable<typeof opt> => Boolean(opt));

  const html = `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #FAFAF8; font-family: -apple-system, BlinkMacSystemFont, 'Pretendard', 'Apple SD Gothic Neo', sans-serif; color: #191918; line-height: 1.6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 540px; background-color: #FFFFFF; border: 1px solid #E6E3DC; border-radius: 16px; overflow: hidden; border-collapse: separate; border-spacing: 0;">

          <!-- 상단 브랜드 헤더 -->
          <tr>
            <td style="background-color: #191918; padding: 28px 24px; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 11px; letter-spacing: 3px; color: #8E795E; font-weight: 600; text-transform: uppercase;">WEDDING PHOTOGRAPHY</p>
              <h1 style="margin: 0; font-size: 20px; color: #FFFFFF; font-weight: 600; letter-spacing: 4px;">DEAR MEMORY</h1>
              <p style="margin: 8px 0 0 0; font-size: 13px; color: #CFCBC3;">본식스냅 촬영 계약서 안내</p>
            </td>
          </tr>

          <!-- 본문 -->
          <tr>
            <td style="padding: 26px 24px;">
              <p style="font-size: 15px; margin: 0 0 10px 0; color: #191918; font-weight: 600;">
                안녕하세요, ${escapeHtml(data.groomName)} &middot; ${escapeHtml(data.brideName)} 고객님.
              </p>
              <p style="font-size: 13px; color: #6E6A64; margin: 0 0 22px 0; line-height: 1.7;">
                두 분의 소중하고 가장 아름다운 시작을 디어메모리와 함께해 주셔서 진심으로 감사드립니다.<br>
                신청해 주신 본식스냅 촬영 계약서를 첨부 파일(PDF)로 발행하여 전달드립니다.
              </p>

              <!-- 계약 요약 카드 -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAFAF8; border: 1px solid #ECEAE4; border-radius: 12px; border-collapse: separate; border-spacing: 0; margin-bottom: 18px;">
                <tr>
                  <td style="padding: 16px 18px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size: 13px; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881; width: 92px;">계약 번호</td>
                        <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #191918; font-variant-numeric: tabular-nums;">${escapeHtml(contractNumber)}</td>
                      </tr>
                      ${buddyCode ? `
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">짝꿍 코드</td>
                        <td style="padding: 4px 0; text-align: right; font-weight: 700; color: #8E795E; font-variant-numeric: tabular-nums;">${escapeHtml(buddyCode)}</td>
                      </tr>` : ''}
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">예식 일시</td>
                        <td style="padding: 4px 0; text-align: right; font-weight: 500; color: #191918;">${escapeHtml(weddingDateFormatted)} ${escapeHtml(data.weddingTime)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">웨딩홀</td>
                        <td style="padding: 4px 0; text-align: right; font-weight: 500; color: #191918;">${escapeHtml(data.weddingVenue)} ${escapeHtml(data.weddingHall)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">선택 상품</td>
                        <td style="padding: 4px 0; text-align: right; font-weight: 500; color: #191918;">${escapeHtml(product?.name)}</td>
                      </tr>
                      ${selectedOptionObjects.length > 0 ? `
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">추가 옵션</td>
                        <td style="padding: 4px 0; text-align: right; color: #191918;">${selectedOptionObjects.map((o) => escapeHtml(o.name)).join(', ')}</td>
                      </tr>` : ''}
                      <tr>
                        <td colspan="2" style="padding-top: 8px; border-bottom: 1px solid #191918;"></td>
                      </tr>
                      <tr>
                        <td style="padding: 12px 0 0 0; color: #191918; font-weight: 600;">최종 계약금액</td>
                        <td style="padding: 12px 0 0 0; text-align: right; font-size: 17px; font-weight: 700; color: #191918; font-variant-numeric: tabular-nums;">${formatKRW(pricing.contractTotal)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- 입금 및 확정 안내 -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #E6E3DC; border-radius: 12px; border-collapse: separate; border-spacing: 0; margin-bottom: 18px;">
                <tr>
                  <td style="padding: 16px 18px; font-size: 12px; color: #57534E; line-height: 1.7;">
                    <p style="margin: 0 0 6px 0; font-size: 13px; color: #191918; font-weight: 600;">계약금 입금 및 일정 확정 안내</p>
                    <p style="margin: 0 0 3px 0;">&bull; 첨부된 공식 PDF 계약서의 세부 구성 및 약관을 먼저 확인해 주세요.</p>
                    <p style="margin: 0 0 3px 0;">&bull; <strong style="color: #191918;">계약금 300,000원</strong> 입금 확인 시 예식 스케줄이 최종 확정됩니다. (72시간 내 취소 시 전액 환불)</p>
                    <p style="margin: 0;">&bull; 잔금 <strong style="color: #191918;">${formatKRW(pricing.balanceAmount)}</strong>은 예식 1주일 전까지 입금해 주시면 됩니다.</p>
                  </td>
                </tr>
              </table>

              <div style="padding: 14px 16px; background-color: #F6F5F1; border-radius: 12px; font-size: 12px; color: #6E6A64; line-height: 1.6;">
                첨부된 PDF 계약서에 촬영 구성, 원본·보정본 납품 일정 및 계약 약관이 상세히 기재되어 있습니다. 소중히 보관해 주시기 바랍니다.
              </div>
            </td>
          </tr>

          <!-- 푸터 -->
          <tr>
            <td style="background-color: #FAFAF8; padding: 18px 24px; text-align: center; border-top: 1px solid #ECEAE4; font-size: 12px; color: #8C8881;">
              <p style="margin: 0 0 4px 0; font-weight: 600; color: #191918;">DEAR MEMORY</p>
              <p style="margin: 0 0 10px 0;">웨딩 본식스냅 전문 스튜디오</p>
              <a href="https://pf.kakao.com/_ZsCyT/chat" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 8px 16px; background-color: #191918; color: #FFFFFF; text-decoration: none; border-radius: 999px; font-size: 12px; font-weight: 600;">
                채널톡 문의하기 &rarr;
              </a>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  return { subject, html };
}

/**
 * 3. 최종 계약서 발송 완료 시 대표에게 전달되는 확인 이메일 HTML (V2 에디토리얼 톤)
 */
export function generateRepresentativeSentConfirmationEmail(
  data: ContractFormData,
  pricing: PriceCalculationResult,
  contractNumber: string
): { subject: string; html: string } {
  const weddingDateFormatted = data.weddingDate.replace(/-/g, '.');
  const subject = `[DEAR MEMORY 계약서 발송완료] ${data.groomName} · ${data.brideName} | ${weddingDateFormatted}`;

  const product = getProductById(data.productId);

  const html = `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #FAFAF8; font-family: -apple-system, BlinkMacSystemFont, 'Pretendard', 'Apple SD Gothic Neo', sans-serif; color: #191918; line-height: 1.6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; background-color: #FFFFFF; border: 1px solid #E6E3DC; border-radius: 16px; overflow: hidden; border-collapse: separate; border-spacing: 0;">
          <tr>
            <td style="background-color: #191918; padding: 22px 24px; text-align: center;">
              <p style="margin: 0 0 4px 0; font-size: 11px; letter-spacing: 2.5px; color: #8E795E; font-weight: 600;">CONTRACT SENT</p>
              <h2 style="margin: 0; font-size: 18px; color: #FFFFFF; font-weight: 600;">[발송완료] ${escapeHtml(data.groomName)} &middot; ${escapeHtml(data.brideName)}</h2>
            </td>
          </tr>
          <tr>
            <td style="padding: 22px 24px;">
              <p style="font-size: 13px; color: #6E6A64; margin: 0 0 16px 0;">
                고객(<strong style="color: #191918;">${escapeHtml(data.email)}</strong>)에게 최종 계약서 PDF 발송이 정상 완료되었습니다.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAFAF8; border: 1px solid #ECEAE4; border-radius: 12px; border-collapse: separate; border-spacing: 0;">
                <tr>
                  <td style="padding: 14px 16px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size: 13px; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881; width: 90px;">계약번호</td>
                        <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #191918; font-variant-numeric: tabular-nums;">${escapeHtml(contractNumber)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">예식일시</td>
                        <td style="padding: 4px 0; text-align: right; color: #191918;">${escapeHtml(weddingDateFormatted)} ${escapeHtml(data.weddingTime)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">웨딩홀</td>
                        <td style="padding: 4px 0; text-align: right; color: #191918;">${escapeHtml(data.weddingVenue)} ${escapeHtml(data.weddingHall)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">상품</td>
                        <td style="padding: 4px 0; text-align: right; color: #191918;">${escapeHtml(product?.name)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 0; color: #8C8881;">신랑 / 신부</td>
                        <td style="padding: 4px 0; text-align: right; color: #191918;">${escapeHtml(data.groomName)} (${escapeHtml(data.groomPhone)}) / ${escapeHtml(data.brideName)} (${escapeHtml(data.bridePhone)})</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0 0 0; border-top: 1px solid #E6E3DC; font-weight: 600; color: #191918;">최종 계약금액</td>
                        <td style="padding: 8px 0 0 0; border-top: 1px solid #E6E3DC; text-align: right; font-weight: 700; color: #191918; font-variant-numeric: tabular-nums;">${formatKRW(pricing.contractTotal)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <p style="font-size: 12px; color: #8C8881; margin: 14px 0 0 0;">
                첨부된 동일 PDF 계약서를 보관용으로 확인하실 수 있습니다.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  return { subject, html };
}

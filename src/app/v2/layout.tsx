import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'DEAR MEMORY | 본식스냅 계약정보 작성',
  description: '본식스냅 스튜디오 디어메모리 전용 계약정보 작성 페이지',
};

export default function V2Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

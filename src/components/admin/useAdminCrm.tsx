'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AdminCrmSnapshot } from './types';

type AdminCrmContextValue = {
  data: AdminCrmSnapshot | null;
  error: string;
  isPending: boolean;
  refresh: () => Promise<void>;
  mutate: (command: Record<string, unknown>) => Promise<AdminCrmSnapshot | null>;
};

const AdminCrmContext = createContext<AdminCrmContextValue | null>(null);

export function AdminCrmProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AdminCrmSnapshot | null>(null);
  const [error, setError] = useState('');
  const [isPending, setPending] = useState(false);
  const saving = useRef(false);
  const revision = useRef(0);

  const refresh = useCallback(async () => {
    const read = ++revision.current;
    setError('');
    try {
      const response = await fetch('/api/referrals/admin/crm', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '관리 데이터를 불러오지 못했습니다.');
      if (read === revision.current) setData(result);
    } catch (cause) {
      if (read !== revision.current) return;
      setError(cause instanceof Error ? cause.message : '관리 데이터를 불러오지 못했습니다.');
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const mutate = useCallback(async (command: Record<string, unknown>) => {
    if (saving.current) return null;
    saving.current = true;
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/referrals/admin/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: crypto.randomUUID(), command }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || '저장하지 못했습니다.');
        return null;
      }
      ++revision.current;
      setData(result);
      return result as AdminCrmSnapshot;
    } catch {
      setError('저장 결과를 확인하지 못했습니다. 데이터를 다시 불러와 반영 여부를 확인해 주세요.');
      return null;
    } finally {
      saving.current = false;
      setPending(false);
    }
  }, []);

  const value = useMemo(() => ({ data, error, isPending, refresh, mutate }), [data, error, isPending, refresh, mutate]);
  return <AdminCrmContext.Provider value={value}>{children}</AdminCrmContext.Provider>;
}

export function useAdminCrm() {
  const context = useContext(AdminCrmContext);
  if (!context) throw new Error('관리자 데이터 Provider가 필요합니다.');
  return context;
}


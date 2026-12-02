import type { AdminContract } from '@/components/admin/types';

export function matchesContract(contract: AdminContract, query: string, extraFields: string[] = []) {
  const needle = query.trim().toLowerCase().replace(/\s+/g, '');
  if (!needle) return true;
  const phones = [contract.groomPhone, contract.bridePhone];
  const fields = [contract.groom + ' ' + contract.bride, contract.number, ...phones, ...extraFields];
  if (fields.some(value => value?.toLowerCase().replace(/\s+/g, '').includes(needle))) return true;

  if (!/^[+()\d-]+$/.test(needle)) return false;
  const digits = needle.replace(/\D/g, '');
  return digits.length >= 3 && phones.some(phone => phone?.replace(/\D/g, '').includes(digits));
}

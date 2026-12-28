import { AsyncLocalStorage } from 'node:async_hooks';
import { DEFAULT_ORGANIZATION_ID } from './constants';

const organizationStorage = new AsyncLocalStorage<string>();

export function runWithOrganization<T>(organizationId: string, fn: () => T): T {
  const normalized = String(organizationId || '').trim() || DEFAULT_ORGANIZATION_ID;
  return organizationStorage.run(normalized, fn);
}

export function getActiveOrganizationId(): string | undefined {
  return organizationStorage.getStore();
}

export function resolveOrganizationId(explicitOrganizationId?: string | null): string {
  const explicit = String(explicitOrganizationId || '').trim();
  if (explicit) return explicit;
  return organizationStorage.getStore() || DEFAULT_ORGANIZATION_ID;
}

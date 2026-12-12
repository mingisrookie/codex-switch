import type { DashboardData, ManagedSessionRecord } from './types';

export type SessionScopeFilter = 'all' | 'visible' | 'archived' | 'restorable' | 'current' | 'shared';
export type SessionSort = 'updated-desc' | 'updated-asc' | 'title-asc' | 'title-desc';

export type SessionListEntry = {
  session: ManagedSessionRecord;
  searchText: string;
  title: string;
  updatedAtMs: number | null;
};

const titleCollator = new Intl.Collator('zh-CN');
const maxDateMs = 8_640_000_000_000_000;

export function sessionTimestampMs(session: Pick<ManagedSessionRecord, 'updatedAtMs' | 'updatedAt'>): number | null {
  // The explicit millisecond field must never pass through the legacy unit heuristic.
  const millis = session.updatedAtMs ?? (session.updatedAt === null
    ? null
    : Math.abs(session.updatedAt) > 10_000_000_000 ? session.updatedAt : session.updatedAt * 1000);
  return millis !== null && Number.isFinite(millis) && Math.abs(millis) <= maxDateMs ? millis : null;
}

export function createSessionIndex(sessions: readonly ManagedSessionRecord[]): SessionListEntry[] {
  return sessions.map((session) => ({
    session,
    title: session.title || session.preview || '',
    updatedAtMs: sessionTimestampMs(session),
    searchText: [
      session.id,
      session.title,
      session.preview,
      session.modelProvider,
      session.current?.sessionFile,
      session.current?.rolloutPath,
      session.shared?.sessionFile,
      session.shared?.rolloutPath,
    ].filter(Boolean).join('\n').toLocaleLowerCase('zh-CN'),
  }));
}

export function sortSessionIndex(index: readonly SessionListEntry[], sort: SessionSort): SessionListEntry[] {
  return [...index].sort((left, right) => {
    let order: number;
    if (sort === 'title-asc' || sort === 'title-desc') {
      order = titleCollator.compare(left.title, right.title) * (sort === 'title-desc' ? -1 : 1);
    } else {
      // Unknown dates remain at the end in either direction, rather than masquerading as 1970.
      if (left.updatedAtMs === null && right.updatedAtMs !== null) return 1;
      if (right.updatedAtMs === null && left.updatedAtMs !== null) return -1;
      order = ((left.updatedAtMs ?? 0) - (right.updatedAtMs ?? 0)) * (sort === 'updated-desc' ? -1 : 1);
    }
    return order || (left.session.id < right.session.id ? -1 : left.session.id > right.session.id ? 1 : 0);
  });
}

export function canRestoreVisible(session: ManagedSessionRecord) {
  return Boolean(session.archived && session.current?.archived);
}

// Keep the reason shown on both pages tied to the same merge prerequisites.
// Restoring an archived session does not require the independent storage scan.
export function sessionMergeBlocker(
  { runtimeCompatibility, sessionStorage, sessions, managedSessions }: Pick<DashboardData,
    'runtimeCompatibility' | 'sessionStorage' | 'sessions' | 'managedSessions'>,
  stale: boolean,
): string | null {
  if (runtimeCompatibility.status === 'loading') return '正在检查本机结构，暂时无法合并或恢复。';
  if (runtimeCompatibility.status === 'error') return '兼容性检查失败，请在运行态页刷新后重试。';
  if (runtimeCompatibility.data.advancedStorage !== 'supported') {
    return runtimeCompatibility.data.stateDatabase === 'absent'
      ? '本机尚未生成会话数据库，暂时无法合并或恢复。'
      : '高级存储写入已停用，请查看运行态页的兼容性检查。';
  }
  if (sessionStorage.status === 'error') return '存储报告读取失败，请刷新后重试。';
  if (sessionStorage.status === 'loading') return '正在读取最近的存储报告。';
  if (!sessionStorage.data) return '尚无存储报告，请到“高级存储”重新扫描。';
  if (sessionStorage.data.status === 'reviewRequired') return '合并前请到“高级存储”查看待复核问题。';
  if (sessionStorage.data.migrationRequired !== false) return '合并前请到“高级存储”完成会话迁移。';
  if (stale) return '请打开“会话”页刷新清单后再合并。';
  if (sessions.status === 'error' || managedSessions.status === 'error') return '合并所需的清单读取失败，请在会话页刷新。';
  if (sessions.status !== 'ready' || managedSessions.status !== 'ready') return '请在“会话”页加载清单后再合并。';
  return null;
}

export function filterSessionIndex(
  index: readonly SessionListEntry[],
  filter: SessionScopeFilter,
  query: string,
): ManagedSessionRecord[] {
  const needle = query.trim().toLocaleLowerCase('zh-CN');
  return index.filter(({ session, searchText }) => {
    if (filter === 'visible' && session.archived) return false;
    if (filter === 'archived' && !session.archived) return false;
    if (filter === 'restorable' && !canRestoreVisible(session)) return false;
    if (filter === 'current' && session.scope !== 'current' && session.scope !== 'both') return false;
    if (filter === 'shared' && session.scope !== 'shared' && session.scope !== 'both') return false;
    return !needle || searchText.includes(needle);
  }).map(({ session }) => session);
}

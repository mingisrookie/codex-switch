import { useState } from 'react';
import { ChevronDown, CircleCheck, CircleX, Clock3, History, RotateCcw } from 'lucide-react';
import type { DomainState, OperationRecord } from './types';

const eventTime = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
});

function CompletedAt({ timestamp }: { timestamp: number }) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.valueOf())) return <span className="event-time">未知时间</span>;
  return <time dateTime={date.toISOString()} title={date.toLocaleString('zh-CN')}>{eventTime.format(date)}</time>;
}

export function OperationHistoryPanel({ state }: { state: DomainState<OperationRecord[]> }) {
  const [all, setAll] = useState(false);
  const records = state.status === 'ready' ? state.data : [];
  const limited = records.length > 3;
  return (
    <aside id="workspace-history" tabIndex={-1} className="operation-history-panel" aria-label="操作历史">
      <div className="activity-heading">
        <History aria-hidden="true" /><h2>操作历史</h2>
        {limited && (
          <button aria-expanded={all} aria-controls="recent-operations" onClick={() => setAll(!all)}>
            {all ? '收起记录' : `查看全部 (${records.length})`}<ChevronDown aria-hidden="true" />
          </button>
        )}
      </div>
      {state.status === 'error' ? <p className="empty-state" role="alert">{state.error}</p>
        : state.status === 'loading' ? <p className="empty-state">操作历史加载中...</p>
        : records.length === 0 ? <p className="empty-state"><Clock3 aria-hidden="true" />暂无操作记录。</p>
        : <div id="recent-operations" className="operation-history-list">
          {records.slice(0, all ? records.length : 3).map((record) => (
            <details key={`${record.operationId}-${record.completedAtMs}`} className={`operation-history-row ${record.status}`}>
              <summary>
                {record.status === 'succeeded' ? <CircleCheck className="event-mark" aria-hidden="true" />
                  : record.status === 'rolledBack' ? <RotateCcw className="event-mark" aria-hidden="true" />
                    : <CircleX className="event-mark" aria-hidden="true" />}
                <span>{operationActionLabel(record.action)}</span>
                <CompletedAt timestamp={record.completedAtMs} />
                <span className="event-status">{operationStatusLabel(record.status)}</span>
                <ChevronDown aria-hidden="true" />
              </summary>
              <div className="event-details">
                <p>操作 ID</p>
                <code>{record.operationId}</code>
                {record.backupDirs.length > 0 && <p>备份路径</p>}
                {record.backupDirs.map((path) => <code key={path}>{path}</code>)}
              </div>
            </details>
          ))}
        </div>}
    </aside>
  );
}

function operationActionLabel(action: OperationRecord['action']) {
  const labels: Record<OperationRecord['action'], string> = {
    importAccount: '保存账号态', saveRelay: '保存中转站', verifyRelay: '验证中转站',
    switchRuntime: '切换运行态', incrementalSync: '增量会话同步',
    syncSessions: '会话合并与修复', deleteSessions: '删除会话',
    restoreVisibility: '恢复会话可见', restoreBackup: '恢复备份', createBackup: '创建完整备份',
    deleteBackup: '删除恢复点', cleanupCheckpoints: '清理自动检查点',
    installSkill: '安装技能', configureSkill: '配置技能',
  };
  return labels[action];
}

function operationStatusLabel(status: OperationRecord['status']) {
  const labels: Record<OperationRecord['status'], string> = {
    succeeded: '成功', failed: '失败', rolledBack: '已回滚', rollbackFailed: '回滚失败',
  };
  return labels[status];
}

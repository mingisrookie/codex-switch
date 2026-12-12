import { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight, ArrowUpRight, Blocks, ChevronRight, Database, Download, HardDriveDownload,
  History, LayoutDashboard, LoaderCircle, MessagesSquare, PanelLeft, RefreshCw,
  Search, ShieldCheck, Stethoscope, X,
} from 'lucide-react';
import { AppearancePicker } from './AppearancePicker';

const pages = [
  { id: 'runtime', label: '运行态', icon: LayoutDashboard, keywords: '首页 账号 中转站 API relay chatgpt runtime' },
  { id: 'sessions', label: '会话', icon: MessagesSquare, keywords: '管理 搜索 归档 恢复 session' },
  { id: 'storage', label: '高级存储', icon: Database, keywords: '迁移 冲突 清理 降级 storage' },
  { id: 'skills', label: '技能', icon: Blocks, keywords: '安装 配置 image2 grok skill' },
] as const;

const links = [
  { id: 'compatibility', label: '兼容性检查', icon: ShieldCheck, keywords: '本机 数据库 sqlite 结构 客户端' },
  { id: 'backups', label: '备份与恢复', icon: HardDriveDownload, keywords: '检查点 空间 还原 backup' },
  { id: 'history', label: '操作历史', icon: History, keywords: '最近 记录 日志 history' },
] as const;

const destinations = [...pages, ...links,
  { id: 'account', label: 'ChatGPT 账号配置', icon: ArrowLeftRight, keywords: '官方 登录 保存 切换 account' },
  { id: 'relay', label: 'API 中转站配置', icon: ArrowLeftRight, keywords: '模型 切换 relay' },
  { id: 'maintenance', label: '会话存储与修复', icon: Database, keywords: '合并 扫描 视图' },
] as const;

export type WorkspacePage = typeof pages[number]['id'];
type Destination = typeof destinations[number]['id'];

function QuickJump({ disabled, navigate }: { disabled: boolean; navigate: (id: Destination) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const matches = destinations.filter(({ label, keywords }) =>
    (label + ' ' + keywords).toLowerCase().includes(query.trim().toLowerCase()));

  function close() {
    setOpen(false);
    setQuery('');
    setCursor(0);
  }

  function select(id: Destination) {
    close();
    navigate(id);
  }

  useLayoutEffect(() => {
    if (disabled) {
      close();
      return;
    }
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey
        || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      setOpen(true);
      field.current?.select();
    }
    function outside(event: PointerEvent | FocusEvent) {
      if (!container.current?.contains(event.target as Node)) close();
    }
    window.addEventListener('keydown', shortcut);
    if (open) {
      document.addEventListener('pointerdown', outside);
      document.addEventListener('focusin', outside);
    }
    return () => {
      window.removeEventListener('keydown', shortcut);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [disabled, open]);

  useLayoutEffect(() => {
    if (open) document.getElementById('jump-' + cursor)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, cursor, query]);

  return (
    <div className="quick-jump" ref={container}>
      <button className="jump-trigger" title="快速前往 (Ctrl+K)" aria-label="快速前往" disabled={disabled}
        aria-expanded={open} aria-keyshortcuts="Control+k" ref={trigger} onClick={() => open ? close() : setOpen(true)}>
        <Search aria-hidden="true" /><span>快速前往</span><kbd>Ctrl K</kbd>
      </button>
      {open && !disabled && (
        <div className="jump-popover">
          <div className="jump-input">
            <Search aria-hidden="true" />
            <input autoFocus ref={field} role="combobox" aria-label="搜索页面和功能" aria-expanded="true"
              aria-controls="jump-list" aria-autocomplete="list"
              aria-activedescendant={matches[cursor] ? 'jump-' + cursor : undefined}
              placeholder="搜索页面和功能" autoComplete="off" maxLength={80} value={query}
              onChange={(event) => { setQuery(event.target.value); setCursor(0); }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === 'Escape') { close(); trigger.current?.focus(); }
                if (event.key === 'Enter' && matches[cursor]) select(matches[cursor].id);
                if (matches.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
                  event.preventDefault();
                  setCursor((cursor + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
                }
              }} />
            <button aria-label="关闭快速前往" title="关闭 (Esc)" onClick={() => { close(); trigger.current?.focus(); }}>
              <X aria-hidden="true" />
            </button>
          </div>
          <ul id="jump-list" role="listbox" aria-label="跳转目标">
            {matches.map(({ id, icon: Icon, label }, index) => (
              <li key={id} role="option" id={'jump-' + index} aria-selected={index === cursor}
                onMouseDown={(event) => event.preventDefault()} onClick={() => select(id)}>
                <Icon aria-hidden="true" />{label}<ChevronRight aria-hidden="true" />
              </li>
            ))}
          </ul>
          {!matches.length && <p role="status">没有匹配的页面或功能</p>}
        </div>
      )}
    </div>
  );
}

type HeaderProps = {
  page: WorkspacePage;
  onChange: (page: WorkspacePage) => void;
  busy: boolean;
  jumpBlocked: boolean;
  version: string;
  checking: boolean;
  installing: boolean;
  onCheck: () => void;
  diagnosticOpen: boolean;
  diagnosticBusy: boolean;
  onDiagnostic: () => void;
  onRefresh: () => void;
};

export function WorkspaceHeader({
  page, onChange, busy, jumpBlocked, version, checking, installing, onCheck,
  diagnosticOpen, diagnosticBusy, onDiagnostic, onRefresh,
}: HeaderProps) {
  const [compact, setCompact] = useState(false);
  const [target, setTarget] = useState<Destination | null>(null);
  const activeNav = useRef<HTMLButtonElement>(null);
  const caption = pages.find((item) => item.id === page)?.label;
  const updateLabel = checking ? '检查中' : installing ? '更新中' : '检查更新';
  const navigationDisabled = busy || jumpBlocked;

  function navigate(id: Destination) {
    if (navigationDisabled) return;
    onChange(pages.find((item) => item.id === id)?.id ?? 'runtime');
    setTarget(id);
  }

  useLayoutEffect(() => {
    if (!target) return;
    const section = document.getElementById('workspace-' + target);
    if (section) section.scrollIntoView?.({ block: 'start' });
    else document.documentElement.scrollTop = 0;
    (section ?? activeNav.current)?.focus({ preventScroll: true });
    setTarget(null);
  }, [target]);

  return (
    <header className={'workspace-header' + (compact ? ' is-compact' : '')}>
      <div className="workspace-rail">
        <div className="brand-lockup"><span><ArrowLeftRight aria-hidden="true" /></span><strong>ChatGPT Switch</strong></div>
        <nav aria-label="主导航">
          <p>工作区</p>
          {pages.map(({ id, label, icon: Icon }) => (
            <button key={id} title={label} aria-label={label} disabled={navigationDisabled} ref={id === page ? activeNav : null}
              aria-current={id === page ? 'page' : undefined} onClick={() => navigate(id)}>
              <Icon aria-hidden="true" /><span>{label}</span>
            </button>
          ))}
        </nav>
        <nav aria-label="快捷访问" className="rail-links">
          <p>快捷访问</p>
          {links.map(({ id, label, icon: Icon }) => (
            <button key={id} title={label} aria-label={label} disabled={navigationDisabled} onClick={() => navigate(id)}>
              <Icon aria-hidden="true" /><span>{label}</span><ArrowUpRight aria-hidden="true" />
            </button>
          ))}
        </nav>
        <div className="rail-footer">
          <AppearancePicker />
          <button className="update-check" onClick={onCheck} disabled={checking || busy}
            aria-label={updateLabel} title={updateLabel + ' · ' + version}>
            {checking ? <LoaderCircle className="spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
            <span>{updateLabel}</span>
          </button>
          <span className="topbar-version" aria-live="polite">{version}</span>
        </div>
      </div>
      <div className="workspace-bar">
        <button className="rail-toggle" aria-label={compact ? '展开侧栏' : '收起侧栏'}
          title={compact ? '展开侧栏' : '收起侧栏'} onClick={() => setCompact(!compact)}>
          <PanelLeft aria-hidden="true" />
        </button>
        <strong id="workspace-title">{caption}</strong>
        <div className="topbar-actions">
          <QuickJump disabled={navigationDisabled} navigate={navigate} />
          <button title="诊断" aria-label="诊断" aria-expanded={diagnosticOpen} aria-controls="diagnostic-panel"
            onClick={onDiagnostic} disabled={diagnosticBusy}>
            <Stethoscope aria-hidden="true" /><span>诊断</span>
          </button>
          {page !== 'skills' && <button title="刷新" aria-label="刷新" onClick={onRefresh} disabled={busy}>
            <RefreshCw aria-hidden="true" /><span>刷新</span>
          </button>}
        </div>
      </div>
    </header>
  );
}

import { ArrowRight, Check, Clock3, Cpu, Globe, Info, Monitor, Power, Save, Server, Settings2, UserRound } from 'lucide-react';
import type { DomainState, RuntimeKind, RuntimeMetadata, RuntimeStatus } from './types';

function domainStatusText(status: 'loading' | 'error') {
  return status === 'loading' ? '扫描中' : '不可用';
}

function transportLabel(transport: RuntimeMetadata['relayTransport']) {
  return transport === 'websocket' ? 'Responses WebSocket' : 'HTTP Responses';
}

function RouteMap({ current, disabled }: { current: RuntimeKind | null; disabled: boolean }) {
  function locate(id: 'account' | 'relay') {
    const card = document.getElementById('workspace-' + id);
    card?.scrollIntoView?.({ block: 'nearest' });
    card?.focus({ preventScroll: true });
  }

  return (
    <div className="route-map" role="group" aria-label="定位请求配置">
      <div className="map-source"><Monitor aria-hidden="true" />本机</div>
      <div className="map-lines" aria-hidden="true" />
      <button className="map-endpoint" disabled={disabled} aria-current={current === 'plus' || undefined}
        aria-label="定位 ChatGPT 账号配置" title="定位 ChatGPT 账号配置" onClick={() => locate('account')}>
        <UserRound aria-hidden="true" />官方账号
      </button>
      <button className="map-endpoint" disabled={disabled} aria-current={current === 'relay' || undefined}
        aria-label="定位 API 中转站配置" title="定位 API 中转站配置" onClick={() => locate('relay')}>
        <Server aria-hidden="true" />中转站
      </button>
    </div>
  );
}

export function RuntimeOverview({ state, runtimes, refreshing, navigationDisabled }: {
  state: DomainState<RuntimeStatus>;
  runtimes: DomainState<RuntimeMetadata[]>;
  refreshing: boolean;
  navigationDisabled: boolean;
}) {
  const status = state.status === 'ready' ? state.data : null;
  const id = status?.activeRuntimeId === 'relay' || status?.activeRuntimeId === 'plus' ? status.activeRuntimeId : null;
  const name = id === 'relay' ? 'API 中转站' : id === 'plus' ? 'ChatGPT 账号' : null;
  const exact = !refreshing && !!name && status?.confidence === 'exact';
  const mode = !refreshing && !!name && status?.confidence === 'mode';
  const missingSlot = mode && runtimes.status === 'ready' && !runtimes.data.some((item) => item.kind === id);
  const saved = exact && runtimes.status === 'ready' ? runtimes.data.find((item) => item.kind === id) : null;
  const time = status && status.detectedAtMs > 0 && Number.isFinite(new Date(status.detectedAtMs).valueOf())
    ? new Date(status.detectedAtMs).toLocaleTimeString('zh-CN', { hour12: false }) : null;
  const pending = refreshing || state.status === 'loading';
  const title = pending ? '正在读取运行态' : state.status === 'error' ? '运行态不可用'
    : exact || mode ? name : '尚未识别运行态';

  return (
    <section className="route-overview" aria-label="当前请求路由" data-route={exact ? id : undefined}>
      <svg className="route-ribbon" viewBox="0 0 340 140" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: 15 }, (_, i) => (
          <path key={i} d={`M-15 ${110 - i * 3} C94 ${-70 + i * 6} 148 ${229 - i * 7} 355 ${20 + i * 5}`} />
        ))}
      </svg>
      <div className="route-content" aria-live="polite">
        <div className={'route-status' + (exact ? ' is-exact' : '')}>
          <i />{exact ? '当前运行态' : mode ? '仅匹配模式' : '本机请求路由'}
        </div>
        <h1>{title}</h1>
        <div className="route-facts">
          {pending ? '正在核对本机配置…' : state.status === 'error' ? '请检查上方错误信息，处理后刷新。'
            : exact ? <>
              {saved?.model && <span title={saved.model}><Cpu aria-hidden="true" /><b>{saved.model}</b></span>}
              <span><Globe aria-hidden="true" />{id === 'plus' ? '官方服务' : saved ? transportLabel(saved.relayTransport) : '中转服务'}</span>
            </> : missingSlot ? '已识别请求模式，尚未保存对应配置。'
              : mode ? '尚未确认完整匹配，请核对配置后重新应用。'
              : '请核对账号或填写中转站配置。'}
        </div>
      </div>
      <RouteMap current={exact && id ? id : null} disabled={navigationDisabled} />
      <div className="route-timestamp">
        <Clock3 aria-hidden="true" />{pending ? '正在检测' : time ? `本机检测于 ${time}` : '暂无检测时间'}
      </div>
    </section>
  );
}

type RuntimeCardProps = {
  title: string;
  kind: RuntimeKind;
  runtime: RuntimeMetadata | null;
  runtimeStatus: RuntimeStatus | null;
  runtimeDomainStatus: DomainState<RuntimeMetadata[]>['status'];
  runtimeStatusDomainStatus: DomainState<RuntimeStatus>['status'];
  onPrimary: () => void;
  onSwitch: (trigger?: HTMLElement) => void;
  primaryAction: string;
  switchAction: string;
  primaryDisabled: boolean;
  switchDisabled: boolean;
  primaryHelp?: string | null;
  switchHelp?: string | null;
};

export function RuntimeCard({
  title, kind, runtime, runtimeStatus, primaryAction, switchAction,
  runtimeDomainStatus, runtimeStatusDomainStatus, onPrimary, onSwitch,
  primaryDisabled, switchDisabled, primaryHelp, switchHelp,
}: RuntimeCardProps) {
  const account = kind === 'plus';
  const savedState = runtimeDomainStatus === 'ready' ? runtime ? '已保存' : '未保存' : domainStatusText(runtimeDomainStatus);
  const match = runtimeStatusDomainStatus === 'ready' && runtimeStatus?.activeRuntimeId === kind;
  const current = match && runtimeStatus?.confidence === 'exact';
  const mode = match && runtimeStatus?.confidence === 'mode';
  const activeState = runtimeStatusDomainStatus !== 'ready' ? domainStatusText(runtimeStatusDomainStatus)
    : current ? '当前运行' : mode ? '模式匹配'
      : !runtimeStatus || runtimeStatus.confidence === 'unknown' ? '未检测到' : '非当前';
  const RuntimeIcon = account ? UserRound : Server;
  const PrimaryIcon = account ? Save : Settings2;
  const unavailable = runtimeDomainStatus !== 'ready' ? domainStatusText(runtimeDomainStatus) : null;
  const rows = [
    ['请求地址', unavailable ?? runtime?.baseUrl ?? (account ? 'OpenAI 官方服务' : '尚未配置')],
    ['模型', unavailable ?? runtime?.model ?? (account ? '跟随 ChatGPT 配置' : runtime ? '跟随客户端' : '尚未配置')],
    account ? ['认证方式', 'ChatGPT 官方登录']
      : ['传输协议', unavailable ?? (runtime ? transportLabel(runtime.relayTransport) : 'HTTP Responses（默认）')],
  ];
  const help = [...new Set([primaryDisabled && primaryHelp, switchDisabled && switchHelp].filter(Boolean))];
  return (
    <article className={'runtime-card ' + kind + (current ? ' is-current' : '')}
      id={account ? 'workspace-account' : 'workspace-relay'} aria-label={title} tabIndex={-1}>
      <div className="runtime-card-head">
        <span className="route-icon"><RuntimeIcon aria-hidden="true" /></span>
        <div className="runtime-identity">
          <h2>{account ? 'ChatGPT 账号' : 'API 中转站'}</h2>
          <span className="saved-state">{runtime && <Check aria-hidden="true" />}{savedState}</span>
        </div>
        <button className={!runtime && !primaryDisabled ? 'primary-button' : 'ghost-button'} onClick={onPrimary} disabled={primaryDisabled}>
          <PrimaryIcon className="button-icon" aria-hidden="true" />{primaryAction}
        </button>
      </div>
      <dl className="route-meta">
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd title={value}>{value}</dd></div>)}
      </dl>
      {help.map((text) => <p className="runtime-action-help" key={String(text)}>{text}</p>)}
      <div className="runtime-actions">
        <p className="runtime-switch-note">
          {account ? <Power aria-hidden="true" /> : <Info aria-hidden="true" />}
          {account ? '切换时会安全关闭并重新打开 ChatGPT' : '切换会重启 ChatGPT，连通性以下次请求为准'}
        </p>
        {!current && <span className={'route-badge' + (mode ? ' mode' : '')}>{activeState}</span>}
        <button className="switch-button" onClick={(event) => onSwitch(event?.currentTarget)}
          aria-label={switchAction} disabled={switchDisabled}>
          {current ? <><span className="active-dot" />{activeState}</> : <>{switchAction}<ArrowRight className="button-icon" aria-hidden="true" /></>}
        </button>
      </div>
    </article>
  );
}

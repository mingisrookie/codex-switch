import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  RuntimeSwitchProgressPanel,
  type RuntimeSwitchFlow,
} from './RuntimeSwitchProgressPanel';
import type {
  ChatGptLaunchFailureReason,
  ChatGptLaunchStatus,
  RuntimeSwitchFailureReason,
  RuntimeSwitchProgress,
  RuntimeSwitchResult,
} from './types';

function event(
  phase: RuntimeSwitchProgress['phase'],
  timestampMs: number,
  outcome?: RuntimeSwitchProgress['outcome'],
  reason?: RuntimeSwitchFailureReason,
): RuntimeSwitchProgress {
  return { phase, timestampMs, outcome, reason };
}

function result(
  status: ChatGptLaunchStatus,
  message: string | null = null,
  reason?: ChatGptLaunchFailureReason,
): RuntimeSwitchResult {
  return {
    operationId: 'switch-1',
    changed: true,
    runtime: {
      id: 'relay',
      name: 'API 中转站',
      kind: 'relay',
      baseUrl: 'https://relay.example.com/v1',
      model: 'gpt-5.5',
      relayTransport: 'http',
      createdAtMs: 1,
      lastUsedAtMs: 2,
      lastVerifiedAtMs: 3,
    },
    incrementalSessionSync: {
      status: 'unchanged',
      detectedThreads: 0,
      syncedThreads: 0,
      projectedBytes: 0,
      durationMs: 20,
      requiresFullSync: false,
    },
    routeProvenance: { status: 'recorded' },
    relayValidation: 'verified',
    chatProcessStateRepaired: false,
    chatgptLaunch: { status, message, reason },
  };
}

function renderPanel(
  flow: RuntimeSwitchFlow,
  onClose = vi.fn(),
  onRetryLaunch = vi.fn(),
  closePending = false,
) {
  return {
    ...render(
      <RuntimeSwitchProgressPanel
        flow={flow}
        now={1_100}
        closePending={closePending}
        onClose={onClose}
        onRetryLaunch={onRetryLaunch}
      />,
    ),
    onClose,
    onRetryLaunch,
  };
}

describe('RuntimeSwitchProgressPanel', () => {
  it('brings the terminal guidance into view without scrolling again on every clock tick', () => {
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
    const scroll = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scroll });
    try {
      const flow: RuntimeSwitchFlow = {
        status: 'running', target: 'plus', startedAtMs: 100, events: [event('validatingOfficialAuth', 110)],
      };
      const panel = renderPanel(flow);
      expect(scroll.mock.contexts[0]).toBe(document.querySelector('[aria-current="step"]'));
      panel.rerender(<RuntimeSwitchProgressPanel flow={flow} now={1500} onClose={vi.fn()} onRetryLaunch={vi.fn()} />);
      expect(scroll).toHaveBeenCalledTimes(1);
      panel.rerender(<RuntimeSwitchProgressPanel flow={{ ...flow, status: 'failed', completedAtMs: 1510 }}
        now={1510} onClose={vi.fn()} onRetryLaunch={vi.fn()} />);
      expect(scroll).toHaveBeenCalledTimes(2);
      expect(scroll.mock.contexts[1]).toBe(screen.getByRole('alert'));
      expect(document.activeElement).toBe(screen.getByRole('heading'));
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', original);
      else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    }
  });

  it('renders one modal task overlay with a real current phase and elapsed time', () => {
    const flow: RuntimeSwitchFlow = {
      status: 'running',
      target: 'relay',
      startedAtMs: 100,
      events: [event('validatingOfficialAuth', 110)],
    };

    renderPanel(flow);

    const dialog = screen.getByRole('dialog', { name: '正在切换到 API 中转站态' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-busy')).toBe('true');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('region', { name: '切换步骤与回执' }).getAttribute('tabindex')).toBe('0');
    expect(screen.getByRole('status').textContent).toBe('准备目标与登录态');
    expect(dialog.querySelector('.switch-task-clock')?.textContent).toContain('1.0s');
    expect(dialog.querySelector('.switch-timeline li.active')?.textContent).toContain('准备目标与登录态');
    expect(dialog.querySelectorAll('.switch-timeline > li')).toHaveLength(6);
    expect(document.activeElement).toBe(within(dialog).getByRole('heading'));
  });

  it('cannot be dismissed with Escape while the backend command is unsettled', () => {
    const onClose = vi.fn();
    renderPanel({
      status: 'running',
      target: 'plus',
      startedAtMs: 100,
      events: [event('detectingApp', 110)],
    }, onClose);

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: '关闭任务' })).toBeNull();
  });

  it('shows the immutable official-auth check as a real backend phase', () => {
    renderPanel({
      status: 'running',
      target: 'plus',
      startedAtMs: 100,
      events: [event('validatingOfficialAuth', 150)],
    });

    const dialog = screen.getByRole('dialog');
    expect(screen.getByRole('status').textContent).toBe('准备目标与登录态');
    expect(dialog.querySelector('.switch-timeline li.active')?.textContent)
      .toContain('准备目标与登录态');
  });

  it('shows fine-grained phase timing, grouped steps, and a queued close receipt', () => {
    renderPanel({
      status: 'running',
      target: 'plus',
      startedAtMs: 100,
      events: [
        event('loadingRuntime', 100),
        event('validatingOfficialAuth', 200),
        event('detectingApp', 500),
        event('preparingRuntime', 700),
      ],
    }, vi.fn(), vi.fn(), true);

    expect(screen.getByText('本步骤已用 0.4s')).toBeTruthy();
    expect(screen.getByText('已收到关闭请求')).toBeTruthy();
    expect(screen.getByText(/到达可靠终态后会自动退出/)).toBeTruthy();
    expect(screen.getByText('准备')).toBeTruthy();
    expect(screen.getByText('保护')).toBeTruthy();
    expect(screen.getByText('切换')).toBeTruthy();
    expect(screen.getByText('收尾')).toBeTruthy();
    const authStep = screen.getByText('准备目标与登录态', { selector: 'strong' }).closest('li');
    expect(authStep?.textContent).toContain('0.4s');
  });

  it('identifies the slowest completed step in the terminal receipt', () => {
    renderPanel({
      status: 'succeeded',
      target: 'plus',
      startedAtMs: 100,
      completedAtMs: 1_100,
      events: [
        event('loadingRuntime', 100),
        event('validatingOfficialAuth', 100),
        event('detectingApp', 800),
        event('complete', 1_100),
      ],
      result: result('launched'),
    });

    expect(screen.getByText('耗时最长：准备目标与登录态 · 0.7s')).toBeTruthy();
  });

  it('does not present a complete progress event as terminal before the command result settles', () => {
    renderPanel({
      status: 'running',
      target: 'plus',
      startedAtMs: 100,
      events: [
        event('recordingResult', 150),
        event('launchingApp', 170),
        event('complete', 190),
      ],
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('正在确认任务终态');
    expect(screen.queryByText('ChatGPT 已打开')).toBeNull();
    expect(screen.queryByRole('button', { name: '完成' })).toBeNull();
  });

  it.each([
    ['launched' as const, '本地 Relay 路由已应用，ChatGPT 已打开'],
    ['alreadyRunning' as const, 'ChatGPT 已在运行'],
  ])('renders the %s launch receipt without a duplicate result surface', (status, label) => {
    renderPanel({
      status: 'succeeded',
      target: 'relay',
      startedAtMs: 100,
      completedAtMs: 220,
      events: [
        event('launchingApp', 180),
        event('complete', 210),
      ],
      result: result(status),
    });

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getAllByText(label).length).toBeGreaterThan(0);
    expect(within(dialog).getByText('switch-1')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: '完成' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '重试打开 ChatGPT' })).toBeNull();
  });

  it('keeps switch success when launch fails and offers typed inline recovery actions', () => {
    const onClose = vi.fn();
    const onRetryLaunch = vi.fn();
    renderPanel({
      status: 'succeeded',
      target: 'relay',
      startedAtMs: 100,
      completedAtMs: 220,
      events: [
        event('recordingResult', 160),
        event('launchingApp', 180),
        event('complete', 210),
      ],
      result: result('failed', 'Windows activation was rejected', 'activationFailed'),
    }, onClose, onRetryLaunch);

    expect(screen.getAllByText('切换成功，ChatGPT 未能打开').length).toBeGreaterThan(0);
    expect(screen.getByRole('alert').textContent).toContain('Windows activation was rejected');
    const launchStep = screen.getByText('打开 ChatGPT', { selector: 'strong' }).closest('li');
    expect(launchStep?.className).toBe('failed');
    expect(launchStep?.textContent).toContain('中断');
    fireEvent.click(screen.getByRole('button', { name: '重试打开 ChatGPT' }));
    fireEvent.click(screen.getByRole('button', { name: '稍后手动打开' }));
    expect(onRetryLaunch).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not retry an ambiguous launch target and explains how to establish one', () => {
    renderPanel({
      status: 'succeeded',
      target: 'relay',
      startedAtMs: 100,
      completedAtMs: 220,
      events: [event('launchingApp', 180), event('complete', 210)],
      result: result('failed', 'multiple trusted app identities', 'launchTargetAmbiguous'),
    });

    expect(screen.getByRole('alert').textContent).toContain('多个可信 Windows 应用身份');
    expect(screen.queryByRole('button', { name: '重试打开 ChatGPT' })).toBeNull();
    expect(screen.getByRole('button', { name: '稍后手动打开' })).toBeTruthy();
  });

  it('keeps ChatGPT closed without a retry action after incremental rollback failure', () => {
    const receipt = result(
      'blocked',
      'ChatGPT was kept closed because incremental session rollback failed.',
    );
    receipt.incrementalSessionSync = {
      status: 'failed',
      detectedThreads: 1,
      syncedThreads: 0,
      projectedBytes: 1024,
      durationMs: 450,
      requiresFullSync: true,
    };

    renderPanel({
      status: 'succeeded',
      target: 'plus',
      startedAtMs: 100,
      completedAtMs: 220,
      events: [
        event('syncingIncrementalSessions', 170),
        event('complete', 210),
      ],
      result: receipt,
    });

    expect(screen.getAllByText('切换成功，ChatGPT 已保持关闭').length).toBeGreaterThan(0);
    expect(screen.getByRole('alert').textContent).toContain('切换后安全记录未到达可验证终态');
    expect(screen.queryByRole('button', { name: '重试打开 ChatGPT' })).toBeNull();
    expect(screen.queryByRole('button', { name: '稍后手动打开' })).toBeNull();
    expect(screen.getByRole('button', { name: '完成' })).toBeTruthy();
  });

  it('shows a failed route provenance receipt and keeps ChatGPT closed', () => {
    const receipt = result(
      'blocked',
      '会话来源账本未写入；为避免产生无来源回合，ChatGPT 已保持关闭',
    );
    receipt.routeProvenance = {
      status: 'failed',
      message: '会话来源账本未写入；为避免产生无来源回合，ChatGPT 已保持关闭',
    };

    renderPanel({
      status: 'succeeded',
      target: 'relay',
      startedAtMs: 100,
      completedAtMs: 220,
      events: [event('recordingResult', 180), event('complete', 210)],
      result: receipt,
    });

    expect(screen.getByText('回合来源').nextSibling?.textContent)
      .toBe('未就绪，已阻止启动');
    expect(screen.getByRole('alert').textContent).toContain('会话来源账本未写入');
    expect(screen.queryByRole('button', { name: '重试打开 ChatGPT' })).toBeNull();
  });

  it('reports the auth-preserving request-route contract instead of session mutations', () => {
    const receipt = result('launched');
    receipt.chatProcessStateRepaired = true;
    receipt.incrementalSessionSync = {
      status: 'applied',
      detectedThreads: 2,
      syncedThreads: 2,
      projectedBytes: 2048,
      durationMs: 480,
      requiresFullSync: false,
    };
    renderPanel({
      status: 'succeeded',
      target: 'plus',
      startedAtMs: 100,
      completedAtMs: 200,
      events: [event('launchingApp', 180), event('complete', 190)],
      result: receipt,
    });

    expect(screen.getByText('目标请求端').nextSibling?.textContent).toBe('API Relay');
    expect(screen.getByText('登录文件').nextSibling?.textContent).toBe('未改写（允许不存在）');
    expect(screen.getByText('本地请求路由').nextSibling?.textContent).toBe('已原子应用');
    expect(screen.getByText('服务连通性').nextSibling?.textContent).toContain('未验证');
    expect(screen.getByText('进程状态').nextSibling?.textContent).toBe('已安全修复');
    expect(screen.getByText('会话视图').nextSibling?.textContent)
      .toContain('已准备 2 条会话索引 · 0.5s');
    expect(screen.getByText('回合来源').nextSibling?.textContent)
      .toBe('已记录当前 provider、模型与账号槽位');
  });

  it('shows typed compatibility guidance and does not suggest forcing an unsupported client', () => {
    renderPanel({
      status: 'failed',
      target: 'relay',
      startedAtMs: 100,
      completedAtMs: 180,
      events: [
        event('loadingRuntime', 100),
        { ...event('failed', 170), reason: 'compatibilityBlocked', message: 'schema unsupported' },
      ],
      error: 'schema unsupported',
    });

    expect(screen.getByText(/数据库结构未经支持验证/)).toBeTruthy();
    expect(screen.getByText(/不要强行迁移/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /强制|强行/ })).toBeNull();
  });

  it('does not claim process state was checked for an exact no-op', () => {
    const receipt = result('alreadyRunning');
    receipt.changed = false;
    renderPanel({
      status: 'succeeded',
      target: 'plus',
      startedAtMs: 100,
      completedAtMs: 200,
      events: [event('launchingApp', 180), event('complete', 190)],
      result: receipt,
    });

    expect(screen.getByText('进程状态').nextSibling?.textContent).toBe('未检查');
  });

  it('renders rollback as the switch terminal and never offers app launch', () => {
    renderPanel({
      status: 'failed',
      target: 'relay',
      startedAtMs: 100,
      completedAtMs: 150,
      operationId: 'switch-failed-1',
      failedPhase: 'applyingRuntime',
      error: 'runtime apply failed',
      events: [
        event('applyingRuntime', 120),
        event('rollingBack', 130),
        event('failed', 150, 'rolledBack'),
      ],
    });

    expect(screen.getByText('已恢复原始请求配置')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('切换失败，已恢复原始请求配置');
    expect(screen.getByRole('button', { name: '导出本次诊断' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /打开 ChatGPT/ })).toBeNull();
    const interrupted = screen.getByText('应用请求端配置', { selector: 'strong' }).closest('li');
    expect(interrupted?.className).toBe('failed');
  });

  it.each([
    ['officialAuthRequired' as const, '切换到官方账号前，请先在桌面应用中登录 ChatGPT'],
    ['standaloneWriterActive' as const, '检测到独立 Codex 任务仍在运行'],
    ['sessionViewUnavailable' as const, '会话数据库视图缺失、冲突或无法证明所有权'],
    ['mutationBusy' as const, '另一个任务正在写入数据'],
  ])('renders actionable typed switch guidance for %s', (reason, guidance) => {
    renderPanel({
      status: 'failed',
      target: 'relay',
      startedAtMs: 100,
      completedAtMs: 150,
      failedPhase: 'applyingRuntime',
      error: 'raw backend detail',
      events: [event('failed', 150, 'failedBeforeWrite', reason)],
    });

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain(guidance);
    expect(alert.textContent).toContain('raw backend detail');
  });

  it.each(['rollbackFailed' as const, undefined])('never offers retry after an unsafe or missing terminal %s', (outcome) => {
    render(<RuntimeSwitchProgressPanel
      flow={{ status: 'failed', target: 'relay', events: [{ phase: 'failed', timestampMs: 12, outcome }], startedAtMs: 10 }}
      onClose={vi.fn()} onContinue={vi.fn()} onRetryLaunch={vi.fn()}
    />);
    expect(screen.queryByRole('button', { name: '重新检测并重试' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('请先不要重新打开 ChatGPT');
  });

  it('allows terminal Escape dismissal and traps reverse Tab inside the dialog', () => {
    const onClose = vi.fn();
    renderPanel({
      status: 'succeeded',
      target: 'plus',
      startedAtMs: 100,
      completedAtMs: 200,
      events: [event('complete', 190)],
      result: result('launched'),
    }, onClose);
    const dialog = screen.getByRole('dialog');
    const heading = screen.getByRole('heading', { name: '切换到 ChatGPT 账号态' });
    const body = screen.getByRole('region', { name: '切换步骤与回执' });
    const complete = screen.getByRole('button', { name: '完成' });
    expect(document.activeElement).toBe(heading);

    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(complete);

    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(document.activeElement).toBe(body);

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

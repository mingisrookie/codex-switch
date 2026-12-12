import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppearancePicker } from './AppearancePicker';

const skinKey = 'chatgpt-switch.skin';
const modeKey = 'chatgpt-switch.theme';
const trigger = () => screen.getByRole('button', { name: '切换皮肤' });
const option = (name: string) => screen.getByRole('radio', { name }) as HTMLInputElement;

describe('AppearancePicker', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem(skinKey);
    localStorage.removeItem(modeKey);
  });

  it('keeps the selected palette independent from brightness and validates stored values', () => {
    localStorage.setItem(skinKey, 'other');
    const view = render(<AppearancePicker />);
    const root = document.documentElement;
    expect(root.dataset.skin).toBe('blue');
    fireEvent.click(screen.getByRole('button', { name: '深色' }));
    fireEvent.click(trigger());
    expect(document.activeElement).toBe(option('极光蓝'));
    for (const [label, id] of [
      ['日落橙', 'ember'], ['松石绿', 'jade'], ['雾紫', 'violet'],
      ['玫瑰粉', 'rose'], ['极光蓝', 'blue'], ['石墨灰', 'graphite'],
    ]) {
      fireEvent.click(option(label));
      expect(root.dataset.skin).toBe(id);
      expect(option(label).checked).toBe(true);
      expect(localStorage.getItem(skinKey)).toBe(id);
      expect(root.dataset.theme).toBe('dark');
    }
    view.unmount();
    expect(root.dataset.skin).toBeUndefined();
    render(<AppearancePicker />);
    expect(root.dataset.skin).toBe('graphite');
    expect(root.dataset.theme).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: '跟随系统' }));
    expect(root.dataset.skin).toBe('graphite');
  });

  it('closes the panel by keyboard or outside click and restores keyboard focus', () => {
    render(<AppearancePicker />);
    for (const key of ['Enter', 'Escape']) {
      fireEvent.click(trigger());
      expect(fireEvent.keyDown(option('极光蓝'), { key })).toBe(false);
      expect(document.activeElement).toBe(trigger());
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
    }
    fireEvent.click(trigger());
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('region', { name: '界面皮肤' })).toBeNull();
  });

  it('ignores a transient WebView blur and closes when focus reaches a different control', () => {
    render(<AppearancePicker />);
    fireEvent.click(trigger());
    fireEvent.blur(option('极光蓝'), { relatedTarget: null });
    fireEvent.focusIn(option('松石绿'));
    fireEvent.click(option('松石绿'));
    expect(option('松石绿').checked).toBe(true);
    fireEvent.focusIn(screen.getByRole('button', { name: '深色' }));
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps the new palette in memory when WebView storage is blocked', () => {
    const blocked = () => { throw new DOMException('blocked', 'SecurityError'); };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    render(<AppearancePicker />);
    fireEvent.click(trigger());
    fireEvent.click(option('松石绿'));
    expect(screen.getByRole('status').textContent).toContain('仅在当前窗口生效');
    fireEvent.click(screen.getByRole('button', { name: '关闭皮肤选择' }));
    expect(document.documentElement.dataset.skin).toBe('jade');
    expect(document.activeElement).toBe(trigger());
  });
});

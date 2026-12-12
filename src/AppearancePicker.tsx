import { useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Monitor, Moon, Palette, Sun, X } from 'lucide-react';

const themes = [
  { id: 'light', label: '浅色', icon: Sun },
  { id: 'dark', label: '深色', icon: Moon },
  { id: 'system', label: '跟随系统', icon: Monitor },
] as const;
const skins = [
  { id: 'blue', label: '极光蓝' },
  { id: 'ember', label: '日落橙' },
  { id: 'jade', label: '松石绿' },
  { id: 'violet', label: '雾紫' },
  { id: 'rose', label: '玫瑰粉' },
  { id: 'graphite', label: '石墨灰' },
] as const;

function usePreference<T extends string>(key: string, choices: readonly { id: T }[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return choices.find(({ id }) => id === saved)?.id ?? fallback;
    } catch {
      return fallback;
    }
  });
  const [temporary, setTemporary] = useState(false);

  function choose(next: T) {
    setValue(next);
    try {
      window.localStorage.setItem(key, next);
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }

  return [value, choose, temporary] as const;
}

function SkinPicker() {
  const [skin, choose, temporary] = usePreference('chatgpt-switch.skin', skins, 'blue');
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const label = skins.find(({ id }) => id === skin)?.label;

  useLayoutEffect(() => {
    document.documentElement.dataset.skin = skin;
    return () => { delete document.documentElement.dataset.skin; };
  }, [skin]);

  useLayoutEffect(() => {
    if (!open) return;
    group.current?.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
    // WebView2 can emit a blur with no relatedTarget while moving between radio buttons.
    function outside(event: PointerEvent | FocusEvent) {
      if (!group.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <div className="skin-picker" ref={group}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}>
      <button ref={trigger} className="skin-trigger" aria-label="切换皮肤" title={`切换皮肤 · ${label}`}
        aria-expanded={open} aria-controls={open ? 'skin-options' : undefined} onClick={() => setOpen(!open)}>
        <Palette aria-hidden="true" /><span>皮肤</span><b>{label}</b><ChevronRight aria-hidden="true" />
      </button>
      {open && (
        <section className="skin-panel" id="skin-options" aria-label="界面皮肤">
          <div className="skin-heading">
            <h2>界面皮肤</h2>
            <button aria-label="关闭皮肤选择" onClick={close}><X aria-hidden="true" /></button>
          </div>
          <div className="skin-options" role="radiogroup" aria-label="配色">
            {skins.map(({ id, label: name }) => (
              <label className="skin-option" key={id}>
                <input type="radio" name="workspace-skin" value={id} checked={skin === id}
                  onChange={() => choose(id)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    close();
                  }} />
                <span className="skin-sample" data-skin={id} aria-hidden="true">
                  <i /><i /><i /><i />
                </span>
                <span className="skin-name">{name}{id === skin && <Check aria-hidden="true" />}</span>
              </label>
            ))}
          </div>
          <p role="status">{temporary ? '无法保存偏好，本次选择仅在当前窗口生效。' : '选中即生效，明暗模式保持不变。'}</p>
        </section>
      )}
    </div>
  );
}

export function AppearancePicker() {
  const [mode, choose, temporary] = usePreference('chatgpt-switch.theme', themes, 'system');
  useLayoutEffect(() => {
    const root = document.documentElement;
    const media = mode === 'system' ? window.matchMedia?.('(prefers-color-scheme: dark)') : null;
    const apply = () => {
      root.dataset.theme = mode === 'system' ? media?.matches ? 'dark' : 'light' : mode;
    };
    apply();
    media?.addEventListener?.('change', apply);
    return () => {
      media?.removeEventListener?.('change', apply);
      delete root.dataset.theme;
    };
  }, [mode]);

  return (
    <>
      <SkinPicker />
      <div className="theme-picker" role="group" aria-label="外观">
        {themes.map(({ id, label, icon: Icon }) => (
          <button key={id} title={temporary && mode === id ? label + ' · 仅本次生效' : label}
            aria-label={label} aria-pressed={mode === id} onClick={() => choose(id)}>
            <Icon aria-hidden="true" />
          </button>
        ))}
      </div>
    </>
  );
}

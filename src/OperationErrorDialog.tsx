import { createContext, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CircleAlert } from 'lucide-react';
import { DiagnosticExportAction } from './DiagnosticPanel';
import { errorMessage } from './operationMessages';

export type ActionError = { title: string; message: string; operationId?: string };
export const ReportActionError = createContext<((error: ActionError) => void) | null>(null);

export function ErrorDescription({ message, fallback }: { message: string; fallback?: string }) {
  const summary = errorMessage(message, fallback);
  const detail = message.trim();
  const canShowDetail = detail && detail !== summary && detail.length < 500
    && !/key|token|secret|bearer|cookie|password|sk-|https?:|@|[\\/]|[\w-]{36,}/i.test(detail);
  return <>
    {summary && <p>{summary}</p>}
    {canShowDetail && <details className="error-detail"><summary>技术详情</summary><small>{detail}</small></details>}
  </>;
}

export function OperationErrorDialog({ error, onDismiss }: { error: ActionError; onDismiss: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dismiss.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);
  return createPortal(
    <div className="switch-task-backdrop">
      <div ref={dialog} className="switch-task-dialog action-dialog failed" role="alertdialog"
        aria-modal="true" aria-labelledby="action-error-title" aria-describedby="action-error-message"
        onKeyDown={(event) => {
          if (event.key === 'Escape') { event.preventDefault(); onDismiss(); }
          if (event.key !== 'Tab') return;
          const items = dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), summary, a[href]');
          if (!items?.length) return;
          const first = items[0];
          const last = items[items.length - 1];
          if (document.activeElement === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          }
        }}>
        <h2 id="action-error-title"><CircleAlert aria-hidden="true" />{error.title}</h2>
        <div id="action-error-message">
          <ErrorDescription message={error.message} />
        </div>
        {error.operationId && <DiagnosticExportAction operationId={error.operationId} />}
        <div className="form-actions">
          <button className="primary-button" ref={dismiss} onClick={onDismiss}>知道了</button>
        </div>
      </div>
    </div>, document.body,
  );
}

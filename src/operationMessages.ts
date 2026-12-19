// Keep protocol decoding and error matching separate from the Chinese UI.
export function rawMessage(reason: unknown): string {
  if (reason && typeof reason === 'object' && 'message' in reason && typeof reason.message === 'string') {
    return reason.message;
  }
  return typeof reason === 'string' ? reason : '';
}

const messages: [RegExp, string][] = [
  [/desktop graceful close timed out/i, '等待 8 秒后桌面应用仍未退出，尚未强制关闭。'],
  [/desktop close confirmation required/i, '检测到新启动的桌面应用，请重新确认关闭。'],
  [/standalone Codex/i, '独立 Codex 任务仍在运行，请等任务结束后重试。'],
  [/failed to close all|still running|process close worker/i, '未能关闭桌面应用，请保存工作后重试。'],
  [/process snapshot|process inventory/i, '无法读取系统进程，请检查应用权限后重试。'],
  [/another .*mutation|already in progress|already running/i, '另一个任务正在进行，请稍后重试。'],
  [/changing the relay origin|changing .*origin/i, '服务地址已更换，请填写新地址对应的 API Key。'],
  [/key is required|missing .*key|stored .*credentials|stored .*key/i, '未找到可用的凭据，请重新填写 API Key。'],
  [/https|base url/i, '请检查服务地址。远程地址必须使用 HTTPS。'],
  [/auth\.json|official .*login|chatgpt auth/i, '登录状态不可用，请检查客户端登录状态。'],
  [/permission denied|access is denied|os error 5\b/i, '没有访问权限，请检查文件和应用权限。'],
  [/config\.toml|request config|request route/i, '请求配置不可用，请检查 config.toml 的格式和权限。'],
  [/runtime bundle|relay store|runtime metadata/i, '无法读取运行态配置，请检查本地存储或重新保存配置。'],
  [/database is locked|sqlite_busy|sqlite locked/i, '会话数据库正被占用，请等待其他任务完成。'],
  [/disk full|not enough space|os error 112/i, '磁盘空间不足，请释放空间后重试。'],
  [/digest mismatch|checksum|hash mismatch/i, '文件校验未通过，请重新下载或检查文件。'],
  [/backup changed/i, '恢复点在校验期间发生变化，请刷新列表后重试。'],
  [/refresh failed/i, '请刷新页面查看最新状态。'],
  [/sync apply failed/i, '会话同步失败，请核对操作记录后重试。'],
  [/diagnostic .*corrupt/i, '诊断日志包含损坏的记录，无法生成诊断包。'],
  [/fallback unavailable|downloads unavailable|destination unavailable/i, '保存位置不可用，请检查目录权限或更换位置。'],
  [/operation log/i, '操作记录不可用，请先导出诊断。'],
  [/activation|launch target/i, '无法通过 Windows 启动桌面应用。'],
  [/offline|network|connect|timed out|timeout|download/i, '连接失败，请检查网络后重试。'],
];

export function errorMessage(reason: unknown, fallback = '操作未完成，请查看诊断信息。') {
  const raw = rawMessage(reason).trim();
  if (/^[\u3400-\u9fff]/u.test(raw)) return raw;
  return messages.find(([pattern]) => pattern.test(raw))?.[1] ?? fallback;
}

<p align="center">
  <img src="docs/assets/switch-cover.svg" alt="ChatGPT Switch · Windows x64 便携版。切换官方账号与自有 API，继续本机的对话。" width="100%" />
</p>

<h3 align="center">
  <a href="https://github.com/mingisrookie/codex-switch/releases/latest/download/codex-switch.exe">↓ 下载 Windows 版</a>
   ·  <a href="#快速开始">快速开始</a>
   ·  <a href="https://github.com/mingisrookie/codex-switch/releases/tag/v0.4.1">v0.4.1</a>
</h3>

<p align="center">
  <a href="docs/USER_GUIDE.md">使用指南</a> · <a href="docs/RELEASE_VERIFICATION.md">文件校验</a> · <a href="docs/SECURITY.md">安全与数据</a> · <a href="https://github.com/mingisrookie/codex-switch/issues">反馈问题</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/runtime-dark-v0.4.1.png" />
  <img src="docs/assets/runtime-v0.4.1.png" width="100%" alt="ChatGPT Switch 运行态首页。左侧路径图显示本机请求去向，右侧是账号与 API 配置，下方可查看兼容性和操作历史。" />
</picture>

**现在的请求发往哪里？** 打开首页就能检查本机配置。白色连线标出精确匹配的路径，点击节点可定位到相应的配置卡。只有点击卡片上的切换按钮才会执行切换。

ChatGPT Switch 是一个独立开源的 Windows 桌面工具，与 OpenAI 无隶属关系。请自行安装兼容的 ChatGPT Desktop，并准备你有权使用的账号或 API 服务。项目不提供账号、密钥、中转服务或模型额度。

## 快速开始

[下载 `codex-switch.exe`](https://github.com/mingisrookie/codex-switch/releases/latest/download/codex-switch.exe)，放在可写目录中直接运行。使用现有版本时，点击侧栏底部的 **检查更新** 即可升级。窄窗口下，更新入口在顶部的下载图标里。

| 要使用的方式 | 首次配置 | 之后切换 |
| --- | --- | --- |
| 自有 API | 点击 **配置中转站**，填写地址和 API Key 并保存。默认模型可在高级设置中选填。可跳过官方登录。 | **切换到中转站** |
| 官方账号 | 在 ChatGPT Desktop 完成官方登录，回到工具点击 **保存当前账号态**。 | **切换到 ChatGPT 账号** |

先结束正在运行的任务。检测到桌面端时，确认后工具会尝试自动关闭并在切换成功后重新打开。只有主动勾选时，才会在等待 8 秒后尝试强制关闭。官方登录文件保持不变。独立的 Codex CLI 或其他写入进程可能阻止切换。

- 远程 API 请使用 HTTPS。只有本机回环地址可使用 HTTP。默认选择 HTTP Responses，服务商明确支持时再选择 Responses WebSocket。
- **“当前运行”表示本机配置已匹配。** 工具不会预先探测 `/models`。模型、传输方式和服务是否兼容，需要用实际请求确认。
- **“仅匹配模式”表示当前配置与已保存的内容尚未完全匹配。** 核对地址、模型和协议后，再决定是否重新应用。

## 换一套皮肤

点击侧栏底部的 **皮肤**，或窄窗口顶部的调色板图标。默认是 **极光蓝**，还可以选日落橙、松石绿、雾紫、玫瑰粉和石墨灰。每套皮肤都能独立搭配浅色、深色或跟随系统。切换即时生效，偏好保存在本机。

<details>
<summary>展开查看六套皮肤</summary>

<img src="docs/assets/skins-v0.4.1.png" width="364" alt="界面皮肤面板中的六套配色预览" />

</details>

## 在同一台电脑上继续对话

在 **会话** 页搜索标题、ID、Provider 或路径。点击会话标题可展开本机与共享池的路径，方便区分同名记录。筛选 **可恢复**，即可找到符合恢复条件的本机归档会话。

<img src="docs/assets/sessions-v0.4.1.png" width="100%" alt="会话管理页，支持搜索、筛选、跨页选择和展开本机及共享池路径。" />

<sub>以上截图使用 v0.4.1 生产前端与隔离的示例数据。</sub>

| 快捷操作 | 效果 |
| --- | --- |
| <kbd>Ctrl</kbd> + <kbd>K</kbd> | 搜索页面和功能。输入“备份”并回车可定位到备份区，要校验列表再点“加载备份”。 |
| <kbd>Ctrl</kbd> + <kbd>F</kbd> | 在会话页聚焦搜索框。按 <kbd>Esc</kbd> 清空搜索词。 |
| <kbd>Shift</kbd> + 点击复选框 | 从上次勾选的行开始，在本页连续选择或取消选择。 |

每页显示 50 条记录。翻页和清空搜索会保留选择，**恢复可见会处理所有已选项中符合条件的会话**。出现页外选择提示时，点“查看全部已选”核对范围。

## 使用前了解这些边界

- **本机凭据**　工具用当前 Windows 用户的 DPAPI 加密保存 API Key，界面不回填密钥。启用 API 后，客户端需要读取受管 `config.toml` 中的 bearer token。切回官方模式会移除这段受管配置。请勿分享该文件。
- **对话与服务**　切换不会默认批量上传历史会话。使用 API 模式时，新请求会发给你配置的服务。请确认服务商的数据政策、访问权限和费用。本机操作完成不代表手机或远端已收到会话。
- **备份与恢复**　迁移、合并或清理前请创建完整备份。遇到冲突时按界面提示复核，排障可从“诊断”导出脱敏信息。公开分享前请再次检查文件内容。
- **下载与签名**　Windows x64 便携版未做 Authenticode 签名（`NotSigned`）。可查看 [构建流程](https://github.com/mingisrookie/codex-switch/actions/workflows/ci.yml)、[Rust 组件清单](https://github.com/mingisrookie/codex-switch/releases/download/v0.4.1/codex-switch.cdx.json) 和 [发布验证说明](docs/RELEASE_VERIFICATION.md)。GitHub 构建证明与 Windows 代码签名用途不同。

## 常见问题

<details>
<summary><strong>能配置几个账号和 API？支持哪些系统？</strong></summary>

当前正式版支持 Windows x64，可保存一个官方账号配置和一个 API 配置。macOS 预发布版单独维护，暂无 Linux 版本。

</details>

<details>
<summary><strong>为什么下载文件叫 codex-switch.exe？</strong></summary>

产品名是 ChatGPT Switch。为兼容旧版本的一键更新，程序沿用原有文件名。

</details>

<details>
<summary><strong>切换失败后怎么处理？</strong></summary>

先查看进度窗口的失败步骤。登录、配置、会话视图、独立写入进程和客户端启动失败分别有对应提示。如果结果不明确，请先保留现场，导出本次诊断，避免反复重试或手动覆盖文件。可对照[使用指南](docs/USER_GUIDE.md)排查。

</details>

<details>
<summary><strong>搜索会话会修改聊天内容吗？</strong></summary>

搜索索引仅保存在内存中。恢复可见、合并和其他维护操作都要手动发起。

</details>

<details>
<summary><strong>必须安装额外技能吗？</strong></summary>

Image2 和 Grok 搜索均为[可选技能](docs/SKILLS.md)，切换和会话管理可独立使用。

</details>

## 从源码运行

在 Windows 上准备 Node.js 22、Rust 和 Windows C++ / SDK 工具链，然后执行以下命令。

```powershell
npm ci
npm test -- --run
npm run typecheck
npm run tauri -- dev
```

正式 EXE 由版本标签触发的 GitHub Actions 构建与发布。开发细节见 [完整运行链路](项目完整链路说明.md)、[开发与发布流程](开发者AI开发与PR提交流程.md) 和 [更新日志](CHANGELOG.md)。

---

[MIT License](LICENSE) · [GitHub Releases](https://github.com/mingisrookie/codex-switch/releases/latest)

# StreamKnow 项目工具与规范

## GitHub 仓库

- **仓库地址**: https://github.com/wwwwwwppe/StreamKnow
- **分支**: main（默认）

## 项目操作规范

### Codex 使用约定

当在 StreamKnow 文件夹中进行项目开发时，应调用 Codex（codex）来协助编写代码和文档，而非直接手动编辑。

### 仓库维护

- push 前确保本地测试通过
- commit 信息应清晰描述变更内容

## GitHub 操作记录（2026-04-14）

### 已完成
- 仓库创建并推送至 `wwwwwppe/StreamKnow`
- 初始化包含 Feature.md 和 tool.md

### 踩坑经验
- **HTTPS URL 会触发用户名密码认证**，在无交互环境下会卡住
- **正确做法**：使用 SSH URL `git@github.com:wwwwwppe/StreamKnow.git`
- 若远程已用 HTTPS 添加，先改回 SSH：`git remote set-url origin git@github.com:wwwwwppe/StreamKnow.git`
- Ato 上的 GitHub SSH key 已配置（`~/.ssh/id_ed25519.pub`）

### 日常维护
- push 前确认 SSH 认证：`ssh -T git@github.com`
- 若 push 持续无响应，优先检查 remote URL 是否为 SSH 格式

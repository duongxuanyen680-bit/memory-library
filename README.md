# 回忆书架

一个 Vite + React + TypeScript 的私人照片书架应用。照片不会在列表里直接完整展示，而是被装订成书脊；点击书后再展开成照片详情页。

## 本地运行

1. 安装依赖：
   `npm install`
2. 配置本地环境变量：
   复制 `.env.example` 为 `.env.local`，按需填写 Firebase / Gemini 配置。
3. 启动开发服务：
   `npm run dev`
4. 打开：
   `http://localhost:3000/`

## 成品预览

- 书架成品预览：`http://localhost:3000/design-prototype/index.html`

预览页只使用 `assets/prototype-photos/` 中的本地压缩预览图，不读取或修改原图。

## 开发验证

开发环境下可以用 URL 参数生成本地 mock 照片，直接验证真实 React 书架组件在大量照片下的表现：

`http://localhost:3000/?stressBooks=120`

独立压力测试页保留为直接访问地址，不作为成品入口展示：

`http://localhost:3000/design-prototype/stress.html`

检查重点：

- 书架应分成多层，不横向溢出。
- 书本不应越出每层书架边界。
- 点击任意书脊后，详情页应以展开书的形式显示照片。
- 移动端宽度下仍应保持可读、可点击、无横向滚动。

## 验证命令

- `npm run lint`
- `npm run build`

当前项目没有单元测试框架；UI 改动需要结合浏览器手动检查登录、书架、上传弹窗、详情页、留言输入、空状态、加载状态和移动端布局。

## MagicPDF

MagicPDF 是一个桌面端 PDF 工具箱，基于 **Electron + React + Python** 构建，专注于常见的 PDF 处理场景，并提供比较现代的 UI 体验（参考 Vercel / Linear 的暗黑风格）。

应用已经支持将 Python 引擎打包为 `engine.exe` 并随 Electron 一起分发，最终用户无需单独安装 Python 环境。

---

## 功能特性

- **合并 PDF**  
  - 支持拖拽或多次选择文件，自动追加到列表
  - 显示文件大小（KB/MB），可移除单个文件
  - 一键合并并显示中文结果提示

- **拆分 PDF**  
  - 选择单个 PDF，按页范围拆分（例如 `1-3,5,7-8`）
  - 留空则按单页拆分
  - 结果/错误信息全部中文友好提示

- **PDF 转图片**  
  - 支持将 PDF 每一页导出为 PNG / JPG
  - 自动在 PDF 同目录下创建 `_images` 目录

- **图片转 PDF**  
  - 支持多张图片合成为单个 PDF
  - 可以多次选择追加图片

- **提取文字**  
  - 从 PDF 中提取文本，在界面中直接查看
  - 支持「整篇」或「按页」查看模式
  - 一键复制当前显示文本
  - 支持导出为 `.txt` 文件

- **界面与体验**  
  - 深色 / 浅色主题切换（iOS 风格开关）
  - 左侧 Sidebar 带图标与高亮指示条
  - 右侧内容区域采用卡片居中布局，Zinc 色系 + Inter 字体

---

## 技术栈

- **前端 / 桌面外壳**
  - Electron 39
  - React 19 + TypeScript
  - Vite 7
  - React Router (HashRouter，用于打包后的 `file://` 场景)
  - 自定义 CSS（Zinc 主题、Inter 字体、暗黑模式滚动条等）

- **后端引擎（Python）**
  - PyPDF2：合并 / 拆分 / 基础操作
  - PyMuPDF (fitz)：文本提取、PDF 渲染相关
  - PyInstaller：将 `python/main.py` 打包为 `engine.exe`

- **打包工具**
  - electron-builder：打包 Windows 安装版 / 绿色版

---

## 目录结构（简要）

```text
MagicPDF/
  electron/           # Electron 主进程 & preload
  python/             # Python 引擎（main.py, pdf_ops.py, build_engine.py ...）
  src/                # React 前端代码
    components/
    pages/
    App.tsx
  dist/               # Vite 构建输出（git 忽略）
  python/dist/        # PyInstaller 输出的 engine.exe（git 忽略）
```

---

## 开发环境运行

> 需要提前安装 Node.js 与 Python（以及项目的虚拟环境）。

1. 安装前端依赖：

   ```bash
   npm install
   ```

2. 启动开发环境（Electron + Vite）：

   ```bash
   npm run dev
   ```

   - `dev:renderer`：启动 Vite Dev Server
   - `dev:electron`：以开发模式启动 Electron，并通过 `ELECTRON_START_URL` 连接到 Vite

Python 引擎在开发模式下直接通过 venv 中的 `python` 运行 `python/main.py`，便于调试。

---

## 打包 Python 引擎（engine.exe）

1. 进入项目根目录并激活虚拟环境（示例）：

   ```bash
   cd e:\MagicPDF
   .\python\venv\Scripts\activate
   ```

2. 确保虚拟环境中安装了依赖：

   ```bash
   pip install PyPDF2 PyMuPDF pyinstaller
   ```

3. 使用项目自带脚本构建引擎：

   ```bash
   python -m python.build_engine
   ```

   成功后，`engine.exe` 会出现在 `python/dist/engine.exe` 中，并在打包时通过 `extraResources` 一起分发。

---

## 打包桌面应用

1. 构建前端并打包 Electron：

   ```bash
   npm run dist
   ```

   该脚本等价于：

   ```bash
   npm run build      # Vite 构建到 dist/
   electron-builder -w
   ```

2. 输出文件：

   - **安装版** 或 **绿色版 exe**（根据 `package.json` 中 `build.win.target` 配置，目前为 `portable`）
   - `dist/win-unpacked/`：解压后的绿色版目录，包含可直接运行的 `MagicPDF.exe`

3. 分发建议：

   - 正式发布：上传 electron-builder 生成的 `.exe` 安装包或 portable exe 至 GitHub Releases
   - 绿色版：压缩 `dist/win-unpacked/` 目录为 zip，用户解压后直接运行 `MagicPDF.exe`

---

## 许可证

根据实际需求选择并补充许可证说明（例如 MIT）。

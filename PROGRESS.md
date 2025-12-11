# MagicPDF 开发进度记录

## 日期
- 2025-12-10

## 今日总体进度概览

- 完成项目基础环境搭建：TypeScript + Vite + React + Electron + Tailwind + Python 引擎。
- 建立了 Electron ⇄ Python ⇄ React 的标准输入输出（stdio）通信通路。
- 实现了 Python 引擎基础架构（`main.py` + `pdf_ops.py` + `build_engine.py`）。
- 完成了第一个真实功能：**PDF 合并 (Merge)**，支持从前端选择多个 PDF 文件并在本地生成 `merged.pdf`。

---

## 具体已完成事项

### 1. 项目初始化与依赖
- 使用 Vite 创建 React + TypeScript 模板：`npm create vite@latest . -- --template react-ts`。
- 安装并配置前端依赖：
  - React / React DOM / React Router。
  - Tailwind CSS + PostCSS（使用 `@tailwindcss/postcss` 插件，`darkMode: 'class'`）。
  - Electron、electron-builder、concurrently、wait-on、cross-env。
- 新增并配置：
  - `tailwind.config.js`
  - `postcss.config.js`
  - `src/index.css`（全局 Tailwind 引入 + 去除外层滚动条）

### 2. Python 引擎
- 建立目录结构：`python/main.py`, `python/pdf_ops.py`, `python/build_engine.py`。
- 创建虚拟环境 `python/venv` 并安装依赖（见 `python/requirements.txt`）：
  - `PyPDF2`（用于合并/拆分）
  - `PyMuPDF`（用于转图片/提取文字）
  - `img2pdf`（用于图片转 PDF）
  - `pyinstaller` 等打包相关依赖
- `main.py`：
  - 从 `stdin` 按行读取 JSON 指令。
  - 支持 `ping`、`merge`、`split`、`pdf_to_images` 等命令，将结果以 JSON 行写回 `stdout`。
  - 统一异常捕获并输出 `status: "error"`，并新增 `debug_list_dir` 调试命令用于排查中文路径问题。
- `pdf_ops.py`：
  - **已实现**：
    - `merge_pdfs` 使用 `PyPDF2.PdfMerger` 将多个 PDF 合并为一个输出文件。
    - `split_pdf` 使用 `PyPDF2.PdfReader/PdfWriter`，支持按页范围拆分，兼容中文路径。
    - `pdf_to_images` 使用 `PyMuPDF` 将每一页导出为 PNG/JPG 图片，默认输出到 `<文件名>_images` 目录。
  - **占位中**：`images_to_pdf`, `extract_text` 暂未实现。
- `build_engine.py`：
  - 封装 `pyinstaller --onefile --noconsole --name engine python/main.py`，用于后续生成 `resources/engine.exe`。

### 3. Electron 主进程与 preload
- 新增 `electron/main.js`：
  - 以 ES Module 形式编写，使用 `import.meta.url` 计算 `__dirname`。
  - 创建 `BrowserWindow`，开发环境加载 `http://localhost:5173`。
  - 使用 `child_process.spawn` 启动 Python 引擎：
    - 使用本地虚拟环境解释器：`python/venv/Scripts/python.exe`。
    - `stdio: ['pipe', 'pipe', 'inherit']`，`windowsHide: true` 防止弹出终端窗口。
  - 生命周期管理：在 Electron 退出时杀掉引擎进程。
  - IPC：
    - `engine:send`：将前端传入的 JSON 写入引擎 stdin，并读取首行 stdout 作为响应。
    - `dialog:openMergePdfs`：弹出系统文件选择对话框，返回选中的 PDF 文件路径数组。
- 修改 `package.json`：
  - 设置 `

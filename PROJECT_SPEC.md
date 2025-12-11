# MagicPDF - Project Specification

## 1. 项目简介
这是一个运行在 Windows PC 上的现代化 PDF 工具箱桌面应用。
核心目标：提供美观的用户界面，封装常用的 PDF 处理功能，且不需要用户安装 Python 环境即可运行。

## 2. 技术栈架构 (Tech Stack)

### 2.1 前端 (GUI)
- **语言**: TypeScript (必须严格使用 TS，不使用 JS)
- **包管理器**: npm (Node Package Manager)
- **构建工具**: Vite (创建项目命令: npm create vite@latest . -- --template react-ts)
- **核心框架**: Electron + React (Vite)
- **UI 库**: Tailwind CSS (用于构建类似 Notion 或 macOS 的现代化、扁平风格界面)
- **组件库**: Shadcn/ui (可选，用于美观的按钮和进度条)
- **路由**: React Router (控制左侧导航栏切换)

### 2.2 后端 (逻辑引擎)
- **语言**: Python 3.x
- **核心库**:
    - `PyMuPDF (fitz)`: 用于高性能的 PDF 转图片、提取文字 (关键依赖)。
    - `PyPDF2`: 用于合并 (Merge) 和拆分 (Split)。
    - `img2pdf`: 用于将图片无损转换为 PDF。
- **打包工具**: PyInstaller (将 Python 脚本打包为独立的 `engine.exe`)

### 2.3 通信架构 (IPC)
- **模式**: `child_process.spawn`
- **流程**: 
    1. Electron (主进程) 接收前端指令。
    2. Electron 启动后台的 `engine.exe` (或开发环境下的 `python main.py`)。
    3. 通过标准输入输出 (stdin/stdout) 传递 JSON 格式的指令和结果。
    4. 实时将进度和日志返回给 React 前端渲染。

## 3. 功能需求 (Functional Requirements)

### 3.1 界面结构
- **左侧边栏 (Sidebar)**: 
    - 漂亮的 Logo
    - 导航菜单: "合并", "拆分", "转图片", "图片转PDF", "提取文字"
- **右侧工作区 (Workspace)**:
    - **文件拖拽区 (Dropzone)**: 这是一个大的虚线框，支持拖入文件，有 Hover 动画效果。
    - **文件列表**: 显示已添加的文件名、大小。
    - **操作栏**: "开始处理" 按钮，输出路径选择。
    - **状态反馈**: 处理进度条 (Progress Bar)，成功/失败的 Toast 提示。

### 3.2 核心功能详情
1. **合并 (Merge)**: 将拖入的多个 PDF 按顺序合并为一个。
2. **拆分 (Split)**: 将一个 PDF 拆分为单页，或按指定范围拆分。
3. **PDF 转图片**: 将 PDF 每一页转换为高清 PNG/JPG，保存到文件夹。
4. **图片转 PDF**: 将多张图片合并为一个 PDF 文件。
5. **提取文字**: 提取 PDF 中的纯文本，保存为 .txt 文件。

## 4. 目录结构规范 (Directory Structure)

```text
root/
├── public/
├── src/
│   ├── components/      # UI组件 (Sidebar, Dropzone, ProgressBar)
│   ├── pages/           # 各个功能页面
│   ├── App.tsx          # React 根组件（目前包含调试用 Ping & Merge 原型）
│   └── main.tsx         # 前端入口（挂载到 #root，集成 Tailwind 等）
├── electron/
│   ├── main.js          # Electron 主进程（ESM，负责 BrowserWindow + 启动 Python 引擎 + IPC）
│   └── preload.cjs      # 预加载脚本 (CommonJS，安全暴露 IPC 到 window.engine / window.dialog)
├── python/              # Python 引擎源码
│   ├── venv/            # 虚拟环境 (不上传)
│   ├── main.py          # 入口脚本 (接收命令行参数)
│   ├── pdf_ops.py       # 具体的 PDF 处理逻辑函数
│   └── requirements.txt
├── resources/           # 打包资源
│   └── engine.exe       # PyInstaller 打包后的产物 (构建时生成)
├── package.json
└── electron-builder.yml # 打包配置

## 5. 开发与构建流程 (Workflow)
### 5.1 Python 引擎构建
  -必须编写一个 build_engine.py 或脚本，使用 PyInstaller 将 python/main.py 打包成单文件 exe。

  -打包命令参考: pyinstaller --onefile --noconsole --name engine python/main.py
### 5.2 Electron 打包
  -在 electron-builder 配置中，利用 extraResources 将生成的 engine.exe 复制到打包后的应用内部。

  -在 Electron 主进程中，需要判断当前是开发环境 (调用本地虚拟环境 python/venv/Scripts/python.exe 运行 python/main.py) 还是生产环境 (调用 engine.exe)。

### 6. 特别注意 (Critical Rules)
  -不要 使用 Flask/Django 搭建本地服务器，这样太重且容易端口冲突。请严格使用 stdio (标准输入输出) 进行通信。

  -确保 PyMuPDF 的依赖在打包时被正确包含。

  -UI 必须支持暗黑模式 (Dark Mode)，配色需高端、简洁。
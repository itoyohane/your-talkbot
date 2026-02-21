# 🤖 AI Chatbot 桌面应用

一个基于 Electron + Python 的 AI 聊天机器人桌面应用，支持全局快捷键呼出。

## ✨ 功能特性

- **全局快捷键**：按下 `Ctrl+Shift+Space` 随时呼出聊天窗口
- **系统托盘**：最小化到系统托盘，右键菜单快捷操作
- **AI 对话**：接入 OpenAI API，支持 GPT-3.5 / GPT-4 模型
- **设置管理**：支持自定义 API Key 和模型选择
- **消息历史**：自动保存对话上下文

## 🚀 快速开始

### 环境要求

- Node.js 18+
- Python 3.8+
- Windows 10/11

### 安装步骤

1. **克隆项目**
   ```bash
   git clone <你的仓库地址>
   cd ai-chatbot
   ```

2. **安装 Python 依赖**
   ```bash
   cd python
   pip install -r requirements.txt
   ```

3. **安装 Node.js 依赖**
   ```bash
   npm install
   ```

### 运行项目

1. **启动后端服务**（新终端）
   ```bash
   npm run python
   ```

2. **启动应用**（新终端）
   ```bash
   npm run dev
   ```

### 使用方法

1. 应用启动后会自动隐藏到系统托盘
2. 按下 `Ctrl+Shift+Space` 呼出聊天窗口
3. 点击右上角「设置」按钮，配置你的 OpenAI API Key
4. 开始与 AI 对话！

## 📦 打包成 .exe

```bash
npm run build
```

打包完成后，在 `dist` 目录下找到安装程序。

## 🎯 项目结构

```
ai-chatbot/
├── electron/           # Electron 前端
│   ├── main.js         # 主进程
│   └── index.html      # 渲染页面
├── python/             # Python 后端
│   ├── main.py         # FastAPI 服务
│   └── requirements.txt
├── package.json
└── README.md
```

## 🔧 技术栈

- **前端**: Electron + HTML/CSS/JavaScript
- **后端**: Python + FastAPI
- **AI**: OpenAI API

## 📝 注意

- 首次使用需要在设置中配置 OpenAI API Key
- API Key 可以在 [OpenAI 官网](https://platform.openai.com/) 获取
- 请确保电脑联网以便调用 AI 接口

## 📄 许可证

MIT License

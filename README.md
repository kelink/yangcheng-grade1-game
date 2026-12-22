# 羊城超能特训营 · 知识大乱斗 v7

面向广州小学一年级学生的离线学习游戏，覆盖语文、数学和英语共 39 个单元。项目使用 Vite、TypeScript、Phaser 3 和 Three.js；课程练习、学习进度与卡册可在浏览器中使用。

## 本地开发

需要 Node.js 和 npm。首次安装依赖后，可启动热更新开发服务器：

```bash
npm install
npm run dev
```

其他常用命令：

```bash
npm test          # 运行课程、游戏引擎、存档等自动化测试
npm run typecheck # 检查 TypeScript 类型
npm run build     # 构建可发布的静态站点到 dist/
npm run preview   # 本地预览 dist/ 构建结果
```

`npm run build` 会生成 `dist/index.html` 和分块资源。Vite 使用相对资源路径，因此构建产物适用于 GitHub Pages 等静态站点。

## 游戏内容

- **课程闯关**：语文、数学、英语共 39 个一年级单元，支持 8、12 或 16 题练习，并包含原理讲解、方法简报和错题重练。教材单元对照见 [`design/curriculum-v2.md`](./design/curriculum-v2.md)。
- **专项练习**：拼音拼读、田字格写字、数学原理动画、英语口语跟读和英语四线三格书写。
- **街机模式**：两款 Phaser 3 二维游戏（三车道战术突防、雷达拦截）和一款 Three.js 三维黑洞星门冲刺。每局结合课程题目，共 8 题。Phaser 和 Three.js 通过动态导入，在启动相应游戏时才加载。
- **收集与进度**：NPC 任务引导、音效与语音、主题卡册、自定义游戏皮肤，以及本地保存的课程进度和街机统计。

## 操作

课程和街机游戏会在界面中显示各自的可用操作。课程常用快捷键：`1`–`4` 选择答案、`Enter` 或 `Space` 进入下一题、`R` 重读语音、`P` 或 `Esc` 暂停/继续或关闭弹窗。

## 项目结构

- `src/curriculum/`：课程数据、教学简报与练习引擎
- `src/games2d/`、`src/games3d/`：Phaser 2D 与 Three.js 3D 街机游戏
- `src/ui/`、`src/styles/`：界面与样式
- `src/storage/`：浏览器本地存档和皮肤
- `tests/engine.test.mjs`：自动化测试
- `dist/`：由 `npm run build` 生成的静态产物

MIT License · 灵感来源于 [HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything)。

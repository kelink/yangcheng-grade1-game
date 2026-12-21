# 羊城小状元：早茶闯关记 🌺🥟

灵感来源于 **[HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything)**（*Play Games. Learn Anything · 寓教于乐，玩中学*），专为 **广州市小学一年级小朋友（6–7 岁）** 打造的 **全离线、手机/平板友好、语数英三科融合** 互动学习网页游戏。

## 课程对齐（广州小学一年级）

| 科目 | 对齐教材 | 核心玩法 |
| :--- | :--- | :--- |
| **语文** · 早茶识字亭 | 部编版（人教社）一年级上/下册 | 拼音声调辨音、反义词对对碰、量词好搭档、必背古诗接龙（《咏鹅》《画》《悯农》《静夜思》《江南》等） |
| **数学** · 点心凑十列车 | 人教版一年级上/下册 | **互动十格黄金蒸笼凑十法**（点草莓凑满 10）、10/20 以内加减、鳄鱼比大小、**动态 SVG 圆钟表（整点/半点）**、立体图形装箱、逆向求加数 |
| **英语** · 珠江英语气球屋 | 广州出版社《英语口语》一年级启蒙 | 听 `en-US` 发音戳彩色气球（颜色、数字 1–10、水果食物、小动物、身体部位、文具、家庭称谓、日常口语情境） |

## 特色亮点

- **温柔正向反馈**：答错不扣星、不刺耳报错；自动进入温柔复习队列，过 2 题悄悄再出现一次巩固。
- **激励收藏闭环**：答题上点心托盘（虾饺、烧卖、蛋挞、双皮奶……）+ 连续答对连击火焰 + **12 枚羊城小徽章** + **最近 5 局历史成绩**。
- **家长小看板**：查看今日答题数、各科正确率、薄弱知识点清单、难度切换（入门/进阶/挑战）、音效/朗读开关、清空进度。
- **零依赖纯离线**：全部使用内联 SVG 绘本插画 + Web Audio 合成音效 + 浏览器原生 Web Speech 朗读；打包后的 `dist/index.html` 单文件断网也能玩！
- **自动存档 + 断点续玩**：刷新页面后自动提示「继续闯关」或「重开」。
- **对齐 Game-Anything 工程结构**：
  - `design/`：`concept.md`、`prd.md`、`balance.json`
  - `game/`：`data.js` + 纯确定性引擎 `engine.js`（零 DOM 依赖）+ `style.css` + `app.js` + `index.html`
  - 暴露 `window.__GA__` 测试/Agent 控制接口
  - `scripts/build.mjs`：导出单文件离线包 `dist/index.html`

## 本地运行与构建

```bash
# 1. 运行引擎与题库单元测试（无需安装任何 npm 依赖）
node --test tests/engine.test.mjs

# 2. 构建单文件离线网页包 dist/index.html
node scripts/build.mjs

# 3. 直接用浏览器打开 dist/index.html 即可畅玩！
```

## 部署到 GitHub Pages

仓库已内置 `.github/workflows/pages.yml`：推送到 `main` 分支后，在 GitHub 仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**，即可自动运行测试并发布在线网页，手机浏览器打开链接就能玩！

## 键位支持（平板外接键盘 / 电脑端）

- `1` / `2` / `3` / `4`：选择答案
- `Enter` / `Space`：下一题
- `R`：重新朗读当前题目 / 英语单词
- `P` / `Esc`：暂停 / 继续

---
*MIT License · Inspired by HKUDS/Game-Anything*

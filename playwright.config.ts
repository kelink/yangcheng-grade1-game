import { defineConfig } from '@playwright/test';

// UI 冒烟测试配置:竖屏手机视口 + 本机 Chromium(避免再下载 ~170MB 浏览器)。
// shortcut: 端口被其他 worktree 占用时宁可启动报错,也不像 reuseExistingServer 那样静默测到别人的代码。
const PORT = Number(process.env.E2E_PORT || 53173);
const BASE = `http://127.0.0.1:${PORT}`;
const CHROMIUM = process.env.CHROMIUM_PATH || '/usr/bin/chromium';

export default defineConfig({
  testDir: './e2e',
  // 产物放进 node_modules,避免在没有 .gitignore 规则的仓库里留下未跟踪目录
  outputDir: 'node_modules/.e2e/artifacts',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  // 本机内存约 7GB 且无 GPU:串行跑,单浏览器实例
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: BASE,
    viewport: { width: 390, height: 844 },
    trace: 'off',
    video: 'off',
    screenshot: 'off',
    launchOptions: {
      executablePath: CHROMIUM,
      // SwiftShader:无 GPU 主机上让 Three.js 的 WebGL 上下文可用;静音避免 headless 音频噪声
      args: ['--enable-unsafe-swiftshader', '--mute-audio'],
    },
  },
  projects: [{ name: 'chromium-390x844' }],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE,
    reuseExistingServer: false,
    stdout: 'ignore',
    timeout: 60_000,
  },
});

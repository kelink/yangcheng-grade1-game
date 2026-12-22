import type { ArcadeController, ArcadeGameId, ArcadeGameMeta, ArcadeLaunchOptions } from './types.ts';

export const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    id: 'eggy_runner',
    engine: 'Phaser 3',
    dimension: '2D',
    title: '潮流蛋仔 · 霓虹跑酷撞答案门',
    shortTitle: '蛋仔霓虹跑酷',
    subtitle: '三车道极速冲刺 · 撞碎发光正确答案门 · 触发火焰连击',
    themeId: 'eggy',
    accent: '#f472b6',
    accent2: '#fde047',
    icon: '🥚',
    controlsHint: '点车道 / 滑动 / ← → A D',
    badge: 'Phaser 3 · 2D',
    roundLength: 8,
  },
  {
    id: 'plant_blaster',
    engine: 'Phaser 3',
    dimension: '2D',
    title: '植物防线 · 量子炮台连射',
    shortTitle: '量子炮台连射',
    subtitle: '点靶自动瞄准开火 · 冰霜脉冲轰飞错误 · 爆金阳光连击',
    themeId: 'pvz',
    accent: '#34d399',
    accent2: '#facc15',
    icon: '🌿',
    controlsHint: '直接点靶 / 1 2 3 速射',
    badge: 'Phaser 3 · 2D',
    roundLength: 8,
  },
  {
    id: 'neon_rush_3d',
    engine: 'Three.js',
    dimension: '3D',
    title: '3D 霓虹三车道 · 光速冲刺穿门',
    shortTitle: '3D 光速穿门',
    subtitle: '真 WebGL 3D 悬浮战机 · 巨型全息答案门 · 吞水晶超空间加速',
    themeId: 'titan',
    accent: '#38bdf8',
    accent2: '#a855f7',
    icon: '🚀',
    controlsHint: '滑屏 / ◀ ▶ 按钮 / ← → A D',
    badge: 'Three.js · 3D 旗舰',
    roundLength: 8,
  },
];

export function getArcadeGameMeta(id: ArcadeGameId): ArcadeGameMeta {
  return ARCADE_GAMES.find((g) => g.id === id) || ARCADE_GAMES[0];
}

/**
 * Dynamic import lazy loaders so `phaser` and `three` stay completely out
 * of the initial Home bundle until the player launches a game.
 */
export async function launchArcadeGame(
  gameId: ArcadeGameId,
  options: ArcadeLaunchOptions
): Promise<ArcadeController> {
  if (gameId === 'eggy_runner') {
    const mod = await import('../games2d/eggyRunner.ts');
    return mod.mountEggyRunner(options);
  }
  if (gameId === 'plant_blaster') {
    const mod = await import('../games2d/plantBlaster.ts');
    return mod.mountPlantBlaster(options);
  }
  const mod = await import('../games3d/neonRush3d.ts');
  return mod.mountNeonRush3D(options);
}

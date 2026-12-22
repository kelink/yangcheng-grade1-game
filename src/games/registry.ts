import type { ArcadeController, ArcadeGameId, ArcadeGameMeta, ArcadeLaunchOptions } from './types.ts';

export const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    id: 'eggy_runner',
    engine: 'Phaser 3',
    dimension: '2D',
    title: '疾速突防行动',
    shortTitle: '疾速突防',
    subtitle: '2D 三线战术突防 · 操控「疾风」躲避路障、突破数据门与补给线',
    themeId: 'delta',
    accent: '#10B981',
    accent2: '#F59E0B',
    icon: 'gauge',
    controlsHint: '点车道 / 滑动 / ← → A D',
    badge: 'Phaser 3 · 2D 突防',
    roundLength: 8,
  },
  {
    id: 'plant_blaster',
    engine: 'Phaser 3',
    dimension: '2D',
    title: '防空雷达拦截',
    shortTitle: '防空雷达',
    subtitle: '2D 雷达炮台拦截 · 激光锁定来袭「铁隼」巡逻靶机',
    themeId: 'delta',
    accent: '#10B981',
    accent2: '#F59E0B',
    icon: 'radar',
    controlsHint: '直接点靶 / 1 2 3 速射',
    badge: 'Phaser 3 · 2D 拦截',
    roundLength: 8,
  },
  {
    id: 'neon_rush_3d',
    engine: 'Three.js',
    dimension: '3D',
    title: '星门空投撤离',
    shortTitle: '星门撤离',
    subtitle: '3D 高速空投通道 · 穿越翡翠琥珀双色导航星门与能量环',
    themeId: 'delta',
    accent: '#F59E0B',
    accent2: '#10B981',
    icon: 'orbit',
    controlsHint: '滑屏 / ◀ ▶ 按钮 / ← → A D',
    badge: 'Three.js · 3D 撤离',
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

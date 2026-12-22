export type SkinSlot = 'hero' | 'runner' | 'target';

export interface SkinSlotMeta {
  slot: SkinSlot;
  title: string;
  subtitle: string;
  usage: string;
}

export const SKIN_SLOTS: SkinSlotMeta[] = [
  {
    slot: 'hero',
    title: '大厅视窗徽章 / 主图',
    subtitle: '挂载于顶部实时战术视窗',
    usage: 'HUD 定制徽章与战报档案',
  },
  {
    slot: 'runner',
    title: '2D 战术突防机体贴图',
    subtitle: '替换《三角洲·高速突防》玩家机体',
    usage: 'Phaser 3 · 2D 跑酷突防',
  },
  {
    slot: 'target',
    title: '2D 防空拦截目标贴图',
    subtitle: '替换《三角洲·防空雷达》靶标贴图',
    usage: 'Phaser 3 · 2D 雷达拦截',
  },
];

export type SkinStoreMap = Partial<Record<SkinSlot, string>>;

export const SKIN_STORAGE_KEY = 'yangcheng_grade1_skins_v7';
export const MAX_SKIN_DIMENSION = 256;

let manifestCache: SkinStoreMap = {};
let manifestLoaded = false;

export function isValidSkinSlot(slot: string): slot is SkinSlot {
  return slot === 'hero' || slot === 'runner' || slot === 'target';
}

export function readLocalSkins(): SkinStoreMap {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(SKIN_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: SkinStoreMap = {};
    for (const slot of ['hero', 'runner', 'target'] as SkinSlot[]) {
      const val = parsed[slot];
      if (typeof val === 'string' && val.startsWith('data:image/')) {
        out[slot] = val;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function writeLocalSkins(next: SkinStoreMap): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SKIN_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota / private mode errors
  }
}

export function getSkin(slot: SkinSlot): string | null {
  const local = readLocalSkins();
  if (local[slot]) return local[slot] || null;
  if (manifestCache[slot]) return manifestCache[slot] || null;
  return null;
}

export function getAllSkins(): Record<SkinSlot, string | null> {
  const local = readLocalSkins();
  return {
    hero: local.hero || manifestCache.hero || null,
    runner: local.runner || manifestCache.runner || null,
    target: local.target || manifestCache.target || null,
  };
}

export function setSkin(slot: SkinSlot, dataUrl: string): SkinStoreMap {
  if (!isValidSkinSlot(slot) || !dataUrl.startsWith('data:image/')) {
    return readLocalSkins();
  }
  const cur = readLocalSkins();
  const next: SkinStoreMap = { ...cur, [slot]: dataUrl };
  writeLocalSkins(next);
  return next;
}

export function resetSkin(slot: SkinSlot): SkinStoreMap {
  const cur = readLocalSkins();
  delete cur[slot];
  writeLocalSkins(cur);
  return cur;
}

export function resetAllSkins(): SkinStoreMap {
  const empty: SkinStoreMap = {};
  writeLocalSkins(empty);
  return empty;
}

/**
 * Pure helper computing target canvas dimensions keeping aspect ratio <= maxDim.
 */
export function fitSkinDimensions(
  srcWidth: number,
  srcHeight: number,
  maxDim = MAX_SKIN_DIMENSION
): { width: number; height: number } {
  const w = Math.max(1, Math.round(srcWidth));
  const h = Math.max(1, Math.round(srcHeight));
  const scale = Math.min(1, maxDim / Math.max(w, h));
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

/**
 * Compresses any uploaded image File into a <=256px WebP/PNG dataURL so
 * localStorage quota never overflows.
 */
export function compressImageFile(file: File, maxDim = MAX_SKIN_DIMENSION): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片格式不支持'));
      img.onload = () => {
        try {
          const { width, height } = fitSkinDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxDim);
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('无法创建画布'));
            return;
          }
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const webp = canvas.toDataURL('image/webp', 0.84);
          if (webp.startsWith('data:image/webp')) {
            resolve(webp);
          } else {
            resolve(canvas.toDataURL('image/png'));
          }
        } catch (err) {
          reject(err instanceof Error ? err : new Error('图片压缩失败'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Gracefully checks ./skins/manifest.json on private builds without errors.
 */
export async function loadSkinManifest(): Promise<SkinStoreMap> {
  if (manifestLoaded || typeof fetch !== 'function') return manifestCache;
  manifestLoaded = true;
  try {
    const res = await fetch('./skins/manifest.json', { cache: 'no-cache' });
    if (!res.ok) return manifestCache;
    const data = (await res.json()) as { slots?: Record<string, string> };
    const slots = data?.slots || (data as Record<string, string>);
    if (slots && typeof slots === 'object') {
      for (const slot of ['hero', 'runner', 'target'] as SkinSlot[]) {
        const val = slots[slot];
        if (typeof val === 'string' && (val.startsWith('data:image/') || val.startsWith('./') || val.startsWith('/'))) {
          manifestCache[slot] = val;
        }
      }
    }
  } catch {
    // silently ignore missing manifest
  }
  return manifestCache;
}

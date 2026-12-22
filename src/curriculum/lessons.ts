import { LESSON_BLUEPRINTS, UNITS } from './data.ts';
import type { Unit } from '../types/index.ts';

export interface LessonBlueprint {
  title?: string;
  principle?: string;
  visual?: string;
  keyFormula?: string;
  steps?: string[];
  method?: string[];
  pitfall?: string;
  demo?: string;
  [key: string]: unknown;
}

export const BLUEPRINTS = LESSON_BLUEPRINTS as unknown as Record<string, LessonBlueprint>;

export function getLessonBlueprint(unitId: string | null | undefined): LessonBlueprint | null {
  if (!unitId) return null;
  return BLUEPRINTS[unitId] ?? null;
}

export function getUnitById(unitId: string | null | undefined): Unit | null {
  if (!unitId) return null;
  return (UNITS as unknown as Unit[]).find((u) => u.id === unitId) ?? null;
}

export { LESSON_BLUEPRINTS };

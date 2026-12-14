import { colors } from '@/shared/theme';

export interface ProjectColor {
  fg: string;
  bg: string;
}

/** Paleta de iconos de proyecto: cada proyecto conserva siempre el mismo color. */
const PROJECT_COLORS: readonly ProjectColor[] = [
  { fg: colors.primary, bg: colors.primarySoft },
  { fg: colors.accent, bg: colors.accentSoft },
  { fg: colors.info, bg: colors.infoSoft },
  { fg: colors.warning, bg: colors.warningSoft },
  { fg: colors.danger, bg: colors.dangerSoft },
];

/** Color estable derivado del id (hash simple), para reconocer el proyecto de un vistazo. */
export function getProjectColor(projectId: string): ProjectColor {
  let hash = 0;
  for (let index = 0; index < projectId.length; index += 1) {
    hash = (hash * 31 + projectId.charCodeAt(index)) >>> 0;
  }
  return PROJECT_COLORS[hash % PROJECT_COLORS.length];
}

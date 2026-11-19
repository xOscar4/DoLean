import { CheckCircle2, CircleAlert, Clock } from 'lucide-react-native';
import { ActivityIndicator } from 'react-native';

import { Badge, type BadgeTone } from '@/shared/ui';
import { colors } from '@/shared/theme';

import type { ProcessingStatus } from '../model/types';

const statusConfig: Record<
  ProcessingStatus,
  { label: string; tone: BadgeTone }
> = {
  pending: { label: 'En cola', tone: 'neutral' },
  processing: { label: 'Procesando', tone: 'accent' },
  completed: { label: 'Completado', tone: 'success' },
  failed: { label: 'Fallido', tone: 'danger' },
};

interface AnalysisStatusBadgeProps {
  status: ProcessingStatus;
}

export function AnalysisStatusBadge({ status }: AnalysisStatusBadgeProps) {
  const config = statusConfig[status];

  const icon =
    status === 'processing' ? (
      <ActivityIndicator color={colors.accent} size={11} />
    ) : status === 'completed' ? (
      <CheckCircle2 color={colors.success} size={12} />
    ) : status === 'failed' ? (
      <CircleAlert color={colors.danger} size={12} />
    ) : (
      <Clock color={colors.textMuted} size={12} />
    );

  return <Badge icon={icon} label={config.label} tone={config.tone} />;
}

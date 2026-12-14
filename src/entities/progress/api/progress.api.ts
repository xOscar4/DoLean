import { apiClient } from '@/shared/api';
import { endpoints } from '@/shared/config';

import type { Progress, ProgressParams, ProgressResponseDto } from '../model/types';

function mapProgress(dto: ProgressResponseDto): Progress {
  const { summary } = dto;

  return {
    summary: {
      recordings: summary.recordings,
      averageScore: summary.average_score,
      bestScore: summary.best_score,
      latestScore: summary.latest_score,
      firstScore: summary.first_score,
      improvement: summary.improvement,
      averageMeanAbsCents: summary.average_mean_abs_cents,
      trend: summary.trend,
    },
    weekly: Array.isArray(dto.weekly)
      ? dto.weekly.map((week) => ({
          weekStart: week.week_start,
          recordings: week.recordings,
          averageScore: week.average_score,
          bestScore: week.best_score,
        }))
      : [],
    items: Array.isArray(dto.items)
      ? dto.items.map((item) => ({
          analysisId: item.analysis_id,
          audioFileId: item.audio_file_id,
          audioFilename: item.audio_filename,
          projectId: item.project_id,
          projectName: item.project_name,
          analyzedAt: item.analyzed_at,
          durationSeconds: item.duration_seconds,
          tuningScore: item.tuning_score,
          scoreLabel: item.score_label,
          meanAbsCents: item.mean_abs_cents,
          inTuneRatio: item.in_tune_ratio,
        }))
      : [],
  };
}

/** `GET /users/me/progress`: puntuaciones de afinación a lo largo del tiempo. */
export async function fetchProgress(
  params: ProgressParams = {},
  signal?: AbortSignal,
): Promise<Progress> {
  const { data } = await apiClient.get<ProgressResponseDto>(endpoints.users.progress, {
    signal,
    params: {
      limit: 200,
      ...(params.days ? { days: params.days } : {}),
      ...(params.projectId ? { project_id: params.projectId } : {}),
    },
  });

  return mapProgress(data);
}

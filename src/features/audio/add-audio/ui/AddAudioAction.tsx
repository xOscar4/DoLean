import { Plus } from 'lucide-react-native';
import { useState } from 'react';

import type { AnalysisStart, AudioFile } from '@/entities/audio';
import { colors } from '@/shared/theme';
import { Button, type ButtonSize, type ButtonVariant } from '@/shared/ui';

import { AddAudioSheet } from './AddAudioSheet';

interface AddAudioActionProps {
  projectId: string;
  label?: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  onCreated?: (analysis: AnalysisStart, audioFile: AudioFile) => void;
}

export function AddAudioAction({
  projectId,
  label = 'Añadir grabación',
  size = 'md',
  variant = 'primary',
  fullWidth = false,
  onCreated,
}: AddAudioActionProps) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Button
        fullWidth={fullWidth}
        icon={
          <Plus
            color={
              variant === 'primary'
                ? colors.onPrimary
                : variant === 'secondary'
                  ? colors.text
                  : colors.white
            }
            size={18}
          />
        }
        label={label}
        onPress={() => setVisible(true)}
        size={size}
        variant={variant}
      />

      <AddAudioSheet
        onClose={() => setVisible(false)}
        onCreated={onCreated}
        projectId={projectId}
        visible={visible}
      />
    </>
  );
}

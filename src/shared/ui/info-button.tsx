import { Info } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors } from '@/shared/theme';

import { SheetModal } from './modal';
import { AppText } from './text';

interface InfoButtonProps {
  /** Título de la ventana y nombre del botón para lectores de pantalla. */
  title: string;
  /** Párrafos de la explicación. */
  paragraphs: readonly string[];
}

/**
 * Botón ⓘ que abre una explicación detallada en una ventana: deja la pantalla limpia
 * sin esconder la información técnica a quien la quiera leer.
 */
export function InfoButton({ title, paragraphs }: InfoButtonProps) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Pressable
        accessibilityHint="Abre una explicación"
        accessibilityLabel={title}
        accessibilityRole="button"
        hitSlop={10}
        onPress={() => setVisible(true)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Info color={colors.textSecondary} size={18} />
      </Pressable>

      <SheetModal onClose={() => setVisible(false)} title={title} visible={visible}>
        {paragraphs.map((paragraph) => (
          <AppText color={colors.textSecondary} key={paragraph} variant="body">
            {paragraph}
          </AppText>
        ))}
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: 16,
    borderWidth: 1,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  pressed: {
    opacity: 0.7,
  },
});

import LottieView from 'lottie-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/**
 * Animaciones Lottie de DoLean (creadas con LottieFiles Creator, en la paleta del logo).
 * Están empaquetadas con la app, así que no dependen de internet.
 */
const SOURCES = {
  /** Ecualizador en bucle: análisis o corrección en curso. */
  processing: require('../../../assets/animations/processing.json'),
  /** Check con chispas, una sola vez: corrección terminada. */
  success: require('../../../assets/animations/success.json'),
  /** Nota musical flotando en bucle: estados vacíos. */
  empty: require('../../../assets/animations/empty.json'),
  /** Logo (clave de sol, pentagrama y onda) en bucle: inicio de sesión y registro. */
  logo: require('../../../assets/animations/logo.json'),
} as const;

export type LottieName = keyof typeof SOURCES;

/** Animaciones que se reproducen una sola vez; el resto, en bucle. */
const PLAY_ONCE: readonly LottieName[] = ['success'];

interface LottieAnimationProps {
  name: LottieName;
  /** Lado del cuadrado; usa width/height para otras proporciones. */
  size?: number;
  width?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export function LottieAnimation({ name, size = 120, width, height, style }: LottieAnimationProps) {
  // Con "reducir movimiento" activado se muestra un fotograma fijo (el final, en las de una vez).
  const reduceMotion = useReducedMotion();
  const once = PLAY_ONCE.includes(name);

  return (
    // Decorativa: oculta para los lectores de pantalla (el texto de al lado ya informa).
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ height: height ?? size, width: width ?? size }, style]}
    >
      <LottieView
        autoPlay={!reduceMotion}
        loop={!once}
        progress={reduceMotion ? (once ? 1 : 0) : undefined}
        resizeMode="contain"
        source={SOURCES[name]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

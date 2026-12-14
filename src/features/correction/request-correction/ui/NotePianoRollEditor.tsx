import { Minus, Pause, Play, Plus, X, ZoomIn, ZoomOut } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import Svg, {
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { getDeviationTone, midiToNoteName, type NoteSegment } from '@/entities/audio';
import { formatCents } from '@/shared/lib';
import { colors, radii, spacing } from '@/shared/theme';
import { AppText, Button } from '@/shared/ui';

import {
  adjustSelection,
  buildDefaultSelection,
  clampMidi,
  countSelected,
  MAX_CORRECTION_EDITS,
  MAX_TARGET_MIDI,
  MIN_TARGET_MIDI,
  toggleNote,
  type CorrectionSelection,
} from '../model/build-edits';

/**
 * Reproducción de la grabación original, controlada desde la página. El editor no
 * importa el reproductor (otra feature del mismo nivel en FSD): solo recibe el estado
 * y las acciones.
 */
export interface PianoRollPlayback {
  isPlaying: boolean;
  isLoading: boolean;
  /** Posición actual en segundos. */
  currentTime: number;
  /** Duración del audio en segundos (0 si aún no se conoce). */
  duration: number;
  error: string | null;
  onToggle: () => void;
  onPlayFrom: (seconds: number) => void;
}

interface NotePianoRollEditorProps {
  /** Notas corregibles (con tono detectado), ya ordenadas. */
  notes: NoteSegment[];
  selection: CorrectionSelection;
  onSelectionChange: (selection: CorrectionSelection) => void;
  /** Avisa cuando el dedo está sobre una nota, para bloquear el scroll vertical de la pantalla. */
  onInteractionChange?: (active: boolean) => void;
  /** Si se pasa, se muestra el botón de reproducir y el cabezal sobre las notas. */
  playback?: PianoRollPlayback;
  disabled?: boolean;
}

/** Píxeles por segundo de cada nivel de zoom. */
const ZOOM_LEVELS = [30, 60, 120, 240] as const;
const KEYS_WIDTH = 42;
const AXIS_HEIGHT = 18;
const MARGIN_ROWS = 3;
const MIN_ROWS = 15;
const DEFAULT_ROW_HEIGHT = 22;
const MAX_GRID_HEIGHT = 460;
const MIN_ROW_HEIGHT = 13;
/** Ancho mínimo de una barra para escribir el nombre de la nota dentro. */
const LABEL_MIN_WIDTH = 30;
const WHITE_KEY = colors.pianoWhiteKey;
const BLACK_KEY = colors.pianoBlackKey;
/** Margen táctil alrededor de cada barra: las notas cortas son estrechas para un dedo. */
const HIT_SLOP_X = 10;
const BLACK_KEYS = new Set([1, 3, 6, 8, 10]);
/** Coincide con el `updateInterval` del reproductor: el cabezal se anima entre dos lecturas. */
const PLAYHEAD_TICK_MS = 250;
/** Al mantener pulsada una nota se empieza un poco antes para oírla en contexto. */
const PREROLL_SECONDS = 0.3;

interface DragState {
  noteId: string;
  baseTarget: number;
  target: number;
}

function toneColor(note: NoteSegment): string {
  const tone = getDeviationTone(note.deviationCents);

  if (tone === 'success') {
    return colors.success;
  }

  if (tone === 'warning') {
    return colors.warning;
  }

  if (tone === 'danger') {
    return colors.danger;
  }

  return colors.textMuted;
}

export function NotePianoRollEditor({
  notes,
  selection,
  onSelectionChange,
  onInteractionChange,
  playback,
  disabled = false,
}: NotePianoRollEditorProps) {
  const [zoomIndex, setZoomIndex] = useState(1);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const { height: windowHeight } = useWindowDimensions();
  // En horizontal la pantalla es baja: la rejilla no pasa de la mitad del alto visible.
  const maxGridHeight = Math.min(MAX_GRID_HEIGHT, Math.max(200, windowHeight * 0.5));

  // Los callbacks de los gestos leen siempre el último estado a través de refs.
  const selectionRef = useRef(selection);
  selectionRef.current = selection;
  const dragRef = useRef<DragState | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const scrollXRef = useRef(0);

  const selectedCount = countSelected(selection);
  const atLimit = selectedCount >= MAX_CORRECTION_EDITS;
  const pxPerSecond = ZOOM_LEVELS[zoomIndex];

  // --- Geometría: rango MIDI visible (notas detectadas y objetivos actuales) ---
  const pitches = notes.map((note) => note.detectedMidi ?? 0);
  Object.values(selection).forEach((target) => pitches.push(target));
  const lowest = Math.floor(Math.min(...pitches)) - MARGIN_ROWS;
  const highest = Math.ceil(Math.max(...pitches)) + MARGIN_ROWS;
  const extraRows = Math.max(0, MIN_ROWS - (highest - lowest + 1));
  const minMidi = Math.max(MIN_TARGET_MIDI, lowest - Math.floor(extraRows / 2));
  const maxMidi = Math.min(MAX_TARGET_MIDI, highest + Math.ceil(extraRows / 2));
  const rowCount = maxMidi - minMidi + 1;
  const rowHeight = Math.max(
    MIN_ROW_HEIGHT,
    Math.min(DEFAULT_ROW_HEIGHT, maxGridHeight / rowCount),
  );
  const gridHeight = rowCount * rowHeight;
  const totalHeight = gridHeight + AXIS_HEIGHT;

  const duration = Math.max(0.5, playback?.duration ?? 0, ...notes.map((note) => note.endTime));
  const contentWidth = Math.max(viewportWidth, Math.ceil(duration * pxPerSecond) + 16);

  const xFor = (time: number) => 8 + time * pxPerSecond;
  /** Centro vertical de un valor MIDI (admite decimales: la altura detectada no es entera). */
  const yFor = (midi: number) => (maxMidi - midi + 0.5) * rowHeight;
  const barHeight = Math.max(8, rowHeight - 3);
  const radius = barHeight / 2;

  // --- Cabezal de reproducción ---
  const isPlaying = playback?.isPlaying ?? false;
  const currentTime = playback?.currentTime ?? 0;
  const showPlayhead = playback !== undefined && (isPlaying || currentTime > 0);
  const playheadX = xFor(currentTime);
  const playheadShared = useSharedValue(playheadX);

  useEffect(() => {
    // Mientras suena, se anima linealmente hasta la siguiente lectura para que la línea
    // avance de forma continua y no a saltos de 250 ms.
    playheadShared.value = isPlaying
      ? withTiming(playheadX, { duration: PLAYHEAD_TICK_MS, easing: Easing.linear })
      : playheadX;
  }, [isPlaying, playheadShared, playheadX]);

  const playheadStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: playheadShared.value }],
  }));

  // Desplazamiento automático: si el cabezal sale de la zona visible, se recoloca.
  useEffect(() => {
    if (!isPlaying || viewportWidth <= 0) {
      return;
    }

    const left = scrollXRef.current;
    if (playheadX < left || playheadX > left + viewportWidth * 0.85) {
      scrollRef.current?.scrollTo({ x: Math.max(0, playheadX - viewportWidth * 0.2), animated: true });
    }
  }, [isPlaying, playheadX, viewportWidth]);

  const targetOf = (note: NoteSegment): number | undefined =>
    drag?.noteId === note.id ? drag.target : selection[note.id];

  // --- Detección de la nota bajo el dedo ---
  const hitTest = (x: number, y: number): NoteSegment | null => {
    let best: NoteSegment | null = null;
    let bestDistance = Math.max(rowHeight * 1.5, 22);

    for (const note of notes) {
      if (x < xFor(note.startTime) - HIT_SLOP_X || x > xFor(note.endTime) + HIT_SLOP_X) {
        continue;
      }

      // Se acepta el toque cerca de la barra objetivo o del fantasma de la altura detectada.
      const candidates = [note.detectedMidi ?? 0];
      const target = selectionRef.current[note.id];
      if (target !== undefined) {
        candidates.push(target);
      }

      for (const midi of candidates) {
        const distance = Math.abs(y - yFor(midi));
        if (distance < bestDistance) {
          bestDistance = distance;
          best = note;
        }
      }
    }

    return best;
  };

  const endInteraction = () => {
    dragRef.current = null;
    setDrag(null);
    onInteractionChange?.(false);
  };

  // Arrastre vertical: cambia el semitono objetivo. Un gesto horizontal falla y
  // deja que el ScrollView desplace el tiempo.
  const pan = Gesture.Pan()
    .runOnJS(true)
    .enabled(!disabled)
    .activeOffsetY([-6, 6])
    .failOffsetX([-12, 12])
    .onBegin((event) => {
      const note = hitTest(event.x, event.y);
      if (!note) {
        return;
      }

      const current = selectionRef.current[note.id];
      if (current === undefined && atLimit) {
        return;
      }

      const base = current ?? clampMidi(note.detectedMidi ?? 0);
      dragRef.current = { noteId: note.id, baseTarget: base, target: base };
      onInteractionChange?.(true);
    })
    .onStart(() => {
      if (dragRef.current) {
        setDrag(dragRef.current);
        setFocusedId(dragRef.current.noteId);
      }
    })
    .onUpdate((event) => {
      const current = dragRef.current;
      if (!current) {
        return;
      }

      const steps = Math.round(-event.translationY / rowHeight);
      const target = Math.min(maxMidi, Math.max(minMidi, clampMidi(current.baseTarget + steps)));

      // Solo se re-renderiza al cambiar de semitono, no en cada píxel.
      if (target !== current.target) {
        dragRef.current = { ...current, target };
        setDrag(dragRef.current);
      }
    })
    .onEnd((_event, success) => {
      const current = dragRef.current;
      if (success && current) {
        onSelectionChange({ ...selectionRef.current, [current.noteId]: current.target });
      }
    })
    .onFinalize(endInteraction);

  // Toque: selecciona o deselecciona la nota.
  const tap = Gesture.Tap()
    .runOnJS(true)
    .enabled(!disabled)
    .maxDuration(300)
    .onEnd((event, success) => {
      if (!success) {
        return;
      }

      const note = hitTest(event.x, event.y);
      if (!note) {
        return;
      }

      const wasSelected = note.id in selectionRef.current;
      onSelectionChange(toggleNote(selectionRef.current, note));
      setFocusedId(wasSelected ? null : note.id);
    });

  // Mantener pulsada una nota: reproduce la grabación original desde esa nota.
  const longPress = Gesture.LongPress()
    .runOnJS(true)
    .enabled(playback !== undefined)
    .minDuration(400)
    .onStart((event) => {
      const note = hitTest(event.x, event.y);
      if (note && playback) {
        playback.onPlayFrom(Math.max(0, note.startTime - PREROLL_SECONDS));
      }
    });

  const gesture = Gesture.Race(pan, longPress, tap);

  // --- Rejilla ---
  const rows: number[] = [];
  for (let midi = maxMidi; midi >= minMidi; midi -= 1) {
    rows.push(midi);
  }

  const secondStep = pxPerSecond >= 120 ? 1 : pxPerSecond >= 60 ? 2 : 5;
  const seconds: number[] = [];
  for (let second = 0; second <= duration; second += secondStep) {
    seconds.push(second);
  }

  const focusedNote = notes.find((note) => note.id === focusedId) ?? null;
  const focusedTarget = focusedNote ? targetOf(focusedNote) : undefined;
  const dragNote = drag ? (notes.find((note) => note.id === drag.noteId) ?? null) : null;
  /** Semitono que se está editando: se resalta en el teclado y en la rejilla. */
  const activeMidi = drag ? drag.target : focusedTarget;

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        {playback ? (
          <Button
            accessibilityLabel={
              playback.isPlaying
                ? 'Pausar la grabación original'
                : playback.isLoading
                  ? 'Cancelar la carga de la grabación'
                  : 'Reproducir la grabación original'
            }
            icon={
              playback.isLoading ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : playback.isPlaying ? (
                <Pause color={colors.onPrimary} size={16} />
              ) : (
                <Play color={colors.onPrimary} size={16} />
              )
            }
            onPress={playback.onToggle}
            size="sm"
          />
        ) : null}
        <AppText
          accessibilityLabel={`${selectedCount} de ${MAX_CORRECTION_EDITS} notas seleccionadas`}
          color={atLimit ? colors.warning : colors.textSecondary}
          style={styles.flex}
          variant="bodyStrong"
        >
          {selectedCount} de {MAX_CORRECTION_EDITS}
        </AppText>
        <Button
          accessibilityLabel="Alejar la línea de tiempo"
          disabled={zoomIndex === 0}
          icon={<ZoomOut color={colors.text} size={16} />}
          onPress={() => setZoomIndex((index) => Math.max(0, index - 1))}
          size="sm"
          variant="secondary"
        />
        <Button
          accessibilityLabel="Acercar la línea de tiempo"
          disabled={zoomIndex === ZOOM_LEVELS.length - 1}
          icon={<ZoomIn color={colors.text} size={16} />}
          onPress={() => setZoomIndex((index) => Math.min(ZOOM_LEVELS.length - 1, index + 1))}
          size="sm"
          variant="secondary"
        />
      </View>

      <View style={styles.toolbarActions}>
        <Button
          disabled={disabled}
          label="Seleccionar desafinadas"
          onPress={() => onSelectionChange(buildDefaultSelection(notes))}
          size="sm"
          variant="secondary"
        />
        <Button
          disabled={disabled || selectedCount === 0}
          label="Quitar selección"
          onPress={() => {
            onSelectionChange({});
            setFocusedId(null);
          }}
          size="sm"
          variant="ghost"
        />
      </View>

      <View
        accessibilityHint="Toca una nota para seleccionarla y arrástrala hacia arriba o abajo para cambiar su semitono objetivo. La vista Lista ofrece los mismos controles con botones."
        accessibilityLabel={`Editor piano roll con ${notes.length} notas`}
        style={[styles.roll, { height: totalHeight }]}
      >
        {/* Teclado fijo a la izquierda */}
        <Svg height={totalHeight} width={KEYS_WIDTH}>
          {rows.map((midi) => {
            const top = (maxMidi - midi) * rowHeight;
            const isBlack = BLACK_KEYS.has(((midi % 12) + 12) % 12);
            const isC = ((midi % 12) + 12) % 12 === 0;
            const isActive = midi === activeMidi;
            const labelColor = isActive
              ? colors.onPrimary
              : isBlack
                ? colors.textFaint
                : BLACK_KEY;

            // Teclas como las de un piano: blancas a lo ancho, negras más cortas encima.
            return (
              <G key={midi}>
                <Rect
                  fill={isActive ? colors.primary : WHITE_KEY}
                  height={rowHeight}
                  stroke={BLACK_KEY}
                  strokeWidth={0.5}
                  width={KEYS_WIDTH}
                  y={top}
                />
                {isBlack && !isActive ? (
                  <Rect
                    fill={BLACK_KEY}
                    height={rowHeight}
                    rx={2}
                    width={KEYS_WIDTH * 0.62}
                    y={top}
                  />
                ) : null}
                {isC || isActive || rowHeight >= 18 ? (
                  <SvgText
                    fill={labelColor}
                    fontSize={isC || isActive ? 9 : 8}
                    fontWeight={isC || isActive ? '700' : '400'}
                    textAnchor="end"
                    x={KEYS_WIDTH - 4}
                    y={top + rowHeight / 2 + 3}
                  >
                    {midiToNoteName(midi)}
                  </SvgText>
                ) : null}
              </G>
            );
          })}
        </Svg>

        <ScrollView
          horizontal
          onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
          onScroll={(event) => {
            scrollXRef.current = event.nativeEvent.contentOffset.x;
          }}
          ref={scrollRef}
          scrollEventThrottle={32}
          showsHorizontalScrollIndicator
          style={styles.flex}
        >
          <GestureDetector gesture={gesture}>
            <View style={{ height: totalHeight, width: contentWidth }}>
              <Svg height={totalHeight} width={contentWidth}>
                <Defs>
                  <LinearGradient id="pr-target" x1="0" x2="0" y1="0" y2="1">
                    <Stop offset="0" stopColor="#C49BFF" />
                    <Stop offset="1" stopColor={colors.primaryStrong} />
                  </LinearGradient>
                  <LinearGradient id="pr-target-active" x1="0" x2="0" y1="0" y2="1">
                    <Stop offset="0" stopColor="#E0CCFF" />
                    <Stop offset="1" stopColor={colors.primary} />
                  </LinearGradient>
                </Defs>

                {activeMidi !== undefined && activeMidi >= minMidi && activeMidi <= maxMidi ? (
                  <Rect
                    fill={colors.primarySoft}
                    height={rowHeight}
                    width={contentWidth}
                    y={(maxMidi - activeMidi) * rowHeight}
                  />
                ) : null}

                {rows.map((midi) => {
                  const top = (maxMidi - midi) * rowHeight;
                  const pitchClass = ((midi % 12) + 12) % 12;

                  return (
                    <G key={midi}>
                      {BLACK_KEYS.has(pitchClass) ? (
                        <Rect
                          fill={colors.surfaceMuted}
                          height={rowHeight}
                          width={contentWidth}
                          y={top}
                        />
                      ) : null}
                      <Line
                        stroke={pitchClass === 0 ? colors.borderStrong : colors.border}
                        strokeWidth={pitchClass === 0 ? 1 : 0.5}
                        x1={0}
                        x2={contentWidth}
                        y1={top + rowHeight}
                        y2={top + rowHeight}
                      />
                    </G>
                  );
                })}

                {seconds.map((second) => (
                  <G key={second}>
                    <Line
                      stroke={colors.border}
                      strokeWidth={0.5}
                      x1={xFor(second)}
                      x2={xFor(second)}
                      y1={0}
                      y2={gridHeight}
                    />
                    <SvgText
                      fill={colors.textFaint}
                      fontSize={9}
                      textAnchor="middle"
                      x={xFor(second)}
                      y={gridHeight + 13}
                    >
                      {`${second}s`}
                    </SvgText>
                  </G>
                ))}

                {notes.map((note) => {
                  const startX = xFor(note.startTime);
                  const width = Math.max(8, xFor(note.endTime) - startX);
                  const centerX = startX + width / 2;
                  const detectedY = yFor(note.detectedMidi ?? 0);
                  const target = targetOf(note);
                  const isSelected = target !== undefined;
                  const isDragging = note.id === drag?.noteId;
                  const isSounding =
                    isPlaying && currentTime >= note.startTime && currentTime < note.endTime;
                  const isFocused = note.id === focusedId || isDragging || isSounding;
                  const tone = toneColor(note);
                  const showLabel = width >= LABEL_MIN_WIDTH && barHeight >= 11;
                  const labelSize = Math.min(10, barHeight - 3);

                  if (!isSelected) {
                    // Nota sin corregir: cápsula translúcida del color de su desviación.
                    return (
                      <G key={note.id}>
                        <Rect
                          fill={tone}
                          fillOpacity={isSounding ? 0.6 : 0.22}
                          height={barHeight}
                          rx={radius}
                          stroke={isSounding ? colors.white : tone}
                          strokeWidth={isSounding ? 2 : 1.2}
                          width={width}
                          x={startX}
                          y={detectedY - barHeight / 2}
                        />
                        {showLabel ? (
                          <SvgText
                            fill={tone}
                            fontSize={labelSize}
                            fontWeight="600"
                            textAnchor="middle"
                            x={centerX}
                            y={detectedY + labelSize / 2 - 1}
                          >
                            {midiToNoteName(Math.round(note.detectedMidi ?? 0))}
                          </SvgText>
                        ) : null}
                      </G>
                    );
                  }

                  const targetY = yFor(target);
                  const shift = targetY - detectedY;
                  const arrowDir = shift < 0 ? -1 : 1;
                  const hasShift = Math.abs(shift) > barHeight / 2 + 4;
                  const tipY = targetY - (arrowDir * barHeight) / 2;

                  return (
                    <G key={note.id}>
                      {/* Fantasma: altura detectada real (con sus cents) */}
                      <Rect
                        fill={colors.textMuted}
                        fillOpacity={0.08}
                        height={barHeight}
                        rx={radius}
                        stroke={colors.textMuted}
                        strokeDasharray="3 2"
                        strokeWidth={1}
                        width={width}
                        x={startX}
                        y={detectedY - barHeight / 2}
                      />

                      {/* Flecha desde la altura detectada hasta el objetivo */}
                      {hasShift ? (
                        <>
                          <Line
                            stroke={colors.primary}
                            strokeDasharray="2 2"
                            strokeWidth={1.2}
                            x1={centerX}
                            x2={centerX}
                            y1={detectedY}
                            y2={tipY - arrowDir * 4}
                          />
                          <Path
                            d={`M ${centerX - 4} ${tipY - arrowDir * 5} L ${centerX + 4} ${tipY - arrowDir * 5} L ${centerX} ${tipY} Z`}
                            fill={colors.primary}
                          />
                        </>
                      ) : null}

                      {/* Halo de la nota que se está editando */}
                      {isFocused ? (
                        <Rect
                          fill={colors.primary}
                          fillOpacity={isDragging ? 0.35 : 0.22}
                          height={barHeight + 8}
                          rx={radius + 4}
                          width={width + 8}
                          x={startX - 4}
                          y={targetY - barHeight / 2 - 4}
                        />
                      ) : null}

                      {/* Objetivo: semitono al que se corregirá la nota */}
                      <Rect
                        fill={isFocused ? 'url(#pr-target-active)' : 'url(#pr-target)'}
                        height={barHeight}
                        rx={radius}
                        stroke={isFocused ? colors.white : colors.primaryStrong}
                        strokeWidth={isFocused ? 1.5 : 1}
                        width={width}
                        x={startX}
                        y={targetY - barHeight / 2}
                      />
                      {/* Brillo superior: da volumen a la cápsula */}
                      <Rect
                        fill={colors.white}
                        fillOpacity={0.25}
                        height={Math.max(2, barHeight * 0.3)}
                        rx={radius / 2}
                        width={Math.max(0, width - radius * 2)}
                        x={startX + radius}
                        y={targetY - barHeight / 2 + 1.5}
                      />
                      {showLabel ? (
                        <SvgText
                          fill={colors.onPrimary}
                          fontSize={labelSize}
                          fontWeight="700"
                          textAnchor="middle"
                          x={centerX}
                          y={targetY + labelSize / 2 - 1}
                        >
                          {midiToNoteName(target)}
                        </SvgText>
                      ) : null}
                    </G>
                  );
                })}

                {dragNote && drag
                  ? (() => {
                      // Burbuja flotante con el cambio en vivo: nota, objetivo y cents que se moverá.
                      const shiftCents = Math.round(
                        (drag.target - (dragNote.detectedMidi ?? drag.target)) * 100,
                      );
                      const label = `${midiToNoteName(Math.round(dragNote.detectedMidi ?? 0))} → ${midiToNoteName(drag.target)}  ${formatCents(shiftCents)}`;
                      const bubbleWidth = label.length * 6.4 + 16;
                      const bubbleHeight = 22;
                      const centerX =
                        (xFor(dragNote.startTime) + xFor(dragNote.endTime)) / 2;
                      const bubbleX = Math.min(
                        Math.max(2, centerX - bubbleWidth / 2),
                        contentWidth - bubbleWidth - 2,
                      );
                      const above = yFor(drag.target) - barHeight / 2 - bubbleHeight - 8;
                      const bubbleY =
                        above >= 2 ? above : yFor(drag.target) + barHeight / 2 + 8;

                      return (
                        <G>
                          <Rect
                            fill={colors.text}
                            height={bubbleHeight}
                            rx={bubbleHeight / 2}
                            width={bubbleWidth}
                            x={bubbleX}
                            y={bubbleY}
                          />
                          <SvgText
                            fill={colors.onPrimary}
                            fontSize={11}
                            fontWeight="700"
                            textAnchor="middle"
                            x={bubbleX + bubbleWidth / 2}
                            y={bubbleY + 15}
                          >
                            {label}
                          </SvgText>
                        </G>
                      );
                    })()
                  : null}
              </Svg>
              {showPlayhead ? (
                <Animated.View
                  pointerEvents="none"
                  style={[styles.playhead, { height: gridHeight }, playheadStyle]}
                >
                  <View style={styles.playheadKnob} />
                </Animated.View>
              ) : null}
            </View>
          </GestureDetector>
        </ScrollView>
      </View>

      <View style={styles.legend}>
        <View style={[styles.legendSwatch, styles.legendFree]} />
        <AppText color={colors.textMuted} variant="caption">
          Sin corregir
        </AppText>
        <View style={[styles.legendSwatch, styles.legendGhost]} />
        <AppText color={colors.textMuted} variant="caption">
          Detectada
        </AppText>
        <View style={[styles.legendSwatch, { backgroundColor: colors.primary }]} />
        <AppText color={colors.textMuted} variant="caption">
          Objetivo
        </AppText>
      </View>

      {playback?.error ? (
        <AppText color={colors.danger} variant="caption">
          No se pudo reproducir la grabación. {playback.error}
        </AppText>
      ) : null}

      {focusedNote && focusedTarget !== undefined ? (
        <View style={styles.focusPanel}>
          <View style={styles.flex}>
            <AppText variant="mono">
              {midiToNoteName(Math.round(focusedNote.detectedMidi ?? 0))} →{' '}
              <AppText color={colors.primary} variant="mono">
                {midiToNoteName(focusedTarget)}
              </AppText>
            </AppText>
            <AppText color={colors.textMuted} variant="caption">
              {focusedNote.startTime.toFixed(2)} s – {focusedNote.endTime.toFixed(2)} s ·{' '}
              {formatCents(focusedNote.deviationCents)}
            </AppText>
          </View>
          <Button
            accessibilityLabel="Bajar un semitono el objetivo"
            disabled={disabled || focusedTarget <= MIN_TARGET_MIDI}
            icon={<Minus color={colors.text} size={16} />}
            onPress={() => onSelectionChange(adjustSelection(selection, focusedNote.id, -1))}
            size="sm"
            variant="secondary"
          />
          <Button
            accessibilityLabel="Subir un semitono el objetivo"
            disabled={disabled || focusedTarget >= MAX_TARGET_MIDI}
            icon={<Plus color={colors.text} size={16} />}
            onPress={() => onSelectionChange(adjustSelection(selection, focusedNote.id, 1))}
            size="sm"
            variant="secondary"
          />
          <Button
            accessibilityLabel="Quitar esta nota de la corrección"
            disabled={disabled}
            icon={<X color={colors.text} size={16} />}
            onPress={() => {
              onSelectionChange(toggleNote(selection, focusedNote));
              setFocusedId(null);
            }}
            size="sm"
            variant="ghost"
          />
        </View>
      ) : (
        <AppText color={colors.textMuted} variant="caption">
          Toca una nota para seleccionarla; arrástrala arriba o abajo para cambiar el semitono
          objetivo. Desliza en horizontal para recorrer el audio
          {playback ? ' y mantén pulsada una nota para escucharla desde ahí' : ''}.
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  toolbar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  toolbarActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  roll: {
    borderColor: colors.border,
    borderRadius: radii.sm,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  legend: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  legendSwatch: {
    borderRadius: 5,
    height: 10,
    marginLeft: 4,
    width: 18,
  },
  legendFree: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
    borderWidth: 1,
  },
  legendGhost: {
    borderColor: colors.textMuted,
    borderStyle: 'dashed',
    borderWidth: 1,
  },
  playhead: {
    alignItems: 'center',
    backgroundColor: colors.white,
    left: -1,
    position: 'absolute',
    top: 0,
    width: 2,
  },
  playheadKnob: {
    backgroundColor: colors.white,
    borderRadius: 5,
    height: 10,
    marginTop: -2,
    width: 10,
  },
  focusPanel: {
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: spacing.sm,
    padding: 10,
  },
});

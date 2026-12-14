const HEADER_SIZE = 44;

function writeAscii(view: DataView, offset: number, value: string): void {
  for (let index = 0; index < value.length; index += 1) {
    view.setUint8(offset + index, value.charCodeAt(index));
  }
}

/**
 * Convierte los buffers PCM de 16 bits entregados por expo-audio en un WAV
 * mono compatible con el backend (que solo acepta WAV/MP3).
 */
export function encodePcm16Wav(
  chunks: ArrayBuffer[],
  sampleRate: number,
  channels: number,
): Uint8Array {
  const dataLength = chunks.reduce((total, chunk) => total + chunk.byteLength, 0);
  const buffer = new ArrayBuffer(HEADER_SIZE + dataLength);
  const view = new DataView(buffer);
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataLength, true);

  const output = new Uint8Array(buffer);
  let offset = HEADER_SIZE;

  chunks.forEach((chunk) => {
    output.set(new Uint8Array(chunk), offset);
    offset += chunk.byteLength;
  });

  return output;
}

/**
 * Recorta los buffers PCM a `maxBytes` como máximo. El temporizador que detiene la grabación
 * revisa cada 200 ms, así que la toma puede pasar unas décimas del límite (p. ej. 180,2 s) y la
 * validación la rechazaría. `maxBytes` debe ser múltiplo del tamaño de cada muestra.
 */
export function trimPcmChunks(chunks: ArrayBuffer[], maxBytes: number): ArrayBuffer[] {
  const trimmed: ArrayBuffer[] = [];
  let remaining = maxBytes;

  for (const chunk of chunks) {
    if (remaining <= 0) {
      break;
    }

    if (chunk.byteLength <= remaining) {
      trimmed.push(chunk);
      remaining -= chunk.byteLength;
    } else {
      trimmed.push(chunk.slice(0, remaining));
      remaining = 0;
    }
  }

  return trimmed;
}

export function getPcm16DurationSeconds(
  byteLength: number,
  sampleRate: number,
  channels: number,
): number {
  const bytesPerSecond = sampleRate * channels * 2;
  return bytesPerSecond > 0 ? byteLength / bytesPerSecond : 0;
}

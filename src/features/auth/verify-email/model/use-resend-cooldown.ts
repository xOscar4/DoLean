import { useCallback, useEffect, useState } from 'react';

/** Espera mínima entre reenvíos, igual a la del backend (AUTH_CODE_RESEND_COOLDOWN_SECONDS). */
export const RESEND_COOLDOWN_SECONDS = 60;

/** Cuenta atrás para el botón de reenviar el código. */
export function useResendCooldown(startActive: boolean) {
  const [secondsLeft, setSecondsLeft] = useState(startActive ? RESEND_COOLDOWN_SECONDS : 0);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const restart = useCallback(() => setSecondsLeft(RESEND_COOLDOWN_SECONDS), []);

  return { secondsLeft, canResend: secondsLeft === 0, restart };
}

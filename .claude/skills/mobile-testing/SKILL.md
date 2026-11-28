---
name: mobile-testing
description: Verificación de la app móvil DoLean (Expo SDK 57). Cubre TypeScript, lint, expo-doctor, prueba en Expo Go o emulador, navegación, autenticación, grabación y reproducción, integración con la API y manejo de errores. Úsala tras cambios en el móvil o cuando el usuario pida probar la app.
---

# Pruebas móviles

**Cuándo usarla:** después de implementar en el móvil, antes de una demo o para preparar evidencias. Registra cada resultado como ✅ ejecutado, ❌ falla o ❓ no verificable (con la razón).

## 1. Verificaciones estáticas (siempre)

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor        # tras cambios de dependencias o de app.json
```

Copia la salida real. No declares "sin errores" sin haberlos ejecutado.

## 2. Preparar la ejecución

1. El backend debe estar levantado (`docker compose up`, migraciones aplicadas y worker activo). Compruébalo con `GET <base>/health` y `/ready`.
2. Configura `EXPO_PUBLIC_API_URL` según el entorno:
   - Android Emulator: `http://10.0.2.2:8000/api/v1`.
   - iOS Simulator: `http://localhost:8000/api/v1`.
   - Dispositivo físico: `http://<IP-LAN>:8000/api/v1`.
3. Reinicia con `npx expo start -c`. Las librerías nativas nuevas requieren un *development build*, no Expo Go.

## 3. Lista de pruebas manuales (Expo Go o emulador)

| Área | Caso | Esperado |
|---|---|---|
| Navegación | Abrir la app sin sesión / con sesión | Login / dashboard (`Stack.Protected`) |
| Auth | Login con credenciales inválidas | Mensaje del backend, sin crash |
| Auth | Registro → auto-login | Dashboard |
| Auth | Token expirado (esperar 15 min o invalidarlo) | Refresh transparente y un solo `POST /auth/refresh` |
| Auth | Logout | Vuelve a login y la caché se limpia |
| Proyectos | Crear, editar, eliminar; más de 20 proyectos | Listado completo (ver hallazgo del `limit`) |
| Audio | Grabar (permiso de micrófono) → subir | WAV mono de 44.1 kHz y progreso visible |
| Audio | Elegir MP3 >3 min o >50 MB | Validación local antes de subir |
| Audio | Reproducir, compartir y eliminar | Descarga autenticada |
| Análisis | Iniciar → polling → `completed` | Notas, gráfica y piano-roll |
| Análisis | Worker apagado | Se queda en `pending` y no inventa resultados |
| Análisis | Iniciar dos veces seguidas | 409 manejado |
| Errores | Backend caído / modo avión | Mensaje de conexión y reintento |

## 4. Informe

Incluye fecha, commit (`git rev-parse --short HEAD`), dispositivo o emulador, URL base (sin tokens), tabla de resultados y evidencias (capturas o logs). Separa lo verificado de lo pendiente.

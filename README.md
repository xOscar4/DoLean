# DoLean

Aplicación móvil de DoLean construida con React Native, Expo, TypeScript y Expo Router. Esta entrega cubre los sprints **SB-000 (base del proyecto)**, **SB-001 (autenticación y sesión)**, **SB-002 (gestión de proyectos)** y **SB-003 (carga y análisis de audio)** con integración real al backend.

## Stack

- React Native 0.86 + Expo SDK 57
- TypeScript estricto
- Expo Router (rutas en `app/`)
- Feature-Sliced Design (FSD) en `src/`
- Axios con interceptores y refresh automático
- TanStack Query para estado del servidor, caché e invalidación
- Expo SecureStore para tokens
- AsyncStorage para datos no sensibles (snapshot del usuario y enlaces locales de análisis)
- React Hook Form + Zod
- React Native Reanimated + Gesture Handler
- Safe Area Context
- Lucide React Native
- Expo Linear Gradient
- Expo Audio (grabación PCM y reproducción)
- Expo Document Picker (selección de WAV/MP3)
- Expo File System (WAV temporal y caché de descargas)
- Expo Sharing (equivalente móvil de descarga/compartir)
- React Native SVG (gráficas de afinación y piano-roll)

## Requisitos

- Node.js 20+
- npm
- Expo CLI mediante `npx`
- Backend DoLean ejecutándose en el puerto `8000`
- Para dispositivo físico: el teléfono y el equipo de desarrollo en la misma red

## Configuración

```bash
npm install
```

Copia las variables de entorno de ejemplo:

```bash
copy .env.example .env
```

`EXPO_PUBLIC_API_URL` debe incluir el prefijo `/api/v1`:

| Entorno | Valor |
| --- | --- |
| Android Emulator | `http://10.0.2.2:8000/api/v1` |
| iOS Simulator / Web | `http://localhost:8000/api/v1` |
| Dispositivo físico | `http://<IP-LAN-del-equipo>:8000/api/v1` |

Si la variable no está definida, la app usa `http://10.0.2.2:8000/api/v1` en Android y `http://localhost:8000/api/v1` en el resto de plataformas.

## Ejecución

```bash
npx expo start
```

Opciones:

```bash
npx expo start --android
npx expo start --ios
npx expo start --web
```

> La app no incluye carpetas `ios/` ni `android/`; se generan con Continuous Native Generation. No las edites a mano.

## Arquitectura

Las rutas de Expo Router viven en `app/` y son adaptadores delgados. Toda la lógica de producto vive en `src/`.

```text
app/
  _layout.tsx                 # Providers + sesión + Stack.Protected
  index.tsx                   # Redirección según sesión
  +not-found.tsx
  (auth)/
    _layout.tsx
    login.tsx
    register.tsx
  (app)/
    _layout.tsx
    (tabs)/
      _layout.tsx             # AppTabs (tabs headless)
      dashboard.tsx
      projects.tsx
    projects/
      [id].tsx
    analyses/
      [id].tsx                # Resultados del análisis de afinación

src/
  app/                        # Capa app de FSD: providers, query client, estilos
  pages/                      # Pantallas completas (incluye analysis)
  widgets/                    # Composiciones reutilizables (tabs, header, shells)
  features/                   # Acciones del usuario (login, logout, CRUD, audio)
  entities/                   # Dominio y UI de usuario, proyecto y audio
  shared/                     # Tema, configuración, API, utilidades y UI base
```

### Feature-Sliced Design

- **app**: composición global (providers, tema de navegación, QueryClient).
- **pages**: pantallas de login, registro, dashboard, listado, detalle de proyecto y análisis.
- **widgets**: `AppTabs`, `AuthShell`, `PageHeader`, `BootScreen`.
- **features**: formularios de autenticación, logout, mutaciones de proyecto y flujo de audio (grabar, elegir, reproducir, compartir, subir e iniciar análisis).
- **entities**: usuario autenticado, proyecto y audio/análisis (tipos, API, hooks, tarjetas, badges y cálculos de afinación).
- **shared**: tema, entorno, endpoints, cliente Axios, sesión, utilidades y componentes base.

Cada slice expone su API pública con `index.ts`. Las dependencias solo van hacia abajo (`pages → widgets → features → entities → shared`) y no hay imports cruzados entre features ni entre slices del mismo nivel.

### Sesión y autenticación

1. El login llama a `POST /auth/login` y guarda un bundle de tokens en SecureStore:
   - `accessToken`
   - `refreshToken`
   - `expiresAt`
2. El cliente Axios agrega `Authorization: Bearer <access_token>` a cada request.
3. Ante un `401`, un solo refresh compartido (`single-flight`) llama a `POST /auth/refresh` y reintenta la request original.
4. Si el refresh falla por token inválido, se limpian tokens, se emite un evento de sesión expirada, se vacía la caché de TanStack Query y la app vuelve a login.
5. Al restaurar la sesión se refresca proactivamente si el access token está por vencer.
6. Las rutas privadas se protegen con `Stack.Protected` según el estado de autenticación.
7. Logout limpia tokens, snapshot y caché, y notifica al backend con `POST /auth/logout`.

Los tokens nunca se guardan en AsyncStorage en móvil. Solo se persiste un snapshot no sensible del usuario (correo, rol, estado) para mostrar la interfaz sin bloquear el arranque. En web, SecureStore no está disponible y se usa AsyncStorage como fallback.

### Datos y estado del servidor

- TanStack Query maneja listado, detalle y mutaciones.
- Crear, editar y eliminar invalidan el listado; editar además actualiza la caché del detalle.
- Eliminar quita la query del detalle.
- Todas las pantallas incluyen estados de carga, error y vacío; los listados tienen pull-to-refresh.

## Endpoints integrados

### Autenticación (implementada en el backend proporcionado)

| Método | Endpoint | Uso |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | Registro (`email`, `password`) |
| POST | `/api/v1/auth/login` | Login y obtención de tokens |
| POST | `/api/v1/auth/refresh` | Renovación (`refresh_token`) |
| POST | `/api/v1/auth/logout` | Revocación (`refresh_token`) |

Contrato de tokens:

```json
{
  "access_token": "...",
  "refresh_token": "...",
  "token_type": "bearer",
  "expires_in": 1800
}
```

### Proyectos (implementado en el backend)

| Método | Endpoint | Uso |
| --- | --- | --- |
| GET | `/api/v1/projects` | Listar proyectos (`limit`, `offset`) |
| POST | `/api/v1/projects` | Crear (`name`, `description`) |
| GET | `/api/v1/projects/{id}` | Obtener detalle |
| PATCH | `/api/v1/projects/{id}` | Actualizar (`name`, `description`) |
| DELETE | `/api/v1/projects/{id}` | Eliminar |

El listado del backend devuelve `{ items, total, limit, offset }`; el cliente también tolera un arreglo directo.

### Archivos de audio (implementado en el backend)

| Método | Endpoint | Uso |
| --- | --- | --- |
| POST | `/api/v1/projects/{project_id}/audio-files` | Subida multipart con campo `upload` |
| GET | `/api/v1/projects/{project_id}/audio-files` | Listar grabaciones (`limit`, `offset`) |
| GET | `/api/v1/audio-files/{id}` | Metadatos de una grabación |
| DELETE | `/api/v1/audio-files/{id}` | Eliminar grabación |
| GET | `/api/v1/audio-files/{id}/download` | Descargar el original autenticado |

Restricciones reales del backend: solo `.wav` y `.mp3`, máximo 50 MB y 3 minutos. La app valida esto antes de subir y convierte las grabaciones del micrófono a WAV mono de 44.1 kHz.

### Análisis de afinación (implementado en el backend)

| Método | Endpoint | Uso |
| --- | --- | --- |
| POST | `/api/v1/audio-files/{id}/analyses` | Iniciar análisis (`202`; `409` si ya hay uno activo) |
| GET | `/api/v1/analyses/{id}` | Estado y notas detectadas en línea |
| GET | `/api/v1/analyses/{id}/notes` | Notas paginadas (`limit`, `offset`) |
| GET | `/api/v1/jobs/{job_id}` | Estado del trabajo de Celery |

Flujo móvil: subir archivo → iniciar análisis → hacer polling de `GET /analyses/{id}` cada 2 s mientras el estado sea `pending` o `processing` → renderizar resultados cuando sea `completed` o mostrar el error cuando sea `failed`.

El backend **todavía no expone**: listado de análisis por grabación/proyecto, búsqueda del último análisis, tonalidad, trayectoria de pitch por fotograma, corrección de notas, comparación A/B ni exportación WAV. La app marca estas ausencias y no inventa endpoints.

## Funcionalidad por sprint

### SB-000 — Base

- Estructura FSD completa con barras de exportación.
- Tema oscuro (azul marino, violeta y acento cian).
- Componentes base: textos, botones animados, inputs, tarjetas, badges, avatares, waveform animado, modales y estados.
- Configuración de entorno, endpoints, cliente Axios y manejo centralizado de errores.
- Navegación con Expo Router y safe areas.
- Animaciones sutiles con Reanimated (`FadeIn`, `FadeInUp`, `FadeInDown`, `SlideInDown`, `FadeOut`, `Layout.springify()`, botones con spring).

### SB-001 — Autenticación

- Login con validación Zod y errores del backend.
- Registro con confirmación de contraseña; tras registrarse inicia sesión automáticamente.
- Restauración de sesión al abrir la app.
- Refresh automático y proactivo.
- Logout con confirmación.
- Navegación protegida: sin sesión solo login/registro; con sesión solo dashboard/proyectos/detalle.
- Pantalla de arranque mientras se restaura la sesión.

### SB-002 — Proyectos

- Dashboard con saludo, métricas reales, proyectos recientes y acceso rápido a creación.
- Listado con búsqueda local por nombre/descripción, pull-to-refresh y estados vacío/error/carga.
- Detalle con nombre, descripción, fechas y lista de grabaciones del proyecto.
- Crear y editar mediante formulario validado en modal.
- Eliminar con confirmación y manejo de errores.
- Invalidación de caché y actualización optimista del detalle al editar.

### SB-003 — Audio y análisis

- Grabación con `expo-audio` (`useAudioStream`): PCM int16 mono a 44.1 kHz convertido a WAV con cabecera RIFF en el dispositivo.
- Selección de archivos WAV/MP3 con `expo-document-picker` y validación previa de formato, tamaño (50 MB) y duración (3 min).
- Subida multipart con progreso real, reintento y manejo de `409` cuando ya existe un análisis activo.
- Reproducción de la grabación original descargándola con autenticación a la caché local.
- Descarga/compartir mediante `expo-sharing`.
- Análisis asíncrono con polling automático cada 2 s y parada en `completed`/`failed`.
- Resultados: resumen de notas, porcentaje en afinación, desviación media, rango, tonalidad estimada localmente, gráfica de desviación en centésimas, piano-roll de solo lectura y listado de notas.
- Enlaces locales grabación → último análisis en AsyncStorage para volver a abrir resultados (no es historial del servidor).

## Verificaciones ejecutadas

```bash
npx tsc --noEmit          # sin errores
npx expo lint             # sin errores ni advertencias
npx expo-doctor           # 21/21 comprobaciones correctas
```

Las pruebas de red contra el backend (subida real, análisis y polling) requieren el backend y un dispositivo/emulador en ejecución; no se ejecutaron en este entorno.

### Prueba en teléfono físico con Expo Go

1. Conecta el teléfono y el equipo a la misma red Wi-Fi.
2. Obtén la IP LAN del equipo (`ipconfig` en Windows, `ifconfig`/`ip addr` en macOS/Linux).
3. En `.env` cambia la URL:
   ```bash
   EXPO_PUBLIC_API_URL=http://192.168.1.50:8000/api/v1
   ```
   No uses `localhost` ni `10.0.2.2` en un teléfono físico.
4. Asegúrate de que el backend escuche en `0.0.0.0:8000` y que el firewall permita el puerto.
5. Reinicia el servidor de Expo (`npx expo start -c`) para que tome la nueva variable.
6. Escanea el QR con Expo Go. La primera grabación pedirá permiso de micrófono.

En Expo Go el plugin de `expo-audio` no aplica la descripción nativa de iOS/Android (la app anfitriona ya incluye el permiso). Para un build propio, `app.json` ya declara `microphonePermission` y desactiva la reproducción en segundo plano.

## Limitaciones conocidas

- **Análisis sin historial del servidor**: no existe un endpoint para listar análisis por grabación ni para obtener el último. La app guarda localmente el enlace grabación → análisis; si se reinstala o cambia de dispositivo, ese enlace se pierde.
- **Tonalidad estimada en el cliente**: el backend no devuelve tonalidad. Se calcula con el perfil de Krumhansl-Kessler sobre las notas detectadas y se marca explícitamente como estimación.
- **Sin editor móvil**: corrección de notas, comparación A/B, exportación WAV y edición avanzada pertenecen al editor web (Sprint 4). La vista móvil es de solo lectura.
- **Formatos**: el backend solo acepta WAV/MP3; no se puede subir M4A/AAC directamente. Las grabaciones del micrófono se convierten a WAV para cumplir el contrato.
- **Dependencias del backend**: la subida y el análisis requieren FFmpeg/FFprobe, MinIO, Redis y un worker Celery activo. Si el worker no está corriendo, el análisis puede quedarse en `pending`; la app seguirá mostrando el estado real sin inventar resultados.
- **Dispositivo físico**: requiere configurar `EXPO_PUBLIC_API_URL` con la IP LAN del equipo; `localhost` apunta al propio teléfono.
- **Web**: los tokens usan AsyncStorage como fallback porque SecureStore no existe en navegador. La grabación con micrófono se desactiva en web.

## Scripts

```bash
npm start          # Expo dev server
npm run android
npm run ios
npm run web
npm run lint
```

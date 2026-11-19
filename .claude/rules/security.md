# Seguridad: DoLean

## Secretos

- No muestres, copies ni registres en logs secretos, contraseñas, claves de MinIO, `JWT_SECRET_KEY` ni tokens de acceso o refresh.
- Para conocer qué variables existen, lee `.env.example`. Si tienes que inspeccionar un `.env`, muestra solo los nombres de las claves.
- No subas ni hagas commit de archivos `.env`, `.env.local` ni de credenciales. Comprueba `.gitignore` antes de cualquier commit autorizado.
- No escribas tokens en AsyncStorage ni en `localStorage` en el móvil nativo: deben ir en SecureStore.

## Datos y entornos

- No ejecutes migraciones destructivas (`downgrade`, `DROP`, `TRUNCATE`) ni borres datos de PostgreSQL o MinIO sin aprobación.
- No modifiques producción ni despliegues (EAS, Vercel, servidores) sin autorización expresa.
- No ejecutes comandos destructivos sin aprobación: `rm -rf`, `git reset --hard`, `git push --force`, `git clean`, `docker compose down -v`.

## Cambios sensibles

Antes de tocar cualquiera de estas áreas, explica el riesgo y pide aprobación:
- Autenticación y refresh.
- Autorización por propietario.
- CORS.
- Subida y descarga de archivos.
- Almacenamiento de tokens.

En el backend, todo recurso nuevo debe verificar el propietario con un join hasta `Project.owner_id`, y añadir una prueba con un segundo usuario.

Las descargas de audio y de versiones deben exigir siempre el Bearer token.

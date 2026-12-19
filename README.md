# Ai Labs × ElevenLabs Community Showcase

Sitio comunitario de [Ai Labs](https://www.ailabs.sv) para eventos con ElevenLabs. **No es un sitio oficial de ElevenLabs.** Tiene dos lados:

1. **Lo nuevo de ElevenLabs**: novedades (X, Discord, changelog, blog) y tutoriales en video con preview.
2. **Showcase de la comunidad**: cualquiera sube su proyecto, con código (repo de GitHub) o hecho directo en ElevenLabs o en otra herramienta no-code, sin repo.

## Correr en local

```bash
npm install
cp .env.example .env.local        # y cambia ADMIN_PASSWORD
npm run dev                        # levanta Convex + Next.js → http://localhost:3000
```

La primera vez, `npm run dev` pregunta cómo configurar Convex. Para probar sin cuenta, elige el deployment **local**. Después configura el secreto de escritura, que va en los dos lados:

```bash
SECRET=$(openssl rand -hex 32)
echo "SHOWCASE_SERVER_SECRET=$SECRET" >> .env.local
npx convex env set SHOWCASE_SERVER_SECRET "$SECRET"
```

- `/`: home (novedades, tutoriales, showcase)
- `/submit`: formulario para subir proyectos
- `/admin`: panel (entra con la `ADMIN_PASSWORD`)

## De dónde salen los datos

| Fuente | Cómo | ¿Requiere algo? |
| --- | --- | --- |
| YouTube `@elevenlabs` + `@ElevenLabsDevs` | RSS público de cada canal → sección **Tutoriales** | Nada, es automático |
| Changelog de la API | `elevenlabs.io/docs/changelog.rss`, una tarjeta por feature | Nada, es automático |
| Blog | `elevenlabs.io/blog/rss.xml` | Nada, es automático |
| X | En `/admin` se pega el link del post y el título, el texto, la foto o la miniatura del video se completan solos | Nada. Opcional: `X_BEARER_TOKEN` para sync automático (la API de X es de pago) |
| Discord | Bot de solo lectura en los canales de anuncios, o entrada manual en `/admin` | `DISCORD_BOT_TOKEN` + `DISCORD_CHANNEL_IDS` |

Los feeds automáticos se cachean en memoria 15 minutos (`src/config/site.ts → feeds.ttlMinutes`).
Desde `/admin` se puede ocultar cualquier item que no se quiera mostrar en el evento.

### Configurar Discord

1. Crear una app y un bot en <https://discord.com/developers/applications>. No necesita intents privilegiados.
2. Invitarlo al server de ElevenLabs con permisos de **View Channel** y **Read Message History**, solo en los canales de anuncios.
   - Otra opción, si no se puede agregar el bot al server oficial: en tu propio server, usar **Follow** en el canal de anuncios de ElevenLabs (Discord copia cada anuncio a tu canal) y apuntar el bot a ese canal.
3. Llenar `DISCORD_BOT_TOKEN`, `DISCORD_CHANNEL_IDS` (separados por coma) y `DISCORD_GUILD_ID` (para que el link abra el mensaje).
4. Usar el botón “Sincronizar Discord” en `/admin`, o el cron de abajo.

### Sync automático (cron)

`GET /api/sync` con `Authorization: Bearer $CRON_SECRET` sincroniza Discord y X (si están configurados) y refresca los feeds.

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://tu-sitio.com/api/sync
```

Se puede programar con Cloud Scheduler (GCP), EventBridge (AWS) o el cron del hosting que usen, apuntando a `/api/sync` con ese header.

## Proyectos (showcase)

El formulario empieza con **¿Dónde lo construiste?**, porque mucha gente trabaja directo en la plataforma de ElevenLabs y no tiene repo:

| Tipo | Obligatorio | Identidad |
| --- | --- | --- |
| **Con código** | Repo público de GitHub | Usuario de GitHub (se autocompleta con el dueño del repo) |
| **Directo en ElevenLabs** (Agents, Studio, Music, Dubbing…) | Al menos uno: agente, audio, video o link | Nombre para mostrar; GitHub y X opcionales |
| **Otra herramienta no-code** (Lovable, n8n, Make…) | Al menos uno: link, agente, audio o video | Nombre para mostrar; GitHub y X opcionales |

Formas de mostrar un proyecto (cualquier tipo puede usarlas):

- **Agente de ElevenLabs:** se pega el link público del agente (`elevenlabs.io/app/talk-to?agent_id=…`) o el ID. Al enviar se verifica que exista con el endpoint público que usa el widget. En la tarjeta aparece **Hablar con el agente**, que abre el widget oficial (`@elevenlabs/convai-widget-embed`, versión fija en `src/config/site.ts → agentWidgetScript`). El agente tiene que ser público (sin autenticación). **Cada conversación gasta créditos de quien lo creó**: el formulario lo avisa y tiene un interruptor para no mostrar el botón.
- **Audio de demo:** se sube directo del navegador a Convex storage (no pasa por Vercel, que limita el tamaño del body). Máximo `limits.audioMaxMB` (10 MB). Convex valida que sea `audio/*` y del tamaño permitido; si no, lo borra. Un cron borra cada hora los audios que nadie usó después de 6 horas. Borrar un proyecto borra su audio.
- **Video demo** (YouTube se reproduce en el sitio) y **link** del deploy o del proyecto.

Otros detalles:

- Con repo, se verifica que exista y sea público (API de GitHub) y que el usuario exista. La tarjeta usa la imagen de preview que GitHub genera para cada repo.
- Sin repo ni video, la tarjeta usa una portada generada con el producto principal, para que no quede vacía.
- Duplicados bloqueados: el mismo repo, el mismo agente o el mismo link de un proyecto no-code no entra dos veces. Hay un honeypot para bots.

### Límites (sin login)

Limitar por IP no sirve como "máximo por persona": en el evento todos salen a internet por la misma IP del wifi. Por eso:

| Límite | Valor | Dónde | Se puede saltar… |
| --- | --- | --- | --- |
| Proyectos por usuario de GitHub o de X | 3 | Convex, en la misma transacción que el insert | Usando otro usuario real, o no poniendo ninguno en proyectos sin repo (queda el límite por navegador) |
| Proyectos por navegador | 3 | Cookie `el_device` (httpOnly) + Convex | Borrando cookies o usando otro navegador |
| Intentos de envío por IP | 120 cada 10 min | Convex (`rateLimits`) | No falsificando headers; está pensado contra spam masivo |
| Subidas de audio | 10 por navegador y 120 por IP, cada 10 min | Convex (`rateLimits`) | Borrando cookies; los archivos sin usar se borran solos |
| Login de admin | 5 por IP y 30 en total, cada 15 min | Convex (`rateLimits`) | No |

- Los valores se cambian en `src/config/site.ts → limits` (y `SUBMIT_IP_LIMIT`).
- Los límites por persona no son infalibles sin login: alguien decidido puede usar otro usuario de GitHub y otro navegador. Para un evento alcanzan, y desde `/admin` se puede ocultar o borrar cualquier proyecto. Borrar un proyecto libera su cupo.
- La IP se lee del final de `X-Forwarded-For`, que es lo que agrega el proxy del hosting (`TRUSTED_PROXY_HOPS`); lo que el cliente pone a la izquierda se ignora. Corriendo `next start` sin ningún proxy adelante, ese header lo controla el cliente: en producción siempre tiene que haber un load balancer o proxy.
- Las IPs se guardan solo como hash (HMAC con `SHOWCASE_SERVER_SECRET`), nunca en claro.
- El tope global del login (30 intentos cada 15 min) frena la fuerza bruta aunque el atacante use muchas IPs. Contra: si alguien lo agota a propósito, el admin tiene que esperar hasta 15 minutos para entrar.
- `REQUIRE_APPROVAL=true` → los proyectos quedan **pendientes** hasta aprobarlos en `/admin`. Por defecto se publican al instante y el admin puede ocultarlos.
- Si se esperan muchos envíos, conviene poner un `GITHUB_TOKEN`: sin token, la API de GitHub permite 60 requests por hora por IP.

## Base de datos: Convex

Todo lo que envía la gente se guarda en **Convex**: los proyectos, las novedades agregadas a mano o por sync, y los items ocultos. Los feeds RSS no se guardan porque se leen en vivo.

```
convex/
  schema.ts     tablas: projects, news, hiddenItems (+ índices)
  projects.ts   listPublished (público, tiempo real) · listAll · create · setStatus · remove
  news.ts       list · upsertMany · remove
  hidden.ts     list · toggle
  auth.ts       valida SHOWCASE_SERVER_SECRET
src/lib/store.ts  cliente de Convex usado por el servidor de Next.js
```

- **Tiempo real:** el showcase de la home está suscrito a Convex. Cuando alguien sube un proyecto, o el admin lo oculta, la página se actualiza sola, sin recargar. Sirve para dejarla abierta en una pantalla del evento.
- **Duplicados:** `projects.create` busca por `repoKey` (`owner/repo` en minúsculas), `agentId` y `linkKey` dentro de la misma transacción, así que el mismo repo, agente o link no entra dos veces.
- **Proyectos viejos:** los campos del repo pasaron a opcionales y `kind` sin valor se lee como `"code"`, así que los proyectos que ya existían siguen funcionando sin migración.
- **Seguridad:** las consultas públicas solo devuelven proyectos publicados. Todas las escrituras, y la lista completa del admin, exigen `SHOWCASE_SERVER_SECRET`, que solo conoce el servidor de Next.js. Así nadie puede escribir directo en Convex salteándose la validación de GitHub, el rate limit o el login del admin.
- **Ver o exportar datos:** con `npx convex data projects`, `npx convex export`, o en el dashboard de Convex (deployment cloud).

### Producción (Vercel + Convex)

| | Producción | Previews (ramas / PRs) |
| --- | --- | --- |
| Convex | `prestigious-lark-704` (prod) | `energetic-pig-21` (dev) |
| Build | `npx convex deploy --cmd 'npm run build'` | `npm run build` |

- `vercel.json` hace que cada build de **producción** despliegue primero las funciones de `convex/` (con `CONVEX_DEPLOY_KEY`) y después compile Next.js. Basta con un push a `main`.
- Los previews usan el deployment **dev** de Convex, así que nunca escriben en los datos reales.
- Variables en Vercel: `CONVEX_DEPLOY_KEY`, `NEXT_PUBLIC_CONVEX_URL`, `SHOWCASE_SERVER_SECRET`, `ADMIN_PASSWORD`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`. `SHOWCASE_SERVER_SECRET` tiene que ser el mismo valor en Vercel y en el deployment de Convex que corresponda (`npx convex env set [--prod]`).
- Vercel sobrescribe `X-Forwarded-For` con la IP real del cliente, así que `TRUSTED_PROXY_HOPS=1` (el valor por defecto) es correcto.

## Branding

- Colores, tipografía y componentes: `src/app/globals.css` (tokens en `:root`).
- Nombre del evento, fecha, links y productos: `src/config/site.ts`.
- Co-branding: el header muestra el lockup **Ai Labs × ElevenLabs** (`Logo` en `src/components/brand.tsx`). Ai Labs va primero porque organiza; el footer aclara que es un sitio comunitario y no oficial de ElevenLabs.
- Logo de Ai Labs: `public/brand/ailabs.svg` y favicon `src/app/icon.svg`, tomados de [ailabs.sv](https://www.ailabs.sv). Conservan sus colores originales.
- Wordmark de ElevenLabs: componente `Wordmark`, tomado de elevenlabs.io. Su uso en el lockup debe estar aprobado por ElevenLabs. Si no lo está, cambiar a "Powered by ElevenLabs".
- El resto del sitio usa solo la paleta de ElevenLabs (blanco, negro, grises y los pasteles del orb `--orb-1..4`). No agregar colores nuevos.

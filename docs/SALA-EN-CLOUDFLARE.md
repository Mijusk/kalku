# La sala de prueba en Cloudflare

Cómo publicar la sala de «Mi clase en directo» (`apps/class-room`) para que varios móviles se vean en el mismo mapa. Es gratis y se hace una sola vez, en unos cinco minutos, desde la cuenta de Cloudflare donde ya está alojado Kalku.

**Solo para adultos.** Antes de que entre un niño hacen falta la evaluación de impacto, el anexo del centro y el permiso de las familias. Los borradores y la lista de lo que falta están en `docs/legal/eipd-clase-en-directo.es.md` (apartado 7).

## 1. Publicar

1. Fusiona en `main` el PR que trae la sala.
2. En [Cloudflare](https://dash.cloudflare.com), entra en **Workers & Pages** y pulsa **Create application**.
3. Elige **GitHub** y el repositorio **kalku**.
4. Rellena:
   - Nombre del proyecto: `kalku-class-room` (tiene que ser este, si no falla).
   - Build command: `cd ../.. && npm ci`
   - Deploy command: `npx wrangler deploy` (viene puesto).
   - Root directory (puede estar en los ajustes avanzados): `apps/class-room`
5. Pulsa **Save and Deploy**. Al acabar da una dirección como `https://kalku-class-room.TU-CUENTA.workers.dev`.

Es un proyecto nuevo, aparte del de la web: no toca nada de lo que ya funciona.

## 2. Poner la clave

Hasta que tenga clave, la sala no deja entrar a nadie.

1. En `kalku-class-room`, **Settings**, **Variables and Secrets**, **Add**.
2. Tipo **Secret**, nombre `CLAVE_PRUEBA` y como valor una clave larga. Pulsa **Deploy**.

Nunca se escribe en el repositorio, que es público.

## 3. Entrar

Con la dirección de una vista previa del juego (la web publicada no puede entrar):

```
https://RAMA.kalku-6ty.pages.dev/?clase-viva=wss://kalku-class-room.TU-CUENTA.workers.dev/sala/prueba&clave=LA-CLAVE
```

- **El panel de la maestra:** la misma dirección con `&maestra=panel`, en el ordenador o en otro móvil. No sale en el mapa. Enseña quién está, los avisos, y sirve para separar a dos, poner «¡Ojos a la pizarra!», quitar las frases, cerrar el Corro y cerrar el mapa. Lo que lleva nombres delicados está plegado en «Solo para ti».
- Si el panel se cierra o se queda sin conexión más de un minuto, el mapa se cierra solo. Al volver, se abre otra vez con «Abrir el mapa». Si nunca se abre un panel, el mapa sigue abierto, para probar solo con móviles.
- También se puede jugar y mandar desde el mismo aparato: `&maestra=1` y el botón DEV.
- Quien tenga la clave puede abrir el panel. Vale para probar entre adultos y no para una clase de verdad.
- En el botón DEV, «Mi clase en directo», sale un QR: los demás móviles lo apuntan con la cámara y entran en la misma sala.
- Abajo se lee cuántos hay en el mapa. Si un móvil se duerme, vuelve a entrar solo al encenderlo.

## Jugar al Corro entre dos móviles

1. Acércate a otro, toca **Hablar** y **¿Jugamos?** (o toca su muñeco).
2. En el otro móvil sale la pregunta: **¡Vale!**
3. Son cuatro rondas. Cada uno saca un gesto en secreto y hace una cuenta de su nivel.

Cosas que merece la pena probar: apagar el wifi a mitad de una cuenta, recargar la página, salir del duelo y, desde el móvil de la maestra, «cerrar el mapa» y «cerrar el Corro». En esta sala no hay tope de duelos al día.

La sala de Cloudflare se vuelve a publicar sola cuando algo entra en `main`; las vistas previas del juego, con cada cambio de su rama. Si el juego es más nuevo que la sala, al preguntar «¿Jugamos?» dirá que el Corro está cerrado.

## Coste

El plan gratis da para unas 27 horas de sala al día. Si se pasa, la sala deja de funcionar hasta las 00:00 UTC, pero no cobra. Se para sola al salir el último, y echa a quien lleva 30 minutos sin hacer nada.

## Apagarla

En `kalku-class-room`, borra el secreto `CLAVE_PRUEBA` (no entra nadie más) o borra el proyecto entero.

## Probarla en el ordenador

```bash
npm run dev -w @kalku/class-room            # la sala, en ws://localhost:8799/sala/prueba, con la clave «local»
npm run medir -w @kalku/class-room          # 30 aparatos simulados: mensajes, retraso y coste
node apps/game/scripts/corro-en-red.mjs     # tres móviles simulados: duelos enteros, cortes, recargas y abandonos
```

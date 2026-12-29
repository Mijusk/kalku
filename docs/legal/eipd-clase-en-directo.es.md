# Evaluación de impacto (EIPD): mapa de clase en directo y Corro

> **Borrador pendiente de revisión legal**
> Borrador de evaluación de impacto relativa a la protección de datos (art. 35 RGPD) para las funciones en las que un niño ve a otros niños de su clase. Completa `eipd-servicio.es.md` y `eipd-funciones-clase.es.md`, que dejaban estas funciones fuera. La tiene que revisar un abogado; los marcadores `[PENDIENTE: …]` se rellenan con él y con el centro. Versión: 0.1 (28 de diciembre de 2026). Versión de la política asociada: [PENDIENTE: la que se publique con estas funciones].

**Estado: hoy no se puede usar con niños.** Existe una sala de prueba para adultos. El apartado 7 dice qué falta por construir y por firmar.

## 1. Qué se evalúa

| Función | Qué hace |
| --- | --- |
| Mapa de clase | Hasta 40 alumnos de la misma clase ven sus personajes andar por el mismo mapa mientras cada uno juega a lo suyo |
| Seis frases | «¡Hola!», «¿Cómo vas?», «¿Jugamos?», «¡Qué chulo!», «Ahora no, ¡luego!» y «¡Adiós!». A «¿Cómo vas?» se contesta, si se quiere, con una de tres caritas (contento, concentrado, cansado). No se puede escribir ni hablar |
| El Corro | Duelo de estrategia entre dos compañeros que aceptan jugar. Cada uno hace cuentas de su nivel |

No entra aquí nada de fuera de la clase: ni otras clases, ni otros centros, ni jugar entre compañeros desde casa. Cada cosa de esas necesitaría otra evaluación.

## 2. Por qué se hace

- Los principios de las autoridades de protección de datos para plataformas educativas (marzo de 2026) piden la evaluación antes de poner en marcha la plataforma y revisarla cuando hay cambios significativos ([documento](https://www.aepd.es/documento/apd-plataformas-educativas-administraciones-centros.pdf)).
- La lista de la AEPD la pide, en general, cuando se cumplen dos o más criterios ([lista](https://www.aepd.es/documento/listas-dpia-es-35-4.pdf)). Aquí se cumple uno seguro (menores de 14 años) y puede que otros dos: uso nuevo de una tecnología y observación de lo que hacen los niños en el mapa.
- La guía de la AEPD para el ámbito educativo (noviembre de 2026) recuerda que los datos de menores ya son un factor de riesgo y que un segundo factor suele hacerla obligatoria ([guía](https://www.aepd.es/guias/guia-proteccion-datos-ambito-educativo.pdf)).

## 3. Descripción del tratamiento

- **Responsable:** el centro educativo. **Encargado:** el titular de Kalku, según el contrato de encargo y su anexo 2 (`anexo-clase-en-directo.es.md`).
- **Finalidad:** que la clase practique matemáticas junta y con ganas. No se usa para notas, ni para valorar la conducta, ni para publicidad.
- **Personas afectadas:** alumnado de la clase y su docente.

### Qué datos pasan por la sala

| Dato | Para qué | Quién lo ve | Hasta cuándo |
| --- | --- | --- | --- |
| Apodo y banderín (un color y un dibujo) | Saber quién es quién | La clase | Mientras la sala esté abierta |
| Aspecto del personaje: ropa, peinado, tono de piel elegido, bambas, criatura, artilugio | Dibujarlo | La clase | Igual |
| Insignia de aventurero (0 a 5): castillos abiertos, no aciertos ni nivel | Enseñar el recorrido | La clase | Igual |
| Región, casilla y pasos dentro del mapa del juego (no es la ubicación real) | Verle andar | Quien esté en la misma región | Igual |
| Si tiene una ventana abierta | Que no le molesten | Quien esté en la misma región | Igual |
| Frase o carita elegida | Saludarse | Quien esté cerca; «¿Jugamos?» y «Ahora no», solo la otra persona | No se guarda la conversación |
| Gesto de cada ronda y losas del Corro | Jugar | Los dos que juegan, cuando se enseñan a la vez | Hasta que acaba el duelo |
| Cuántos duelos ha jugado cada uno y cada pareja | Poner un tope diario | Nadie | Mientras la sala esté abierta |
| «Descansar de este compañero» | Que dejen de verse | Nadie sabe quién lo pidió; el docente ve la pareja separada | Igual |
| «Avisar a mi maestra»: quién avisa y sobre quién | Que un adulto actúe | El docente | Igual (ver apartado 6, pregunta 4) |
| Número al azar de la pestaña | Volver a entrar tras un corte | Nadie | Hasta cerrar la pestaña |
| Dirección IP | Es imprescindible para conectarse a internet | El proveedor de red | [PENDIENTE: comprobar con Cloudflare qué registra y cuánto tiempo] |

**No llega a la sala:** nombre real, curso, nivel de matemáticas, las cuentas, si se aciertan o se fallan, cuánto se tarda, voz ni imagen. En el Corro, el aparato solo dice «ya está». Tampoco se le dice a nadie que está esperando al otro porque tarda.

En el aparato del niño queda cuántos duelos ha jugado ese día, sin decir con quién ni quién ganó.

### Dónde

- La sala es un programa de Cloudflare (Durable Objects) fijado en la Unión Europea. **No escribe nada en disco**: trabaja en memoria y, al salir el último, se olvida todo. El programa echa a quien lleva 30 minutos sin hacer nada.
- **Es un cambio importante respecto a los papeles actuales**, que dicen que Cloudflare solo entrega los ficheros del juego. Con esta función pasaría a tratar datos del alumnado, aunque sea un rato y en memoria.
- Fijar la sala en la UE garantiza dónde se ejecuta y dónde guardaría datos. **No garantiza por sí solo que la conexión entre siempre por un centro de datos de la UE**, y el identificador técnico de la sala se registra fuera ([documentación](https://developers.cloudflare.com/durable-objects/reference/data-location/)). La opción que lo garantiza (Regional Services) es un complemento del plan Enterprise ([documentación](https://developers.cloudflare.com/data-localization/regional-services/)) y no funciona con las direcciones `workers.dev` que usa la prueba ([compatibilidad](https://developers.cloudflare.com/data-localization/compatibility)).
- Cloudflare es una empresa de EE. UU. La decisión europea que ampara el Marco de Privacidad de Datos seguía en vigor en septiembre de 2026, con un recurso pendiente en el Tribunal de Justicia (asunto C-703/25 P). [PENDIENTE: el abogado comprueba el estado del recurso, que Cloudflare siga adherida y las cláusulas tipo de su contrato.]

## 4. Necesidad y proporcionalidad

- **Por qué hace falta que se vean:** jugar al lado de los compañeros anima a practicar. Se puede aprender lo mismo sin esta función, así que **nunca es obligatoria** y nada del juego depende de ella.
- **Base jurídica (propuesta):** la función educativa del centro (art. 6.1.e RGPD) para el uso en clase, **más** el permiso de las familias como garantía añadida, porque un niño pasa a ver algo de otro. [PENDIENTE: el abogado decide si el permiso es la base jurídica o solo una garantía. No conviene mezclar las dos: si es la base, tiene que poder negarse y retirarse sin ninguna consecuencia.]
- **Minimización:** los mensajes solo admiten opciones de una lista; no hay ningún campo de texto libre. Lo que no está en la lista se descarta.
- **Por defecto, cerrado:** el mapa solo se abre cuando lo abre el docente, y puede cerrar por separado el mapa, las frases y el Corro.
- **Sin comparar:** no hay clasificación, ni marcador guardado. Al final se ve quién ha pintado más losas, nunca «has perdido», y los dos se llevan lo mismo.
- **Conservación:** ninguna tabla nueva en la base de datos. Solo haría falta guardar qué alumnos tienen permiso. [PENDIENTE: diseñarlo.]

## 5. Riesgos y medidas

La columna «Riesgo que queda» cuenta con que esté hecho todo lo del apartado 7.

| Riesgo | Probabilidad | Impacto | Medidas | Riesgo que queda |
| --- | --- | --- | --- | --- |
| Acoso: perseguir, insistir o burlarse con las frases | Media | Alto | Sin texto libre; una frase cada 3 segundos y tres recibidas por minuto; un «¿Jugamos?» cada 10 minutos al mismo compañero; tras «Ahora no» no puede volver a pedirlo en esa sesión; quien le sigue 20 segundos deja de verle; «Descansar de este compañero»; «Avisar a mi maestra»; el docente puede separar a dos | Medio: lo que pasa en clase puede seguir en el juego, y al revés. Exige un adulto presente |
| Dejar a alguien de lado (nadie juega con él) | Media | Medio | Nadie ve cuántos amigos o duelos tiene otro. Previsto, sin construir: que el juego proponga la primera pareja y que el docente vea quién no ha jugado con nadie | Medio |
| Señalar al niño cuya familia no da permiso | Media | Medio | Juega al mismo juego y gana lo mismo; ninguna pantalla dice que falta alguien ni por qué; el docente puede dejar el mapa cerrado para todos y usar el modo pizarra | Medio: en la mesa de al lado se puede notar |
| Presión por ganar o por perder | Media | Medio | Las cuentas y los fallos no se ven; sin clasificación; tope de 3 duelos al día con el mismo compañero y 5 en total; se puede salir sin perder nada | Bajo |
| Que se deduzca quién va peor en matemáticas | Baja | Medio | Ni el curso, ni el nivel, ni los aciertos ni la espera salen del aparato. La insignia habla de castillos abiertos | Bajo |
| Que entre alguien que no es de la clase | Baja | Alto | Entrada con la tarjeta de clase, comprobada en el servidor; apodo sacado de la lista de la clase; solo desde la web de Kalku | Bajo |
| Que un apodo sea un nombre real o un insulto | Media | Medio | Lo pone el docente, no el niño; el panel avisa si parece nombre y apellido | Bajo |
| Que un aviso de un niño se pierda | Media | Alto | El aviso le sale al docente al momento y antes de cerrar el mapa; el centro lo trata con su protocolo de convivencia y la coordinación de bienestar | Bajo si está construido. Ya llega a un panel de pruebas y el mapa se cierra solo si el panel falta un minuto; falta que el docente entre con su cuenta |
| Que se use para vigilar la conducta | Baja | Medio | El docente ve quién está y los avisos, no un historial; no se guarda nada; prohibido en el anexo | Bajo |
| Transferencia de datos fuera de la UE | Baja | Medio | Sala fijada en la UE, sin guardar en disco y sin nombres reales; lo explicado en el apartado 3 | [PENDIENTE: lo valora el abogado] |
| Ataque o caída de la sala | Baja | Bajo | Límites de mensajes por aparato; conexión cifrada; si la sala cae, cada niño sigue jugando solo y no pierde nada | Bajo |

## 6. Preguntas para el abogado

1. ¿El permiso de las familias es la base jurídica o una garantía además de la función educativa?
2. ¿Basta la firma de un progenitor o tutor, o hacen falta las dos cuando comparten la patria potestad?
3. ¿Es suficiente fijar la sala en la UE, o hay que exigir además que la conexión se atienda siempre en la UE? Si hace falta, hay que buscar otro proveedor o un plan más caro.
4. Los avisos de los niños se borran al cerrar la sala. ¿Debe el centro anotar los que importen en su propio protocolo, o tiene que guardarlos Kalku? Guardarlos crearía un registro delicado sobre menores.
5. ¿Hace falta consulta previa a la autoridad (art. 36 RGPD), visto el riesgo medio que queda?
6. En los centros públicos, ¿quién autoriza: el centro o la Administración educativa? ¿Y qué autoridad es la competente (en Cataluña, la APDCAT)?

## 7. Qué falta antes de que entre un niño

**Por construir:**

1. Entrar con la tarjeta de clase, no con una clave de prueba, y que la sala ponga el apodo de la lista.
2. Guardar qué alumnos tienen permiso, para el mapa y para el Corro por separado, y comprobarlo en el servidor, también al retirarlo.
3. Un panel del docente para abrir y cerrar, ver los avisos y separar a dos alumnos. Hay uno que funciona en las pruebas entre adultos; falta que se entre con la cuenta del docente. Hoy lo abre cualquiera que tenga la clave de prueba.
4. Que la sala compruebe el curso (el Corro es desde 3.º) y vuelva a poner el tope de duelos, que está quitado para las pruebas.
5. Que el juego proponga la primera pareja. Quién no ha jugado con nadie ya se ve en el panel de pruebas.
6. Una dirección propia en lugar de `workers.dev`, y comprobar qué registros guarda Cloudflare.

**Por firmar o cambiar:**

1. Revisión de este borrador por el abogado y validación del delegado de protección de datos del centro.
2. Anexo 2 firmado y permisos de las familias recogidos.
3. Actualizar lo que hoy dice lo contrario: contrato de encargo (apartados 4 y 5), ficha para centros («Sin chat ni contacto entre niños»), carta a las familias («Ningún niño ve lo que ha hecho otro»), registro de actividades, medidas del ENS, `eipd-servicio.es.md` y política de privacidad.
4. Pedir su opinión a familias y alumnado (art. 35.9 RGPD). [PENDIENTE: por ejemplo, con el AMPA/AFA y una clase.]

## 8. Conclusión

La función está pensada para mover muy pocos datos y no guardarlos. El riesgo principal no es que se filtren, sino **cómo se tratan los niños entre ellos**, y eso solo baja con un docente presente que pueda ver los avisos y cerrar. Con todo lo del apartado 7 hecho se propone un piloto pequeño: una clase, siempre dentro del aula. Hasta entonces, solo adultos.

Se revisa tras el piloto, si cambian las funciones, los datos o el proveedor, y como mínimo cada curso.

Centro: [PENDIENTE: nombre del centro] · Revisado por: [PENDIENTE: abogado] · Delegado de protección de datos del centro: [PENDIENTE] · Fecha: [PENDIENTE]

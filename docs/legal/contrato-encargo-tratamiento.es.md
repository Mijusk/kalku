# Contrato de encargo de tratamiento de datos (art. 28 RGPD)

> **Borrador pendiente de revisión legal**
> Plantilla para centros educativos. No se firma hasta que un abogado la revise y se rellenen los marcadores `[PENDIENTE: …]`. Versión del contrato: 0.2. Versión de la política asociada: 0.8.

En [PENDIENTE: ciudad], a [PENDIENTE: fecha].

## Partes

- **Responsable del tratamiento:** el centro educativo [PENDIENTE: nombre del centro, NIF y dirección], representado por [PENDIENTE: nombre y cargo].
- **Encargado del tratamiento:** [PENDIENTE: nombre o razón social del titular de Kalku], NIF [PENDIENTE: NIF], con domicilio en [PENDIENTE: dirección]. Contacto: [PENDIENTE: correo].

## 1. Objeto

El encargado presta al centro el servicio Kalku (juego de matemáticas para alumnado de 6 a 12 años) y, para ello, trata datos personales por cuenta del centro, solo en la medida necesaria para prestarlo.

## 2. Datos y personas afectadas

- **Personas afectadas:** alumnado del centro que usa Kalku, y el profesorado que lo gestiona.
- **Datos del profesorado:** su correo (solo en el sistema de acceso), su rol y su centro, y el registro de accesos (qué adulto entró en el panel, exportó o borró datos, cuándo y a cuántos alumnos afectó).
- **Datos del alumnado:** identificador anónimo de acceso; apodo (no debe ser el nombre real); dominio, intentos y aciertos por habilidad matemática; estado de la partida (monedas del juego, gemas, criaturas rescatadas, ajustes e idioma); cada respuesta con la semilla del ejercicio, el número dado, si fue correcta, las pistas usadas y la fecha.
- **No se tratan (del alumnado):** nombre real, correo, ubicación, imagen, voz ni datos de categorías especiales.
- **Duración:** la del contrato de servicio entre el centro y el encargado.

## 3. Obligaciones del encargado

1. Tratar los datos solo siguiendo las instrucciones documentadas del centro, incluidas las transferencias; si cree que una instrucción infringe la norma, lo comunicará.
2. No usar los datos para otros fines, ni para publicidad ni para elaborar perfiles comerciales.
3. Garantizar que las personas autorizadas se han comprometido a la confidencialidad.
4. Aplicar medidas de seguridad adecuadas (art. 32 RGPD) y las del Esquema Nacional de Seguridad de categoría básica, entre ellas: acceso por identificador anónimo, permisos por fila en la base de datos (cada niño solo accede a lo suyo), cifrado en tránsito y en reposo, copias de seguridad del proveedor y registro de accesos de los adultos que ve la dirección del centro.
5. Ayudar al centro a atender los derechos de las personas afectadas (acceso, rectificación, supresión, limitación, portabilidad y oposición), en un plazo razonable.
6. Avisar al centro de cualquier violación de seguridad de los datos **sin dilación indebida y como máximo en 48 horas** desde que tenga constancia, con la información necesaria para notificarla.
7. Ayudar al centro con evaluaciones de impacto y consultas previas si hicieran falta.

## 4. Subencargados

El centro autoriza de forma general a los siguientes subencargados, todos en la Unión Europea:

| Subencargado | Función | Ubicación |
| --- | --- | --- |
| Supabase | Base de datos y acceso anónimo | Frankfurt (Alemania) |
| Cloudflare | Alojamiento de la web del juego | Red mundial de Cloudflare (solo entrega los ficheros del juego; no guarda datos de los niños) |
| Brevo | Enlace de acceso por correo al adulto de una cuenta de familia (**solo si la familia la crea**; el correo no es un dato del alumno) | Francia |

El encargado informará al centro de cualquier cambio con al menos [PENDIENTE: 30] días de antelación para que pueda oponerse. Impondrá a cada subencargado las mismas obligaciones de protección de datos y responderá ante el centro de su cumplimiento.

## 5. Transferencias internacionales

No se transfieren datos del alumnado fuera del Espacio Económico Europeo salvo instrucción expresa del centro y con garantías adecuadas. Cloudflare, empresa de EE. UU., solo entrega los ficheros de la web y no guarda datos del alumnado; está adherida al Marco de Privacidad de Datos UE-EE. UU. [PENDIENTE: el abogado lo comprueba].

## 6. Conservación, devolución y borrado

- **Fin de curso:** desde el panel, el docente o la dirección pueden descargar el progreso de una clase y borrarla con las cuentas de sus alumnos, con un justificante. La dirección puede borrar de la misma forma todos los datos del centro. Un alumno que además esté en una cuenta de familia no se borra: solo sale de la clase.
- La cuenta de cada alumno se borra también tras 12 meses sin jugar y siempre que el centro lo pida.
- El registro de accesos se conserva 2 años.
- Al terminar el contrato, el encargado devolverá los datos al centro si este lo pide y después los borrará, incluidas las copias, en un máximo de [PENDIENTE: 30] días, salvo que la ley obligue a conservarlos.

## 7. Auditoría

El encargado pondrá a disposición del centro la información necesaria para demostrar el cumplimiento y permitirá auditorías razonables, con aviso previo.

## 8. Obligaciones del centro

El centro garantiza que tiene base legal para tratar los datos del alumnado, informa a las familias (puede enlazar la política en `/privacidad`) y no introduce en Kalku datos que no sean los descritos arriba, en especial nombres reales en el apodo.

## 9. Ley aplicable

Reglamento (UE) 2016/679 (RGPD) y Ley Orgánica 3/2018 (LOPDGDD). [PENDIENTE: jurisdicción]

Firmas: [PENDIENTE: responsable] · [PENDIENTE: encargado]

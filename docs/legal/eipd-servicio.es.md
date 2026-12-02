# Evaluación de impacto (EIPD): Kalku en el centro

> **Borrador pendiente de revisión legal**
> Borrador de evaluación de impacto relativa a la protección de datos (art. 35 RGPD) del servicio Kalku completo, para que el centro la adapte con su delegado de protección de datos. Completa la EIPD de las funciones de clase (`eipd-funciones-clase.es.md`). La tiene que revisar un abogado; los marcadores `[PENDIENTE: …]` se rellenan con él y con el centro. Versión: 0.1 (1 de diciembre de 2026). Versión de la política asociada: 0.8.

## 1. Qué se evalúa

Kalku es un juego de matemáticas para alumnado de 6 a 12 años. Cada ataque del juego se gana resolviendo un ejercicio a su nivel. El centro lo usa con cuentas de clase: el docente crea la clase, imprime una tarjeta por alumno (código y animal secreto) y el alumno entra con ella, sin correo ni contraseña.

| Parte del servicio | Qué hace | ¿Trata datos en el servidor? |
| --- | --- | --- |
| Juego del alumno | Ejercicios a su nivel, pistas, progreso por habilidad | Sí: progreso y respuestas, con un identificador anónimo |
| Clases y tarjetas | El docente crea la clase y los apodos; imprime las tarjetas | Sí: apodo, huella del código y animal |
| Panel del docente y de la dirección | Progreso de la clase por habilidad, pruebas de jefe, informe por criterio del currículo | Sí: solo lee lo anterior |
| Funciones de clase | Rato de clase, reto de la semana, modo pizarra y diplomas | Ver `eipd-funciones-clase.es.md` |
| Fin de curso | Descargar la clase y borrarla con las cuentas de sus alumnos; justificante | Sí: borra |
| Registro de accesos | Qué adulto ha entrado y qué ha hecho con los datos | Sí: solo datos de adultos |
| Cuenta de familia (fuera del centro) | La familia guarda el progreso en casa con su correo y su consentimiento | Sí, pero el responsable es la familia, no el centro |

## 2. Por qué se hace

Son datos de menores, un colectivo vulnerable, en un servicio en la nube. Las autoridades de protección de datos piden una evaluación previa a usar cualquier plataforma educativa con datos de menores ([principios de marzo de 2026](https://www.aepd.es/documento/apd-plataformas-educativas-administraciones-centros.pdf)). [PENDIENTE: el abogado y el DPD del centro confirman si es obligatoria en su caso.]

## 3. Descripción del tratamiento

- **Responsable:** el centro educativo. **Encargado:** el titular de Kalku, según el contrato de encargo (`contrato-encargo-tratamiento.es.md`).
- **Finalidad:** que el alumnado practique matemáticas a su nivel y que el docente sepa qué reforzar. Nada más: ni publicidad, ni perfiles comerciales, ni analítica para fines propios, ni venta de datos.
- **Personas afectadas:** alumnado del centro que usa Kalku y profesorado que lo gestiona.
- **Dónde:** base de datos en Supabase, región de Frankfurt (Alemania, UE). La web se sirve desde Cloudflare, que solo entrega los ficheros del juego y no guarda datos de los alumnos. Los correos a adultos salen por Brevo (Francia, UE).

### Datos que se guardan en el servidor

| Tabla | Qué guarda | De quién |
| --- | --- | --- |
| `auth.users` | Identificador anónimo del alumno; correo e identificador del adulto | Alumnado y adultos |
| `children` | Identificador, apodo, fecha, última actividad, estado del juego (monedas, gemas, criaturas, ajustes) | Alumnado |
| `progress` | Dominio, intentos y aciertos por habilidad | Alumnado |
| `answers` | Cada respuesta: semilla del ejercicio, número dado, si fue correcta, pistas y fecha | Alumnado |
| `classes` | Nombre del grupo, docente y el último rato de clase | Profesorado |
| `class_students` | Apodo, huella del código de la tarjeta, pista de dos letras y animal secreto | Alumnado |
| `class_children` | Qué alumno está en qué clase | Alumnado |
| `class_login_limits` | Intentos fallidos de código por clase (sin datos de personas) | Ninguno |
| `schools` | Nombre del centro y huella del código para unirse | Centro |
| `teachers` | Qué adulto es docente o director y de qué centro | Profesorado |
| `school_contracts` | Qué versión del contrato aceptó el centro, quién (por id) y cuándo | Profesorado |
| `adult_access_log` | Qué adulto (por id) entró o exportó o borró datos, cuándo y cuántos alumnos afectó | Profesorado |
| `families`, `family_children`, `link_codes`, `parental_consents` | Cuenta de familia y consentimiento de los padres. Solo si la familia la crea en casa | Familias |

**No se trata del alumnado:** nombre real, apellidos, correo, foto, voz, ubicación, dirección IP guardada, datos de salud ni ninguna categoría especial (art. 9 RGPD). El apodo lo pone el docente; el panel avisa si parece un nombre y apellido.

### Quién ve qué

- **Alumno:** su progreso y su partida.
- **Docente:** el progreso por habilidad y las pruebas de sus clases. Nunca las respuestas sueltas.
- **Dirección del centro:** lo mismo de todas las clases del centro y el registro de accesos del centro.
- **Otros alumnos:** nada de un niño concreto (solo totales de la clase en las funciones de clase).
- **Titular de Kalku:** acceso técnico a la base de datos para mantener el servicio, con permisos por fila y sin usar los datos para nada más.

## 4. Necesidad y proporcionalidad

- **Minimización:** el alumno no tiene correo ni contraseña; la tarjeta solo guarda una huella del código. El progreso es lo mínimo para que cada niño juegue a su nivel (objetivo: entre el 70 % y el 85 % de aciertos).
- **Base jurídica:** la función educativa del centro y el contrato de encargo (art. 28 RGPD). [PENDIENTE: el abogado confirma la base exacta según la comunidad autónoma.]
- **Por defecto lo más privado:** las funciones de clase vienen apagadas o solo funcionan si el docente las pone en marcha. No hay chat, ni perfiles públicos, ni clasificaciones entre niños.
- **Conservación:** la cuenta de un alumno se borra cuando el centro termina el curso desde el panel, cuando lo pide el centro, o tras 12 meses sin jugar. El registro de accesos se borra a los 2 años.
- **Derechos:** el centro atiende los derechos de las familias; el encargado le ayuda (exportar y borrar desde el panel, o por correo a [PENDIENTE: correo]).
- **Transparencia:** política de privacidad en castellano y catalán en `/privacidad` y texto para las familias en `texto-pga-y-familias.es.md`.

## 5. Riesgos y medidas

| Riesgo | Probabilidad | Impacto | Medidas | Riesgo que queda |
| --- | --- | --- | --- | --- |
| Acceso de alguien de fuera a los datos | Baja | Alto | Permisos por fila en la base de datos (cada alumno solo lo suyo, cada docente solo sus clases), comprobados con tests en cada cambio; cifrado en tránsito y en reposo; cabeceras de seguridad en la web; claves secretas solo en el servidor | Bajo |
| Que un docente vea datos de una clase que no es suya | Baja | Medio | Cada función del servidor comprueba la clase; registro de accesos que ve la dirección | Bajo |
| Que se identifique a un niño por el apodo | Media | Medio | Aviso si el apodo parece nombre y apellido; el contrato prohíbe al centro meter nombres reales | Bajo |
| Que alguien entre con la tarjeta de otro | Media | Bajo | Código y animal secreto; bloqueo tras varios intentos; el docente regenera el código si se pierde | Bajo |
| Que los datos se usen para otra cosa (publicidad, mejorar el producto, perfiles) | Baja | Alto | Prohibido en el contrato; sin anuncios ni analítica de terceros en el código; sin compras dentro del juego | Bajo |
| Transferencias fuera de la UE | Baja | Medio | Base de datos y correo en la UE; Cloudflare solo entrega ficheros del juego (sin datos de alumnos) y está adherida al Marco de Privacidad de Datos UE-EE. UU. [PENDIENTE: el abogado lo comprueba] | Bajo |
| Que los datos se queden al terminar | Media | Medio | Botón de fin de curso que borra la clase y las cuentas, con justificante; borrado tras 12 meses sin jugar | Bajo |
| Brecha de seguridad | Baja | Alto | Aviso al centro en 48 horas como máximo (contrato); registro de accesos; copias diarias del proveedor | Bajo |
| Presión o ansiedad por las notas | Baja | Medio | Fallar no quita nada; ser lento no resta; sin comparaciones entre niños | Bajo |

## 6. Lo que queda fuera

- La cuenta de familia, que la crea la familia en casa con su consentimiento: el responsable es la familia.
- Cualquier función que enseñe algo de un niño a otros niños (por ejemplo, duelos entre alumnos). Necesitaría un anexo nuevo y otra evaluación.

## 7. Conclusión

Con las medidas descritas, el riesgo que queda es bajo y el servicio se puede usar en el centro cuando el abogado revise este borrador y el DPD del centro lo valide. Se revisa si cambian las funciones o los datos, y como mínimo cada curso.

Centro: [PENDIENTE: nombre del centro] · Revisado por: [PENDIENTE: abogado] · Delegado de protección de datos del centro: [PENDIENTE] · Fecha: [PENDIENTE]

# Evaluación de impacto (EIPD): funciones de clase

> **Borrador pendiente de revisión legal**
> Borrador de evaluación de impacto relativa a la protección de datos (art. 35 RGPD) para las funciones de clase de Kalku. La tiene que revisar un abogado; los marcadores `[PENDIENTE: …]` se rellenan con él y con el centro. Versión: 0.1 (1 de diciembre de 2026). Versión de la política asociada: 0.7.

## 1. Qué se evalúa

| Función | Qué hace | ¿Trata datos en el servidor? |
| --- | --- | --- |
| Modo pizarra sin aparatos | Toda la clase contra un jefe en la pizarra digital; los equipos resuelven en papel y el docente marca cuántos han acertado | No. Guarda en el aparato del aula el jefe a medias y los ajustes |
| Diplomas para imprimir | Un diploma por niño al salvar al jefe; el nombre se escribe a mano | No. Guarda en el aparato del aula el nombre de la clase y cuántos diplomas |
| Rato de clase con los aparatos | El docente elige habilidad y minutos; cada niño juega en su aparato a su nivel; la pizarra enseña el total de aciertos de la clase | Sí: totales calculados a partir de las respuestas que ya existen |
| Reto de clase de la semana | Un jefe de toda la clase por semana; cada acierto de un alumno es un golpe | Sí: totales calculados a partir de las respuestas que ya existen |

## 2. Por qué se hace

Los datos son de menores en un entorno escolar, un colectivo vulnerable, y las funciones son nuevas. Se hace por prudencia antes del piloto. [PENDIENTE: el abogado confirma si es obligatoria según la lista de la AEPD.]

## 3. Descripción del tratamiento

- **Responsable:** el centro educativo. **Encargado:** Kalku, según el contrato de encargo y su anexo 1 (funciones de clase en línea).
- **Datos del alumnado que se usan:** ninguno nuevo. Las respuestas que ya se guardan (si fue correcta y la fecha) y la pertenencia a la clase, solo para contar aciertos.
- **Datos nuevos de la clase:** habilidad, minutos, inicio y fin del último rato de clase; si el reto de la semana está encendido.
- **Dónde:** Supabase, en Frankfurt (UE). La pizarra pregunta el total cada 5 segundos; el aparato del niño pregunta cada 30 segundos si hay un rato en marcha.
- **Quién ve qué:**
  - Docente de la clase y dirección del centro: el total de aciertos de la clase (en el rato o en la semana) y cuántos alumnos tiene.
  - Cada alumno: qué habilidad toca durante el rato y el total de su clase en el reto.
  - Nadie: lo que ha hecho cada niño en estas funciones.

## 4. Necesidad y proporcionalidad

- **Finalidad:** que la clase practique matemáticas junta, con un objetivo común, sin comparar a nadie. No se usa para notas, clasificaciones ni publicidad.
- **Minimización:** el servidor solo devuelve totales; las funciones están escritas para que no puedan devolver nada por niño, y tests automáticos de la base de datos lo comprueban en cada cambio.
- **Base jurídica:** la del contrato de encargo con el centro (art. 28 RGPD) y su anexo 1. En casa, el consentimiento de las familias que ya existe (para menores de la edad del art. 7 de la LOPDGDD).
- **Control:** el rato de clase solo funciona cuando el docente lo pone en marcha; el reto de la semana viene apagado y se apaga cuando se quiera.
- **Conservación:** no hay plazos nuevos; los datos de la clase se borran con la clase.
- **Transparencia:** la política de privacidad (versión 0.7) explica las dos funciones.

## 5. Riesgos y medidas

| Riesgo | Probabilidad | Impacto | Medidas | Riesgo que queda |
| --- | --- | --- | --- | --- |
| Que se sepa lo que ha hecho un niño concreto | Baja | Medio | Solo totales; nada por niño en las respuestas del servidor (tests). Con un solo jugador el total sería el suyo, pero solo se ve en la pizarra de su aula | Bajo |
| Presión o comparación entre niños | Baja | Medio | Sin nombres, sin clasificaciones entre niños ni entre clases; fallar no resta; cada niño juega a su nivel | Bajo |
| Que otro docente vea o ponga en marcha una clase que no es suya | Baja | Medio | Cada función comprueba en el servidor que la clase es del docente o de su centro (tests) | Bajo |
| Sesión del docente abierta en el ordenador del aula | Media | Medio | La pizarra recuerda al terminar que salga de su cuenta si el ordenador lo usan los niños; botón «Salir» en la página de docentes | Bajo |
| Que los aciertos de casa cuenten para el reto sin saberlo | Media | Bajo | La política y el texto del reto lo dicen («en clase o en casa con tu tarjeta») | Bajo |
| Sin conexión durante el rato | Media | Bajo | Los aciertos se cuentan cuando vuelve la conexión; el niño no pierde nada | Bajo |

## 6. Lo que queda fuera

Cualquier función que enseñe algo de un niño a otros niños (por ejemplo, duelos entre alumnos) no está en esta evaluación. Antes de hacerla habrá que pedir además el permiso de las familias («Jugar con mi clase»), firmar un anexo nuevo y hacer otra evaluación.

## 7. Conclusión

Con las medidas descritas, el riesgo que queda es bajo y las funciones se pueden usar en el piloto cuando el abogado revise este borrador. Se revisa si cambian las funciones o los datos.

Revisado por: [PENDIENTE: abogado] · Delegado de protección de datos del centro: [PENDIENTE] · Fecha: [PENDIENTE]

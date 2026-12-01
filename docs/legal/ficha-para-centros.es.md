# Kalku en una página, para la dirección y el DPD del centro

> **Borrador pendiente de revisión legal**
> Resumen para centros educativos. Lo que dice está en el contrato de encargo, la evaluación de impacto y la política de privacidad (versión 0.7), que son los que valen. Versión: 0.1 (1 de diciembre de 2026).

**Qué es:** un juego de matemáticas para Primaria, en castellano y catalán, ligado al currículo (Decret 175/2022 y Real Decreto 157/2022). Cada ataque del juego se gana resolviendo un ejercicio al nivel del niño.

## Lo que Kalku no hace nunca

- **Sin anuncios.** Ni en el juego ni en los paneles.
- **Sin compras dentro del juego.** Nada que dé ventaja se compra: solo se avanza aprendiendo.
- **Sin analítica ni seguimiento de terceros.** Ni píxeles, ni cookies de publicidad, ni herramientas de estadísticas de otras empresas.
- **Sin usar los datos para fines propios.** Ni perfiles, ni publicidad, ni venta, ni «mejorar el producto» con los datos de los alumnos.
- **Sin chat ni contacto entre niños.** Ningún niño ve lo que ha hecho otro niño concreto.
- **Sin castigar el error.** Fallar no quita nada y ser lento no resta.

## Qué datos guarda de cada alumno

- Un identificador anónimo y el **apodo** que pone el docente (no el nombre real).
- Su **progreso** por habilidad (dominio, intentos, aciertos) y sus **respuestas** (el número que dio, si acertó, las pistas y la fecha).
- El estado del juego (monedas, criaturas, ajustes).

**No guarda:** nombre real, correo, contraseña, foto, voz, ubicación ni datos de salud. El alumno entra con una **tarjeta** (código y animal secreto) que imprime el docente.

## Dónde están los datos

| Proveedor | Para qué | Dónde |
| --- | --- | --- |
| Supabase | Base de datos | Frankfurt (Alemania, UE) |
| Brevo | Correo con el enlace de acceso a los adultos | Francia (UE) |
| Cloudflare | Entregar los ficheros de la web | Red mundial; no guarda datos de alumnos |

## Seguridad

- Permisos por fila en la base de datos, comprobados con tests automáticos en cada cambio: cada docente solo ve sus clases y la dirección solo su centro.
- Los adultos entran con un enlace de un solo uso a su correo: no hay contraseñas que robar.
- Registro de accesos que ve la dirección: quién ha entrado y qué ha hecho con los datos.
- Medidas del Esquema Nacional de Seguridad de categoría básica (`ens-categoria-basica.es.md`).
- Aviso al centro de cualquier brecha en 48 horas como máximo.
- Accesible: declaración en `/accesibilidad` (UNE-EN 301549, WCAG 2.1 AA).

## Al terminar el curso

Desde el panel, el docente o la dirección **descargan** el progreso de la clase y la **borran** con las cuentas de sus alumnos. Kalku da un **justificante** para el expediente. Si no, las cuentas sin jugar se borran solas a los 12 meses.

## Papeles para el centro

1. Contrato de encargo de tratamiento (art. 28 RGPD): `contrato-encargo-tratamiento.es.md`, con su anexo de funciones de clase.
2. Evaluación de impacto para adaptar: `eipd-servicio.es.md` y `eipd-funciones-clase.es.md`.
3. Texto para la PGA y carta a las familias: `texto-pga-y-familias.es.md`.
4. Registro de actividades del encargado: `registro-actividades-encargado.es.md`.
5. Política de privacidad: `/privacidad` en la web del juego.

**Precio orientativo:** licencia de centro por curso escolar (de septiembre a agosto), 2 € por alumno, mínimo 99 €, contra factura. Sin renovación automática.

Contacto: [PENDIENTE: correo]

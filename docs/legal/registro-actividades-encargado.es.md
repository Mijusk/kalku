# Registro de actividades de tratamiento del encargado (art. 30.2 RGPD)

> **Borrador pendiente de revisión legal**
> Registro que lleva el titular de Kalku como encargado del tratamiento de los centros educativos. Lo tiene que revisar un abogado; los marcadores `[PENDIENTE: …]` se rellenan con él. Versión: 0.1 (1 de diciembre de 2026). Versión de la política asociada: 0.8.

## 1. Encargado

- **Nombre o razón social:** [PENDIENTE: nombre o razón social del titular de Kalku]
- **NIF:** [PENDIENTE: NIF] · **Dirección:** [PENDIENTE: dirección] · **Contacto:** [PENDIENTE: correo]
- **Delegado de protección de datos:** [PENDIENTE: el abogado indica si hace falta; si no, «no designado»]

## 2. Responsables por cuenta de los que se trata

Los centros educativos que han dado de alta su centro en Kalku y aceptado el contrato de encargo. La lista está en la tabla `school_contracts` (centro, versión del contrato y fecha). Se puede sacar en cualquier momento para una auditoría.

## 3. Categorías de tratamiento

| Tratamiento | Datos | Personas | Tablas |
| --- | --- | --- | --- |
| Juego y progreso del alumno | Identificador anónimo, apodo, estado del juego, dominio por habilidad, respuestas | Alumnado | `auth.users`, `children`, `progress`, `answers` |
| Clases y tarjetas | Nombre del grupo, apodo, huella del código, pista y animal | Alumnado y profesorado | `classes`, `class_students`, `class_children`, `class_login_limits` |
| Cuentas de centro y de docente | Correo del adulto (solo en `auth.users`), rol y centro | Profesorado | `auth.users`, `schools`, `teachers`, `school_contracts` |
| Registro de accesos | Identificador del adulto, acción, hora, clase y números | Profesorado | `adult_access_log` |
| Fin de curso | Exportar y borrar los datos de una clase o del centro, a petición del centro | Alumnado | Las del juego y las clases |

Las cuentas de familia (`families`, `family_children`, `link_codes`, `parental_consents`) no son por cuenta del centro: las crea la familia en casa y su responsable es el titular de Kalku frente a la familia, con su consentimiento.

## 4. Subencargados y transferencias

| Subencargado | Función | Ubicación | Transferencia fuera del EEE |
| --- | --- | --- | --- |
| Supabase | Base de datos y acceso | Frankfurt (Alemania) | No |
| Brevo | Enlaces de acceso por correo a los adultos | Francia | No |
| Cloudflare | Entrega de los ficheros de la web | Red mundial | No se transfieren datos de alumnos: solo sirve ficheros. Empresa de EE. UU. adherida al Marco de Privacidad de Datos UE-EE. UU. [PENDIENTE: el abogado lo comprueba] |

## 5. Medidas técnicas y organizativas (art. 32 RGPD)

- Acceso por identificador anónimo para el alumnado y por enlace de un solo uso al correo para los adultos (sin contraseñas que robar).
- Permisos por fila en la base de datos: cada niño solo lo suyo, cada docente solo sus clases, la dirección solo su centro. Tests automáticos en cada cambio.
- El servidor comprueba cada respuesta; nada del juego se fía del aparato del niño.
- Cifrado en tránsito (HTTPS con HSTS) y en reposo (proveedor); cabeceras de seguridad (CSP sin scripts de terceros).
- Claves secretas solo como secretos del servidor, nunca en el código.
- Sin anuncios, sin analítica ni seguimiento de terceros, sin compras dentro del juego.
- Registro de accesos de los adultos, que ve la dirección del centro; se guarda 2 años.
- Borrado: fin de curso desde el panel, a petición del centro, y automático tras 12 meses sin jugar.
- Copias de seguridad diarias del proveedor (plan de pago de Supabase) [PENDIENTE: activarlo antes del primer centro] y aviso de brechas en 48 horas (contrato).
- Medidas del Esquema Nacional de Seguridad de categoría básica: ver `ens-categoria-basica.es.md`.

## 6. Plazos de conservación

| Dato | Plazo |
| --- | --- |
| Cuenta de alumno de una clase | Hasta el fin de curso que pulse el centro, hasta que el centro lo pida o 12 meses sin jugar |
| Clase y sus tarjetas | Hasta que el docente o la dirección la borren |
| Centro | Hasta que la dirección lo borre o termine el contrato (más 30 días para devolver los datos) |
| Registro de accesos | 2 años |

Fecha de la última revisión: [PENDIENTE]

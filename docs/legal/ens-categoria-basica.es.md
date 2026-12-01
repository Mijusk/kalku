# Esquema Nacional de Seguridad: documentación de categoría básica

> **Borrador pendiente de revisión legal**
> Documentación del sistema Kalku para el Esquema Nacional de Seguridad (Real Decreto 311/2022), que se aplica a los proveedores privados que prestan servicios a centros públicos (art. 2.3). Incluye la categorización, la política de seguridad, el análisis de riesgos, la declaración de aplicabilidad y el borrador de la declaración de conformidad. La tiene que revisar un abogado o un consultor de ENS; los marcadores `[PENDIENTE: …]` se rellenan con él. Versión: 0.1 (1 de diciembre de 2026).

## 1. Sistema y alcance

- **Sistema:** Kalku, juego de matemáticas en la web para alumnado de Primaria, con paneles para docentes y dirección de centro.
- **Servicio que se presta al sector público:** juego y seguimiento del aprendizaje de Matemáticas para los centros educativos que lo contratan.
- **Componentes:** web estática (Cloudflare Pages); base de datos, acceso y funciones del servidor (Supabase, región de Frankfurt); correo a adultos (Brevo, Francia); código en un repositorio con integración continua.
- **Fuera del alcance:** las cuentas de familia creadas en casa, que no se prestan a ninguna administración.

## 2. Categorización (anexo I)

| Dimensión | Nivel | Por qué |
| --- | --- | --- |
| Confidencialidad | Bajo | Datos seudónimos (apodo e identificador anónimo) de progreso en matemáticas; sin nombre real, contacto ni categorías especiales |
| Integridad | Bajo | Un error en el progreso cambia el nivel de los ejercicios, no tiene efectos administrativos ni de evaluación oficial |
| Trazabilidad | Bajo | Hace falta saber qué adulto vio o borró datos, sin consecuencias legales graves |
| Autenticidad | Bajo | Los alumnos entran con tarjeta y los adultos con un enlace a su correo |
| Disponibilidad | Bajo | Si el servicio cae, la clase sigue sin él; el juego guarda en el aparato y envía después |

**Categoría del sistema: BÁSICA.** [PENDIENTE: el consultor confirma la categoría. Si una administración la exige MEDIA en su pliego, hará falta una certificación con una entidad acreditada por ENAC.]

## 3. Política de seguridad

1. **Objetivo:** proteger los datos del alumnado y del profesorado y que el servicio funcione cuando el centro lo necesita.
2. **Principios:** datos mínimos; seguridad por defecto (lo más privado viene encendido); mínimo privilegio (cada persona solo ve lo suyo); prevención antes que reacción; revisión continua.
3. **Roles:** responsable de la información y del servicio: [PENDIENTE: titular de Kalku]. Responsable de la seguridad: [PENDIENTE]. Responsable del sistema: [PENDIENTE]. [PENDIENTE: con una sola persona, el consultor indica cómo cumplir la separación de funciones del art. 13.]
4. **Obligaciones del personal:** confidencialidad firmada, formación básica en seguridad y protección de datos, no sacar datos del sistema salvo a petición del centro.
5. **Revisión:** esta política se revisa una vez al año y cuando cambie algo importante del sistema.

Aprobada por: [PENDIENTE] · Fecha: [PENDIENTE]

## 4. Análisis de riesgos

| Amenaza | Activo | Probabilidad | Impacto | Medidas | Riesgo residual |
| --- | --- | --- | --- | --- | --- |
| Acceso no autorizado a la base de datos | Datos del alumnado | Baja | Medio | Permisos por fila con tests en cada cambio; claves secretas solo en el servidor; funciones del servidor que comprueban quién llama | Bajo |
| Robo de la sesión de un docente | Panel del docente | Baja | Medio | Enlace de un solo uso; sin contraseñas; cerrar sesión; registro de accesos que ve la dirección | Bajo |
| Inyección de código en la web (XSS) | Web | Baja | Medio | Sin HTML con datos del usuario (solo texto); CSP sin scripts de terceros ni en línea | Bajo |
| Vulnerabilidad en una dependencia | Web y servidor | Media | Medio | Pocas dependencias, versiones fijas y revisión de cada cambio | Bajo |
| Caída del proveedor | Servicio | Baja | Bajo | El juego guarda en el aparato y envía al volver; el modo pizarra funciona sin conexión | Bajo |
| Pérdida de datos | Progreso | Baja | Bajo | Copias diarias del proveedor (plan de pago de Supabase) | Bajo |
| Error humano al borrar | Datos de una clase | Media | Medio | Hay que escribir BORRAR; justificante; las cuentas de familia no se borran con la clase | Bajo |
| Uso indebido por el propio proveedor | Datos del alumnado | Baja | Alto | Prohibido por contrato; sin analítica ni publicidad en el código; registro de accesos | Bajo |

## 5. Declaración de aplicabilidad (anexo II, categoría básica)

| Medida | Cómo se cumple | Estado |
| --- | --- | --- |
| org.1 Política de seguridad | Apartado 3 de este documento | Pendiente de aprobar |
| org.2 Normativa de seguridad | Reglas del repositorio (`CLAUDE.md`): datos mínimos, sin `any`, sin analítica, claves fuera del código | Cumple |
| org.3 Procedimientos | Migraciones con tests en la CI; despliegue automático al fusionar; renovación de claves | Cumple |
| org.4 Autorización | Cada cambio pasa por un pull request revisado y la CI | Cumple |
| op.pl.1 Análisis de riesgos | Apartado 4 | Cumple |
| op.pl.2 Arquitectura | Apartado 1; `STRUCTURE.md` | Cumple |
| op.pl.3 Adquisición | Proveedores en la UE, con contrato de encargo | Cumple |
| op.acc.1 Identificación | Alumno con identificador anónimo; adulto con su correo | Cumple |
| op.acc.2 Requisitos de acceso | Permisos por fila en la base de datos | Cumple |
| op.acc.4 Gestión de derechos | Docente: sus clases; dirección: su centro; alumno: lo suyo | Cumple |
| op.acc.5 Autenticación (usuarios externos) | Enlace de un solo uso al correo; tarjeta con bloqueo tras intentos fallidos | Cumple |
| op.acc.6 Autenticación (usuarios de la organización) | Cuenta del proveedor con doble factor | [PENDIENTE: Luis activa el doble factor en Supabase, Cloudflare, GitHub y Brevo] |
| op.exp.1 Inventario de activos | Apartado 1 y `STRUCTURE.md` | Cumple |
| op.exp.2 Configuración de seguridad | Cabeceras de seguridad, RLS forzada, funciones con `search_path` vacío | Cumple |
| op.exp.3 Gestión de la configuración | Todo en el repositorio; la base de datos solo cambia con migraciones | Cumple |
| op.exp.4 Mantenimiento y actualizaciones | Versiones fijas y actualización revisada | Cumple |
| op.exp.6 Protección frente a código dañino | Sin scripts de terceros; dependencias revisadas | Cumple |
| op.exp.7 Gestión de incidentes | Aviso al centro en 48 horas (contrato) | [PENDIENTE: procedimiento escrito de incidentes] |
| op.exp.8 Registro de actividad | Registro de accesos de los adultos (2 años) y registros del proveedor | Cumple |
| op.exp.10 Protección de claves | Secretos solo en el servidor y en la CI; caducan y se renuevan | Cumple |
| op.ext.1 Contratación y acuerdos | Contrato de encargo con el centro; condiciones de los subencargados | Cumple |
| op.ext.4 Interconexión | Solo HTTPS con Supabase | Cumple |
| op.nub.1 Servicios en la nube | Proveedores con certificaciones propias (SOC 2 en Supabase; ISO 27001 en Cloudflare) [PENDIENTE: comprobar las vigentes] | Cumple |
| op.mon.1 Detección de intrusión | Avisos del proveedor; bloqueo de intentos de tarjeta | Parcial |
| op.mon.2 Métricas | [PENDIENTE: informe anual de incidentes y accesos] | Pendiente |
| mp.if Instalaciones | Delegado en los proveedores (centros de datos certificados) | Cumple |
| mp.per.2–4 Personal | Confidencialidad, concienciación y formación | [PENDIENTE: firmar y hacer la formación] |
| mp.eq.1–3 Equipos | Ordenador del titular con bloqueo y disco cifrado | [PENDIENTE: comprobarlo] |
| mp.com.1–3 Comunicaciones | HTTPS en todo, HSTS | Cumple |
| mp.si Soportes | No se usan soportes extraíbles con datos | Cumple |
| mp.sw.1–2 Aplicaciones | Desarrollo con tests y revisión; aceptación en vista previa antes de publicar | Cumple |
| mp.info.1 Datos personales | Contrato de encargo, EIPD, política de privacidad | Cumple |
| mp.info.6 Copias de seguridad | Copias diarias del proveedor, que incluye el plan de pago de Supabase | [PENDIENTE: pasar a ese plan antes del primer centro] |
| mp.s.1 Correo | Solo correos de acceso y resumen semanal, sin seguimiento | Cumple |
| mp.s.2 Servicios web | CSP, sin iframes de otros, sin HTML con datos del usuario | Cumple |

## 6. Borrador de declaración de conformidad

> D./D.ª [PENDIENTE: nombre], como [PENDIENTE: cargo] de [PENDIENTE: nombre o razón social], con NIF [PENDIENTE: NIF], **declara** que el sistema de información Kalku, de categoría BÁSICA, es conforme con el Esquema Nacional de Seguridad (Real Decreto 311/2022), según la autoevaluación del [PENDIENTE: fecha], y que se revisará al menos cada dos años.
>
> En [PENDIENTE: ciudad], a [PENDIENTE: fecha]. Firma: [PENDIENTE]

La declaración se puede firmar cuando estén cerrados los `[PENDIENTE]` de la tabla del apartado 5.

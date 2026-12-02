# Docentes: entrar con Google o Microsoft (#159)

El código ya está en el juego, pero **apagado**. Los botones «Entrar con Google» y «Entrar con Microsoft» solo salen en `/docentes` cuando se hacen estos pasos. Son unos 30 minutos y solo los puede hacer Luis, porque hay que entrar con sus cuentas. Claude puede ir rellenando contigo los formularios desde el navegador y parar antes de cada «Crear» o «Guardar».

En todo lo que sigue, `TU-PROYECTO` es el identificador de Supabase: lo que va antes de `.supabase.co` en Supabase → Project Settings → API → Project URL.

La dirección de vuelta es la misma para Google y para Microsoft:

```
https://TU-PROYECTO.supabase.co/auth/v1/callback
```

## 1. Google (Google Workspace for Education)

1. Entra en [console.cloud.google.com](https://console.cloud.google.com) con el correo del proyecto y crea un proyecto nuevo con el nombre «Kalku».
2. Ve a **APIs y servicios → Pantalla de consentimiento de OAuth**:
   - Tipo de usuario: **Externo**.
   - Nombre de la aplicación: «Kalku». Correo de asistencia: el del proyecto.
   - Dominios autorizados: `supabase.co` y `pages.dev` (y `kalkujuego.com` cuando lo tengas).
   - Enlaces: política de privacidad `https://kalku-6ty.pages.dev/privacidad`.
   - Permisos: solo `openid` y `.../auth/userinfo.email`. **No** añadas `profile`.
   - Publica la aplicación («En producción»). Con solo esos permisos Google no pide revisión.
3. Ve a **Credenciales → Crear credenciales → ID de cliente de OAuth**:
   - Tipo: **Aplicación web**. Nombre: «Kalku docentes».
   - URI de redirección autorizados: la dirección de vuelta de arriba.
4. Copia el **ID de cliente** y el **secreto**. No los pegues en el chat ni en GitHub.

## 2. Microsoft (Microsoft 365 Educación)

1. Entra en [entra.microsoft.com](https://entra.microsoft.com) → **Aplicaciones → Registros de aplicaciones → Nuevo registro**:
   - Nombre: «Kalku docentes».
   - Tipos de cuenta: **Cuentas de cualquier directorio de organización** (las de los centros). No hace falta permitir cuentas personales.
   - URI de redirección: plataforma **Web** y la dirección de vuelta de arriba.
2. En **Certificados y secretos → Nuevo secreto de cliente**: 24 meses. Apunta cuándo caduca (Claude te avisará antes).
3. En **Configuración de token → Agregar notificación opcional → ID**: marca `email` y `xms_edov`.
4. En **Permisos de API**, deja solo `openid` y `email` de Microsoft Graph.
5. Copia el **Id. de aplicación (cliente)** y el **valor del secreto**.

## 3. Supabase

En **Authentication → Sign In / Providers**:

- **Google**: actívalo y pega el ID de cliente y el secreto.
- **Azure**: actívalo, pega el Id. de aplicación y el secreto, y en *Azure Tenant URL* escribe `https://login.microsoftonline.com/organizations`.

En **Authentication → URL Configuration → Redirect URLs**, comprueba que están:

```
https://kalku-6ty.pages.dev/docentes*
https://*.kalku-6ty.pages.dev/docentes*
```

## 4. Cloudflare Pages

En el proyecto `kalku` → **Settings → Variables and Secrets**, añade en *Production* y en *Preview*:

```
VITE_TEACHER_OAUTH = google,microsoft
```

Luego vuelve a desplegar (o espera a la siguiente fusión). Si solo has hecho uno de los dos, pon solo ese (`google` o `microsoft`).

## Qué datos llegan

Google y Microsoft mandan el correo, el nombre y la foto de la cuenta. Kalku borra el nombre y la foto antes de guardarlos (migración `20261210100000_docentes_google_microsoft.sql`) y se queda solo con el correo y el identificador del proveedor, igual que con el enlace por correo. Los alumnos siguen entrando con su tarjeta y su animal, sin cuenta.

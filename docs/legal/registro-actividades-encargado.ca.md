# Registre d’activitats de tractament de l’encarregat (art. 30.2 RGPD)

> **Esborrany pendent de revisió legal**
> Registre que porta el titular de Kalku com a encarregat del tractament dels centres educatius. L’ha de revisar un advocat; els marcadors `[PENDENT: …]` s’omplen amb ell. Versió: 0.1 (1 de desembre de 2026). Versió de la política associada: 0.7.

## 1. Encarregat

- **Nom o raó social:** [PENDENT: nom o raó social del titular de Kalku]
- **NIF:** [PENDENT: NIF] · **Adreça:** [PENDENT: adreça] · **Contacte:** [PENDENT: correu]
- **Delegat de protecció de dades:** [PENDENT: l’advocat indica si cal; si no, «no designat»]

## 2. Responsables per compte dels quals es tracta

Els centres educatius que han donat d’alta el seu centre a Kalku i han acceptat el contracte d’encàrrec. La llista és a la taula `school_contracts` (centre, versió del contracte i data). Es pot treure en qualsevol moment per a una auditoria.

## 3. Categories de tractament

| Tractament | Dades | Persones | Taules |
| --- | --- | --- | --- |
| Joc i progrés de l’alumne | Identificador anònim, malnom, estat del joc, domini per habilitat, respostes | Alumnat | `auth.users`, `children`, `progress`, `answers` |
| Classes i targetes | Nom del grup, malnom, empremta del codi, pista i animal | Alumnat i professorat | `classes`, `class_students`, `class_children`, `class_login_limits` |
| Comptes de centre i de docent | Correu de l’adult (només a `auth.users`), rol i centre | Professorat | `auth.users`, `schools`, `teachers`, `school_contracts` |
| Registre d’accessos | Identificador de l’adult, acció, hora, classe i números | Professorat | `adult_access_log` |
| Final de curs | Exportar i esborrar les dades d’una classe o del centre, a petició del centre | Alumnat | Les del joc i les classes |

Els comptes de família (`families`, `family_children`, `link_codes`, `parental_consents`) no són per compte del centre: els crea la família a casa i el seu responsable és el titular de Kalku davant la família, amb el seu consentiment.

## 4. Subencarregats i transferències

| Subencarregat | Funció | Ubicació | Transferència fora de l’EEE |
| --- | --- | --- | --- |
| Supabase | Base de dades i accés | Frankfurt (Alemanya) | No |
| Brevo | Enllaços d’accés per correu als adults | França | No |
| Cloudflare | Lliurament dels fitxers del web | Xarxa mundial | No es transfereixen dades d’alumnes: només serveix fitxers. Empresa dels EUA adherida al Marc de Privadesa de Dades UE-EUA [PENDENT: l’advocat ho comprova] |

## 5. Mesures tècniques i organitzatives (art. 32 RGPD)

- Accés per identificador anònim per a l’alumnat i per enllaç d’un sol ús al correu per als adults (sense contrasenyes que robar).
- Permisos per fila a la base de dades: cada infant només el seu, cada docent només les seves classes, la direcció només el seu centre. Tests automàtics a cada canvi.
- El servidor comprova cada resposta; res del joc es refia de l’aparell de l’infant.
- Xifratge en trànsit (HTTPS amb HSTS) i en repòs (proveïdor); capçaleres de seguretat (CSP sense scripts de tercers).
- Claus secretes només com a secrets del servidor, mai al codi.
- Sense anuncis, sense analítica ni seguiment de tercers, sense compres dins del joc.
- Registre d’accessos dels adults, que veu la direcció del centre; es guarda 2 anys.
- Esborrat: final de curs des del panell, a petició del centre, i automàtic després de 12 mesos sense jugar.
- Còpies de seguretat diàries del proveïdor (pla de pagament de Supabase) [PENDENT: activar-lo abans del primer centre] i avís de bretxes en 48 hores (contracte).
- Mesures de l’Esquema Nacional de Seguretat de categoria bàsica: vegeu `ens-categoria-basica.ca.md`.

## 6. Terminis de conservació

| Dada | Termini |
| --- | --- |
| Compte d’alumne d’una classe | Fins al final de curs que premi el centre, fins que el centre ho demani o 12 mesos sense jugar |
| Classe i les seves targetes | Fins que el docent o la direcció l’esborrin |
| Centre | Fins que la direcció l’esborri o s’acabi el contracte (més 30 dies per retornar les dades) |
| Registre d’accessos | 2 anys |

Data de l’última revisió: [PENDENT]

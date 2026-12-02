# Kalku en una pàgina, per a la direcció i el DPD del centre

> **Esborrany pendent de revisió legal**
> Resum per a centres educatius. El que diu és al contracte d’encàrrec, l’avaluació d’impacte i la política de privacitat (versió 0.8), que són els que valen. Versió: 0.1 (1 de desembre de 2026).

**Què és:** un joc de matemàtiques per a Primària, en català i castellà, lligat al currículum (Decret 175/2022 i Reial decret 157/2022). Cada atac del joc es guanya resolent un exercici al nivell de l’infant.

## El que Kalku no fa mai

- **Sense anuncis.** Ni al joc ni als panells.
- **Sense compres dins del joc.** Res que doni avantatge es compra: només s’avança aprenent.
- **Sense analítica ni seguiment de tercers.** Ni píxels, ni galetes de publicitat, ni eines d’estadístiques d’altres empreses.
- **Sense fer servir les dades per a finalitats pròpies.** Ni perfils, ni publicitat, ni venda, ni «millorar el producte» amb les dades dels alumnes.
- **Sense xat ni contacte entre infants.** Cap infant veu el que ha fet un altre infant concret.
- **Sense castigar l’error.** Fallar no treu res i ser lent no resta.

## Quines dades guarda de cada alumne

- Un identificador anònim i el **malnom** que posa el docent (no el nom real).
- El seu **progrés** per habilitat (domini, intents, encerts) i les seves **respostes** (el número que va donar, si va encertar, les pistes i la data).
- L’estat del joc (monedes, criatures, ajustos).

**No guarda:** nom real, correu, contrasenya, foto, veu, ubicació ni dades de salut. L’alumne entra amb una **targeta** (codi i animal secret) que imprimeix el docent.

## On són les dades

| Proveïdor | Per a què | On |
| --- | --- | --- |
| Supabase | Base de dades | Frankfurt (Alemanya, UE) |
| Brevo | Correu amb l’enllaç d’accés als adults | França (UE) |
| Cloudflare | Lliurar els fitxers del web | Xarxa mundial; no guarda dades d’alumnes |

## Seguretat

- Permisos per fila a la base de dades, comprovats amb tests automàtics a cada canvi: cada docent només veu les seves classes i la direcció només el seu centre.
- Els adults entren amb un enllaç d’un sol ús al seu correu: no hi ha contrasenyes que robar.
- Registre d’accessos que veu la direcció: qui ha entrat i què ha fet amb les dades.
- Mesures de l’Esquema Nacional de Seguretat de categoria bàsica (`ens-categoria-basica.ca.md`).
- Avís al centre de qualsevol bretxa en 48 hores com a màxim.
- Accessible: declaració a `/accesibilidad` (UNE-EN 301549, WCAG 2.1 AA).

## En acabar el curs

Des del panell, el docent o la direcció **descarreguen** el progrés de la classe i l’**esborren** amb els comptes dels seus alumnes. Kalku dona un **justificant** per a l’expedient. Si no, els comptes sense jugar s’esborren sols als 12 mesos.

## Papers per al centre

1. Contracte d’encàrrec de tractament (art. 28 RGPD): `contrato-encargo-tratamiento.ca.md`, amb el seu annex de funcions de classe.
2. Avaluació d’impacte per adaptar: `eipd-servicio.ca.md` i `eipd-funciones-clase.ca.md`.
3. Text per a la PGA i carta a les famílies: `texto-pga-y-familias.ca.md`.
4. Registre d’activitats de l’encarregat: `registro-actividades-encargado.ca.md`.
5. Política de privacitat: `/privacidad` al web del joc.

**Preu orientatiu:** llicència de centre per curs escolar (de setembre a agost), 2 € per alumne, mínim 99 €, contra factura. Sense renovació automàtica.

Contacte: [PENDENT: correu]

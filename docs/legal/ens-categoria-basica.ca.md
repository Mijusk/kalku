# Esquema Nacional de Seguretat: documentació de categoria bàsica

> **Esborrany pendent de revisió legal**
> Documentació del sistema Kalku per a l’Esquema Nacional de Seguretat (Reial decret 311/2022), que s’aplica als proveïdors privats que presten serveis a centres públics (art. 2.3). Inclou la categorització, la política de seguretat, l’anàlisi de riscos, la declaració d’aplicabilitat i l’esborrany de la declaració de conformitat. L’ha de revisar un advocat o un consultor d’ENS; els marcadors `[PENDENT: …]` s’omplen amb ell. Versió: 0.1 (1 de desembre de 2026).

## 1. Sistema i abast

- **Sistema:** Kalku, joc de matemàtiques al web per a alumnat de Primària, amb panells per a docents i direcció de centre.
- **Servei que es presta al sector públic:** joc i seguiment de l’aprenentatge de Matemàtiques per als centres educatius que el contracten.
- **Components:** web estàtic (Cloudflare Pages); base de dades, accés i funcions del servidor (Supabase, regió de Frankfurt); correu als adults (Brevo, França); codi en un repositori amb integració contínua.
- **Fora de l’abast:** els comptes de família creats a casa, que no es presten a cap administració.

## 2. Categorització (annex I)

| Dimensió | Nivell | Per què |
| --- | --- | --- |
| Confidencialitat | Baix | Dades pseudònimes (malnom i identificador anònim) de progrés en matemàtiques; sense nom real, contacte ni categories especials |
| Integritat | Baix | Un error en el progrés canvia el nivell dels exercicis, no té efectes administratius ni d’avaluació oficial |
| Traçabilitat | Baix | Cal saber quin adult va veure o esborrar dades, sense conseqüències legals greus |
| Autenticitat | Baix | Els alumnes entren amb targeta i els adults amb un enllaç al seu correu |
| Disponibilitat | Baix | Si el servei cau, la classe continua sense; el joc guarda a l’aparell i envia després |

**Categoria del sistema: BÀSICA.** [PENDENT: el consultor confirma la categoria. Si una administració l’exigeix MITJANA al seu plec, caldrà una certificació amb una entitat acreditada per ENAC.]

## 3. Política de seguretat

1. **Objectiu:** protegir les dades de l’alumnat i del professorat i que el servei funcioni quan el centre el necessita.
2. **Principis:** dades mínimes; seguretat per defecte (el més privat ve activat); mínim privilegi (cada persona només veu el que és seu); prevenció abans que reacció; revisió contínua.
3. **Rols:** responsable de la informació i del servei: [PENDENT: titular de Kalku]. Responsable de la seguretat: [PENDENT]. Responsable del sistema: [PENDENT]. [PENDENT: amb una sola persona, el consultor indica com complir la separació de funcions de l’art. 13.]
4. **Obligacions del personal:** confidencialitat signada, formació bàsica en seguretat i protecció de dades, no treure dades del sistema llevat que ho demani el centre.
5. **Revisió:** aquesta política es revisa un cop l’any i quan canviï alguna cosa important del sistema.

Aprovada per: [PENDENT] · Data: [PENDENT]

## 4. Anàlisi de riscos

| Amenaça | Actiu | Probabilitat | Impacte | Mesures | Risc residual |
| --- | --- | --- | --- | --- | --- |
| Accés no autoritzat a la base de dades | Dades de l’alumnat | Baixa | Mitjà | Permisos per fila amb tests a cada canvi; claus secretes només al servidor; funcions del servidor que comproven qui crida | Baix |
| Robatori de la sessió d’un docent | Panell del docent | Baixa | Mitjà | Enllaç d’un sol ús; sense contrasenyes; tancar sessió; registre d’accessos que veu la direcció | Baix |
| Injecció de codi al web (XSS) | Web | Baixa | Mitjà | Sense HTML amb dades de l’usuari (només text); CSP sense scripts de tercers ni en línia | Baix |
| Vulnerabilitat en una dependència | Web i servidor | Mitjana | Mitjà | Poques dependències, versions fixes i revisió de cada canvi | Baix |
| Caiguda del proveïdor | Servei | Baixa | Baix | El joc guarda a l’aparell i envia quan torna la connexió; el mode pissarra funciona sense connexió | Baix |
| Pèrdua de dades | Progrés | Baixa | Baix | Còpies diàries del proveïdor (pla de pagament de Supabase) | Baix |
| Error humà en esborrar | Dades d’una classe | Mitjana | Mitjà | Cal escriure ESBORRAR; justificant; els comptes de família no s’esborren amb la classe | Baix |
| Ús indegut pel mateix proveïdor | Dades de l’alumnat | Baixa | Alt | Prohibit per contracte; sense analítica ni publicitat al codi; registre d’accessos | Baix |

## 5. Declaració d’aplicabilitat (annex II, categoria bàsica)

| Mesura | Com es compleix | Estat |
| --- | --- | --- |
| org.1 Política de seguretat | Apartat 3 d’aquest document | Pendent d’aprovar |
| org.2 Normativa de seguretat | Regles del repositori (`CLAUDE.md`): dades mínimes, sense `any`, sense analítica, claus fora del codi | Compleix |
| org.3 Procediments | Migracions amb tests a la CI; desplegament automàtic en fusionar; renovació de claus | Compleix |
| org.4 Autorització | Cada canvi passa per un pull request revisat i la CI | Compleix |
| op.pl.1 Anàlisi de riscos | Apartat 4 | Compleix |
| op.pl.2 Arquitectura | Apartat 1; `STRUCTURE.md` | Compleix |
| op.pl.3 Adquisició | Proveïdors a la UE, amb contracte d’encàrrec | Compleix |
| op.acc.1 Identificació | Alumne amb identificador anònim; adult amb el seu correu | Compleix |
| op.acc.2 Requisits d’accés | Permisos per fila a la base de dades | Compleix |
| op.acc.4 Gestió de drets | Docent: les seves classes; direcció: el seu centre; alumne: el que és seu | Compleix |
| op.acc.5 Autenticació (usuaris externs) | Enllaç d’un sol ús al correu; targeta amb bloqueig després d’intents fallits | Compleix |
| op.acc.6 Autenticació (usuaris de l’organització) | Compte del proveïdor amb doble factor | [PENDENT: en Luis activa el doble factor a Supabase, Cloudflare, GitHub i Brevo] |
| op.exp.1 Inventari d’actius | Apartat 1 i `STRUCTURE.md` | Compleix |
| op.exp.2 Configuració de seguretat | Capçaleres de seguretat, RLS forçada, funcions amb `search_path` buit | Compleix |
| op.exp.3 Gestió de la configuració | Tot al repositori; la base de dades només canvia amb migracions | Compleix |
| op.exp.4 Manteniment i actualitzacions | Versions fixes i actualització revisada | Compleix |
| op.exp.6 Protecció davant codi maliciós | Sense scripts de tercers; dependències revisades | Compleix |
| op.exp.7 Gestió d’incidents | Avís al centre en 48 hores (contracte) | [PENDENT: procediment escrit d’incidents] |
| op.exp.8 Registre d’activitat | Registre d’accessos dels adults (2 anys) i registres del proveïdor | Compleix |
| op.exp.10 Protecció de claus | Secrets només al servidor i a la CI; caduquen i es renoven | Compleix |
| op.ext.1 Contractació i acords | Contracte d’encàrrec amb el centre; condicions dels subencarregats | Compleix |
| op.ext.4 Interconnexió | Només HTTPS amb Supabase | Compleix |
| op.nub.1 Serveis al núvol | Proveïdors amb certificacions pròpies (SOC 2 a Supabase; ISO 27001 a Cloudflare) [PENDENT: comprovar les vigents] | Compleix |
| op.mon.1 Detecció d’intrusió | Avisos del proveïdor; bloqueig d’intents de targeta | Parcial |
| op.mon.2 Mètriques | [PENDENT: informe anual d’incidents i accessos] | Pendent |
| mp.if Instal·lacions | Delegat als proveïdors (centres de dades certificats) | Compleix |
| mp.per.2–4 Personal | Confidencialitat, conscienciació i formació | [PENDENT: signar i fer la formació] |
| mp.eq.1–3 Equips | Ordinador del titular amb bloqueig i disc xifrat | [PENDENT: comprovar-ho] |
| mp.com.1–3 Comunicacions | HTTPS a tot arreu, HSTS | Compleix |
| mp.si Suports | No es fan servir suports extraïbles amb dades | Compleix |
| mp.sw.1–2 Aplicacions | Desenvolupament amb tests i revisió; acceptació en vista prèvia abans de publicar | Compleix |
| mp.info.1 Dades personals | Contracte d’encàrrec, AIPD, política de privacitat | Compleix |
| mp.info.6 Còpies de seguretat | Còpies diàries del proveïdor, que inclou el pla de pagament de Supabase | [PENDENT: passar a aquest pla abans del primer centre] |
| mp.s.1 Correu | Només correus d’accés i resum setmanal, sense seguiment | Compleix |
| mp.s.2 Serveis web | CSP, sense iframes d’altres, sense HTML amb dades de l’usuari | Compleix |

## 6. Esborrany de declaració de conformitat

> En/Na [PENDENT: nom], com a [PENDENT: càrrec] de [PENDENT: nom o raó social], amb NIF [PENDENT: NIF], **declara** que el sistema d’informació Kalku, de categoria BÀSICA, és conforme amb l’Esquema Nacional de Seguretat (Reial decret 311/2022), segons l’autoavaluació del [PENDENT: data], i que es revisarà com a mínim cada dos anys.
>
> A [PENDENT: ciutat], a [PENDENT: data]. Signatura: [PENDENT]

La declaració es pot signar quan estiguin tancats els `[PENDENT]` de la taula de l’apartat 5.

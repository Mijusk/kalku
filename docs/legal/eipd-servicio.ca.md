# Avaluació d’impacte (AIPD): Kalku al centre

> **Esborrany pendent de revisió legal**
> Esborrany d’avaluació d’impacte relativa a la protecció de dades (art. 35 RGPD) del servei Kalku complet, perquè el centre l’adapti amb el seu delegat de protecció de dades. Completa l’AIPD de les funcions de classe (`eipd-funciones-clase.ca.md`). L’ha de revisar un advocat; els marcadors `[PENDENT: …]` s’omplen amb ell i amb el centre. Versió: 0.1 (1 de desembre de 2026). Versió de la política associada: 0.8.

## 1. Què s’avalua

Kalku és un joc de matemàtiques per a alumnat de 6 a 12 anys. Cada atac del joc es guanya resolent un exercici al seu nivell. El centre el fa servir amb comptes de classe: el docent crea la classe, imprimeix una targeta per alumne (codi i animal secret) i l’alumne hi entra amb ella, sense correu ni contrasenya.

| Part del servei | Què fa | Tracta dades al servidor? |
| --- | --- | --- |
| Joc de l’alumne | Exercicis al seu nivell, pistes, progrés per habilitat | Sí: progrés i respostes, amb un identificador anònim |
| Classes i targetes | El docent crea la classe i els malnoms; imprimeix les targetes | Sí: malnom, empremta del codi i animal |
| Panell del docent i de la direcció | Progrés de la classe per habilitat, proves de cap, informe per criteri del currículum | Sí: només llegeix el que hi ha a dalt |
| Funcions de classe | Estona de classe, repte de la setmana, mode pissarra i diplomes | Vegeu `eipd-funciones-clase.ca.md` |
| Final de curs | Descarregar la classe i esborrar-la amb els comptes dels seus alumnes; justificant | Sí: esborra |
| Registre d’accessos | Quin adult ha entrat i què ha fet amb les dades | Sí: només dades d’adults |
| Compte de família (fora del centre) | La família guarda el progrés a casa amb el seu correu i el seu consentiment | Sí, però el responsable és la família, no el centre |

## 2. Per què es fa

Són dades de menors, un col·lectiu vulnerable, en un servei al núvol. Les autoritats de protecció de dades demanen una avaluació prèvia a l’ús de qualsevol plataforma educativa amb dades de menors ([principis de març de 2026](https://www.aepd.es/documento/apd-plataformas-educativas-administraciones-centros.pdf)). [PENDENT: l’advocat i el DPD del centre confirmen si és obligatòria en el seu cas.]

## 3. Descripció del tractament

- **Responsable:** el centre educatiu. **Encarregat:** el titular de Kalku, segons el contracte d’encàrrec (`contrato-encargo-tratamiento.ca.md`).
- **Finalitat:** que l’alumnat practiqui matemàtiques al seu nivell i que el docent sàpiga què reforçar. Res més: ni publicitat, ni perfils comercials, ni analítica per a finalitats pròpies, ni venda de dades.
- **Persones afectades:** alumnat del centre que fa servir Kalku i professorat que el gestiona.
- **On:** base de dades a Supabase, regió de Frankfurt (Alemanya, UE). El web se serveix des de Cloudflare, que només lliura els fitxers del joc i no guarda dades dels alumnes. Els correus als adults surten per Brevo (França, UE).

### Dades que es guarden al servidor

| Taula | Què guarda | De qui |
| --- | --- | --- |
| `auth.users` | Identificador anònim de l’alumne; correu i identificador de l’adult | Alumnat i adults |
| `children` | Identificador, malnom, data, última activitat, estat del joc (monedes, gemmes, criatures, ajustos) | Alumnat |
| `progress` | Domini, intents i encerts per habilitat | Alumnat |
| `answers` | Cada resposta: llavor de l’exercici, número donat, si va ser correcta, pistes i data | Alumnat |
| `classes` | Nom del grup, docent i l’última estona de classe | Professorat |
| `class_students` | Malnom, empremta del codi de la targeta, pista de dues lletres i animal secret | Alumnat |
| `class_children` | Quin alumne és a quina classe | Alumnat |
| `class_login_limits` | Intents fallits de codi per classe (sense dades de persones) | Cap |
| `schools` | Nom del centre i empremta del codi per unir-s’hi | Centre |
| `teachers` | Quin adult és docent o director i de quin centre | Professorat |
| `school_contracts` | Quina versió del contracte va acceptar el centre, qui (per id) i quan | Professorat |
| `adult_access_log` | Quin adult (per id) va entrar, exportar o esborrar dades, quan i a quants alumnes va afectar | Professorat |
| `families`, `family_children`, `link_codes`, `parental_consents` | Compte de família i consentiment dels pares. Només si la família el crea a casa | Famílies |

**No es tracta de l’alumnat:** nom real, cognoms, correu, foto, veu, ubicació, adreça IP desada, dades de salut ni cap categoria especial (art. 9 RGPD). El malnom el posa el docent; el panell avisa si sembla un nom i cognom.

### Qui veu què

- **Alumne:** el seu progrés i la seva partida.
- **Docent:** el progrés per habilitat i les proves de les seves classes. Mai les respostes soltes.
- **Direcció del centre:** el mateix de totes les classes del centre i el registre d’accessos del centre.
- **Altres alumnes:** res d’un infant concret (només totals de la classe en les funcions de classe).
- **Titular de Kalku:** accés tècnic a la base de dades per mantenir el servei, amb permisos per fila i sense fer servir les dades per a res més.

## 4. Necessitat i proporcionalitat

- **Minimització:** l’alumne no té correu ni contrasenya; la targeta només guarda una empremta del codi. El progrés és el mínim perquè cada infant jugui al seu nivell (objectiu: entre el 70 % i el 85 % d’encerts).
- **Base jurídica:** la funció educativa del centre i el contracte d’encàrrec (art. 28 RGPD). [PENDENT: l’advocat confirma la base exacta segons la comunitat autònoma.]
- **Per defecte el més privat:** les funcions de classe vénen desactivades o només funcionen si el docent les engega. No hi ha xat, ni perfils públics, ni classificacions entre infants.
- **Conservació:** el compte d’un alumne s’esborra quan el centre acaba el curs des del panell, quan ho demana el centre, o després de 12 mesos sense jugar. El registre d’accessos s’esborra als 2 anys.
- **Drets:** el centre atén els drets de les famílies; l’encarregat l’ajuda (exportar i esborrar des del panell, o per correu a [PENDENT: correu]).
- **Transparència:** política de privacitat en castellà i català a `/privacidad` i text per a les famílies a `texto-pga-y-familias.ca.md`.

## 5. Riscos i mesures

| Risc | Probabilitat | Impacte | Mesures | Risc que queda |
| --- | --- | --- | --- | --- |
| Accés d’algú de fora a les dades | Baixa | Alt | Permisos per fila a la base de dades (cada alumne només el seu, cada docent només les seves classes), comprovats amb tests a cada canvi; xifratge en trànsit i en repòs; capçaleres de seguretat al web; claus secretes només al servidor | Baix |
| Que un docent vegi dades d’una classe que no és seva | Baixa | Mitjà | Cada funció del servidor comprova la classe; registre d’accessos que veu la direcció | Baix |
| Que s’identifiqui un infant pel malnom | Mitjana | Mitjà | Avís si el malnom sembla nom i cognom; el contracte prohibeix al centre posar noms reals | Baix |
| Que algú entri amb la targeta d’un altre | Mitjana | Baix | Codi i animal secret; bloqueig després de diversos intents; el docent regenera el codi si es perd | Baix |
| Que les dades es facin servir per a una altra cosa (publicitat, millorar el producte, perfils) | Baixa | Alt | Prohibit al contracte; sense anuncis ni analítica de tercers al codi; sense compres dins del joc | Baix |
| Transferències fora de la UE | Baixa | Mitjà | Base de dades i correu a la UE; Cloudflare només lliura fitxers del joc (sense dades d’alumnes) i està adherida al Marc de Privadesa de Dades UE-EUA [PENDENT: l’advocat ho comprova] | Baix |
| Que les dades es quedin en acabar | Mitjana | Mitjà | Botó de final de curs que esborra la classe i els comptes, amb justificant; esborrat després de 12 mesos sense jugar | Baix |
| Bretxa de seguretat | Baixa | Alt | Avís al centre en 48 hores com a màxim (contracte); registre d’accessos; còpies diàries del proveïdor | Baix |
| Pressió o ansietat per les notes | Baixa | Mitjà | Fallar no treu res; ser lent no resta; sense comparacions entre infants | Baix |

## 6. El que queda fora

- El compte de família, que el crea la família a casa amb el seu consentiment: el responsable és la família.
- Qualsevol funció que mostri alguna cosa d’un infant a altres infants (per exemple, duels entre alumnes). Necessitaria un annex nou i una altra avaluació.

## 7. Conclusió

Amb les mesures descrites, el risc que queda és baix i el servei es pot fer servir al centre quan l’advocat revisi aquest esborrany i el DPD del centre el validi. Es revisa si canvien les funcions o les dades, i com a mínim cada curs.

Centre: [PENDENT: nom del centre] · Revisat per: [PENDENT: advocat] · Delegat de protecció de dades del centre: [PENDENT] · Data: [PENDENT]

# Avaluació d’impacte (AIPD): mapa de classe en directe i la Rotllana

> **Esborrany pendent de revisió legal**
> Esborrany d’avaluació d’impacte relativa a la protecció de dades (art. 35 RGPD) per a les funcions en què un infant veu altres infants de la seva classe. Completa `eipd-servicio.ca.md` i `eipd-funciones-clase.ca.md`, que deixaven fora aquestes funcions. L’ha de revisar un advocat; els marcadors `[PENDENT: …]` s’omplen amb ell i amb el centre. Versió: 0.1 (28 de desembre de 2026). Versió de la política associada: [PENDENT: la que es publiqui amb aquestes funcions].

**Estat: avui no es pot fer servir amb infants.** Hi ha una sala de prova per a adults. L’apartat 7 diu què falta per construir i per signar.

## 1. Què s’avalua

| Funció | Què fa |
| --- | --- |
| Mapa de classe | Fins a 40 alumnes de la mateixa classe veuen els seus personatges caminar pel mateix mapa mentre cadascun juga al seu aire |
| Sis frases | «Hola!», «Com vas?», «Juguem?», «Que xulo!», «Ara no, després!» i «Adéu!». A «Com vas?» es respon, si es vol, amb una de tres caretes (content, concentrat, cansat). No es pot escriure ni parlar |
| La Rotllana | Duel d’estratègia entre dos companys que accepten jugar. Cadascun fa comptes del seu nivell |

No hi entra res de fora de la classe: ni altres classes, ni altres centres, ni jugar entre companys des de casa. Cadascuna d’aquestes coses necessitaria una altra avaluació.

## 2. Per què es fa

- Els principis de les autoritats de protecció de dades per a plataformes educatives (març de 2026) demanen l’avaluació abans de posar en marxa la plataforma i revisar-la quan hi ha canvis significatius ([document](https://www.aepd.es/documento/apd-plataformes-educatives-administracions-centres.pdf)).
- La llista de l’AEPD la demana, en general, quan es compleixen dos criteris o més ([llista](https://www.aepd.es/documento/listas-dpia-es-35-4.pdf)). Aquí se’n compleix un de segur (menors de 14 anys) i potser dos més: ús nou d’una tecnologia i observació del que fan els infants al mapa.
- La guia de l’AEPD per a l’àmbit educatiu (novembre de 2026) recorda que les dades de menors ja són un factor de risc i que un segon factor sol fer-la obligatòria ([guia](https://www.aepd.es/guias/guia-proteccion-datos-ambito-educativo.pdf)).

## 3. Descripció del tractament

- **Responsable:** el centre educatiu. **Encarregat:** el titular de Kalku, segons el contracte d’encàrrec i el seu annex 2 (`anexo-clase-en-directo.ca.md`).
- **Finalitat:** que la classe practiqui matemàtiques junta i amb ganes. No es fa servir per a notes, ni per valorar la conducta, ni per a publicitat.
- **Persones afectades:** alumnat de la classe i el seu docent.

### Quines dades passen per la sala

| Dada | Per a què | Qui la veu | Fins quan |
| --- | --- | --- | --- |
| Malnom i banderí (un color i un dibuix) | Saber qui és qui | La classe | Mentre la sala estigui oberta |
| Aspecte del personatge: roba, pentinat, to de pell triat, bambes, criatura, artefacte | Dibuixar-lo | La classe | Igual |
| Insígnia d’aventurer (0 a 5): castells oberts, no encerts ni nivell | Mostrar el recorregut | La classe | Igual |
| Regió, casella i passos dins del mapa del joc (no és la ubicació real) | Veure’l caminar | Qui sigui a la mateixa regió | Igual |
| Si té una finestra oberta | Que no el molestin | Qui sigui a la mateixa regió | Igual |
| Frase o careta triada | Saludar-se | Qui sigui a prop; «Juguem?» i «Ara no, després!», només l’altra persona | No es guarda la conversa |
| Gest de cada ronda i lloses de la Rotllana | Jugar | Els dos que juguen, quan s’ensenyen alhora | Fins que acaba el duel |
| Quants duels ha jugat cadascun i cada parella | Posar un límit diari | Ningú | Mentre la sala estigui oberta |
| «Descansar d’aquest company» | Que deixin de veure’s | Ningú sap qui ho ha demanat; el docent veu la parella separada | Igual |
| «Avisar la meva mestra»: qui avisa i sobre qui | Que un adult actuï | El docent | Igual (vegeu l’apartat 6, pregunta 4) |
| Número a l’atzar de la pestanya | Tornar a entrar després d’un tall | Ningú | Fins a tancar la pestanya |
| Adreça IP | És imprescindible per connectar-se a internet | El proveïdor de xarxa | [PENDENT: comprovar amb Cloudflare què registra i quant de temps] |

**No arriba a la sala:** nom real, curs, nivell de matemàtiques, els comptes, si s’encerten o es fallen, quant es triga, veu ni imatge. A la Rotllana, l’aparell només diu «ja està». Tampoc no es diu a ningú que està esperant l’altre perquè triga.

A l’aparell de l’infant queda quants duels ha jugat aquell dia, sense dir amb qui ni qui va guanyar.

### On

- La sala és un programa de Cloudflare (Durable Objects) fixat a la Unió Europea. **No escriu res al disc**: treballa en memòria i, quan surt l’últim, s’oblida tot. El programa fa fora qui fa 30 minuts que no fa res.
- **És un canvi important respecte als papers actuals**, que diuen que Cloudflare només lliura els fitxers del joc. Amb aquesta funció passaria a tractar dades de l’alumnat, encara que sigui una estona i en memòria.
- Fixar la sala a la UE garanteix on s’executa i on guardaria dades. **No garanteix per si sol que la connexió entri sempre per un centre de dades de la UE**, i l’identificador tècnic de la sala es registra fora ([documentació](https://developers.cloudflare.com/durable-objects/reference/data-location/)). L’opció que ho garanteix (Regional Services) és un complement del pla Enterprise ([documentació](https://developers.cloudflare.com/data-localization/regional-services/)) i no funciona amb les adreces `workers.dev` que fa servir la prova ([compatibilitat](https://developers.cloudflare.com/data-localization/compatibility)).
- Cloudflare és una empresa dels EUA. La decisió europea que empara el Marc de Privacitat de Dades continuava en vigor el setembre de 2026, amb un recurs pendent al Tribunal de Justícia (assumpte C-703/25 P). [PENDENT: l’advocat comprova l’estat del recurs, que Cloudflare hi continuï adherida i les clàusules tipus del seu contracte.]

## 4. Necessitat i proporcionalitat

- **Per què cal que es vegin:** jugar al costat dels companys anima a practicar. Es pot aprendre el mateix sense aquesta funció, de manera que **mai no és obligatòria** i res del joc en depèn.
- **Base jurídica (proposta):** la funció educativa del centre (art. 6.1.e RGPD) per a l’ús a classe, **més** el permís de les famílies com a garantia afegida, perquè un infant passa a veure alguna cosa d’un altre. [PENDENT: l’advocat decideix si el permís és la base jurídica o només una garantia. No convé barrejar-les: si és la base, s’ha de poder negar i retirar sense cap conseqüència.]
- **Minimització:** els missatges només admeten opcions d’una llista; no hi ha cap camp de text lliure. El que no és a la llista es descarta.
- **Per defecte, tancat:** el mapa només s’obre quan l’obre el docent, i pot tancar per separat el mapa, les frases i la Rotllana.
- **Sense comparar:** no hi ha classificació, ni marcador guardat. Al final es veu qui ha pintat més lloses, mai «has perdut», i tots dos s’emporten el mateix.
- **Conservació:** cap taula nova a la base de dades. Només caldria guardar quins alumnes tenen permís. [PENDENT: dissenyar-ho.]

## 5. Riscos i mesures

La columna «Risc que queda» compta que estigui fet tot el de l’apartat 7.

| Risc | Probabilitat | Impacte | Mesures | Risc que queda |
| --- | --- | --- | --- | --- |
| Assetjament: perseguir, insistir o burlar-se amb les frases | Mitjana | Alt | Sense text lliure; una frase cada 3 segons i tres de rebudes per minut; un «Juguem?» cada 10 minuts al mateix company; després d’«Ara no, després!» no ho pot tornar a demanar en aquella sessió; qui el segueix 20 segons deixa de veure’l; «Descansar d’aquest company»; «Avisar la meva mestra»; el docent en pot separar dos | Mitjà: el que passa a classe pot continuar al joc, i al revés. Exigeix un adult present |
| Deixar algú de banda (ningú juga amb ell) | Mitjana | Mitjà | Ningú veu quants amics o duels té un altre. Previst, sense construir: que el joc proposi la primera parella i que el docent vegi qui no ha jugat amb ningú | Mitjà |
| Assenyalar l’infant que no té el permís de la família | Mitjana | Mitjà | Juga al mateix joc i guanya el mateix; cap pantalla diu que falta algú ni per què; el docent pot deixar el mapa tancat per a tothom i fer servir el mode pissarra | Mitjà: a la taula del costat es pot notar |
| Pressió per guanyar o per perdre | Mitjana | Mitjà | Els comptes i les errades no es veuen; sense classificació; límit de 3 duels al dia amb el mateix company i 5 en total; es pot sortir sense perdre res | Baix |
| Que es dedueixi qui va pitjor en matemàtiques | Baixa | Mitjà | Ni el curs, ni el nivell, ni els encerts ni l’espera surten de l’aparell. La insígnia parla de castells oberts | Baix |
| Que entri algú que no és de la classe | Baixa | Alt | Entrada amb la targeta de classe, comprovada al servidor; malnom tret de la llista de la classe; només des del web de Kalku | Baix |
| Que un malnom sigui un nom real o un insult | Mitjana | Mitjà | El posa el docent, no l’infant; el tauler avisa si sembla nom i cognom | Baix |
| Que l’avís d’un infant es perdi | Mitjana | Alt | L’avís surt al docent al moment i abans de tancar el mapa; el centre el tracta amb el seu protocol de convivència i la coordinació de benestar | Baix si està construït. Ja arriba a un tauler de proves i el mapa es tanca sol si el tauler falta un minut; falta que el docent entri amb el seu compte |
| Que es faci servir per vigilar la conducta | Baixa | Mitjà | El docent veu qui hi és i els avisos, no un historial; no es guarda res; prohibit a l’annex | Baix |
| Transferència de dades fora de la UE | Baixa | Mitjà | Sala fixada a la UE, sense guardar al disc i sense noms reals; el que s’explica a l’apartat 3 | [PENDENT: ho valora l’advocat] |
| Atac o caiguda de la sala | Baixa | Baix | Límits de missatges per aparell; connexió xifrada; si la sala cau, cada infant continua jugant sol i no perd res | Baix |

## 6. Preguntes per a l’advocat

1. El permís de les famílies és la base jurídica o una garantia a més de la funció educativa?
2. N’hi ha prou amb la signatura d’un progenitor o tutor, o calen totes dues quan comparteixen la pàtria potestat?
3. N’hi ha prou de fixar la sala a la UE, o cal exigir a més que la connexió s’atengui sempre a la UE? Si cal, s’ha de buscar un altre proveïdor o un pla més car.
4. Els avisos dels infants s’esborren en tancar la sala. Ha d’anotar el centre els que importin al seu propi protocol, o els ha de guardar Kalku? Guardar-los crearia un registre delicat sobre menors.
5. Cal consulta prèvia a l’autoritat (art. 36 RGPD), vist el risc mitjà que queda?
6. Als centres públics, qui autoritza: el centre o l’Administració educativa? I quina autoritat és la competent (a Catalunya, l’APDCAT)?

## 7. Què falta abans que entri un infant

**Per construir:**

1. Entrar amb la targeta de classe, no amb una clau de prova, i que la sala posi el malnom de la llista.
2. Guardar quins alumnes tenen permís, per al mapa i per a la Rotllana per separat, i comprovar-ho al servidor, també quan es retira.
3. Un tauler del docent per obrir i tancar, veure els avisos i separar dos alumnes. N’hi ha un que funciona en les proves entre adults; falta que s’hi entri amb el compte del docent. Avui l’obre qualsevol que tingui la clau de prova.
4. Que la sala comprovi el curs (la Rotllana és des de 3r) i torni a posar el límit de duels, que està tret per a les proves.
5. Que el joc proposi la primera parella. Qui no ha jugat amb ningú ja es veu al tauler de proves.
6. Una adreça pròpia en lloc de `workers.dev`, i comprovar quins registres guarda Cloudflare.

**Per signar o canviar:**

1. Revisió d’aquest esborrany per l’advocat i validació del delegat de protecció de dades del centre.
2. Annex 2 signat i permisos de les famílies recollits.
3. Actualitzar el que avui diu el contrari: contracte d’encàrrec (apartats 4 i 5), fitxa per a centres («Sense xat ni contacte entre infants»), carta a les famílies («Cap infant veu el que ha fet un altre»), registre d’activitats, mesures de l’ENS, `eipd-servicio.ca.md` i política de privacitat.
4. Demanar l’opinió a famílies i alumnat (art. 35.9 RGPD). [PENDENT: per exemple, amb l’AFA i una classe.]

## 8. Conclusió

La funció està pensada per moure molt poques dades i no guardar-les. El risc principal no és que es filtrin, sinó **com es tracten els infants entre ells**, i això només baixa amb un docent present que pugui veure els avisos i tancar. Amb tot el de l’apartat 7 fet es proposa un pilot petit: una classe, sempre dins de l’aula. Fins aleshores, només adults.

Es revisa després del pilot, si canvien les funcions, les dades o el proveïdor, i com a mínim cada curs.

Centre: [PENDENT: nom del centre] · Revisat per: [PENDENT: advocat] · Delegat de protecció de dades del centre: [PENDENT] · Data: [PENDENT]

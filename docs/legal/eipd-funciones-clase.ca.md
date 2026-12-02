# Avaluació d’impacte (AIPD): funcions de classe

> **Esborrany pendent de revisió legal**
> Esborrany d’avaluació d’impacte relativa a la protecció de dades (art. 35 RGPD) per a les funcions de classe de Kalku. L’ha de revisar un advocat; els marcadors `[PENDENT: …]` s’omplen amb ell i amb el centre. Versió: 0.1 (1 de desembre de 2026). Versió de la política associada: 0.8.

## 1. Què s’avalua

| Funció | Què fa | Tracta dades al servidor? |
| --- | --- | --- |
| Mode pissarra sense aparells | Tota la classe contra un cap a la pissarra digital; els equips resolen en paper i el docent marca quants ho han encertat | No. Guarda a l’aparell de l’aula el cap a mitges i els ajustos |
| Diplomes per imprimir | Un diploma per infant en salvar el cap; el nom s’escriu a mà | No. Guarda a l’aparell de l’aula el nom de la classe i quants diplomes |
| Estona de classe amb els aparells | El docent tria habilitat i minuts; cada infant juga al seu aparell al seu nivell; la pissarra mostra el total d’encerts de la classe | Sí: totals calculats a partir de les respostes que ja existeixen |
| Repte de classe de la setmana | Un cap de tota la classe per setmana; cada encert d’un alumne és un cop | Sí: totals calculats a partir de les respostes que ja existeixen |

## 2. Per què es fa

Les dades són de menors en un entorn escolar, un col·lectiu vulnerable, i les funcions són noves. Es fa per prudència abans del pilot. [PENDENT: l’advocat confirma si és obligatòria segons la llista de l’AEPD.]

## 3. Descripció del tractament

- **Responsable:** el centre educatiu. **Encarregat:** Kalku, segons el contracte d’encàrrec i el seu annex 1 (funcions de classe en línia).
- **Dades de l’alumnat que es fan servir:** cap de nova. Les respostes que ja es guarden (si va ser correcta i la data) i la pertinença a la classe, només per comptar encerts.
- **Dades noves de la classe:** habilitat, minuts, inici i fi de l’última estona de classe; si el repte de la setmana està activat.
- **On:** Supabase, a Frankfurt (UE). La pissarra pregunta el total cada 5 segons; l’aparell de l’infant pregunta cada 30 segons si hi ha una estona en marxa.
- **Qui veu què:**
  - Docent de la classe i direcció del centre: el total d’encerts de la classe (a l’estona o a la setmana) i quants alumnes té.
  - Cada alumne: quina habilitat toca durant l’estona i el total de la seva classe al repte.
  - Ningú: el que ha fet cada infant en aquestes funcions.

## 4. Necessitat i proporcionalitat

- **Finalitat:** que la classe practiqui matemàtiques junta, amb un objectiu comú, sense comparar ningú. No es fa servir per a notes, classificacions ni publicitat.
- **Minimització:** el servidor només retorna totals; les funcions estan escrites perquè no puguin retornar res per infant, i tests automàtics de la base de dades ho comproven a cada canvi.
- **Base jurídica:** la del contracte d’encàrrec amb el centre (art. 28 RGPD) i el seu annex 1. A casa, el consentiment de les famílies que ja existeix (per als menors de l’edat de l’art. 7 de la LOPDGDD).
- **Control:** l’estona de classe només funciona quan el docent la posa en marxa; el repte de la setmana ve desactivat i es desactiva quan es vulgui.
- **Conservació:** no hi ha terminis nous; les dades de la classe s’esborren amb la classe.
- **Transparència:** la política de privacitat (versió 0.8) explica les dues funcions.

## 5. Riscos i mesures

| Risc | Probabilitat | Impacte | Mesures | Risc que queda |
| --- | --- | --- | --- | --- |
| Que se sàpiga el que ha fet un infant concret | Baixa | Mitjà | Només totals; res per infant a les respostes del servidor (tests). Amb un sol jugador el total seria el seu, però només es veu a la pissarra de la seva aula | Baix |
| Pressió o comparació entre infants | Baixa | Mitjà | Sense noms, sense classificacions entre infants ni entre classes; fallar no resta; cada infant juga al seu nivell | Baix |
| Que un altre docent vegi o posi en marxa una classe que no és seva | Baixa | Mitjà | Cada funció comprova al servidor que la classe és del docent o del seu centre (tests) | Baix |
| Sessió del docent oberta a l’ordinador de l’aula | Mitjana | Mitjà | La pissarra recorda en acabar que surti del seu compte si l’ordinador el fan servir els infants; botó «Sortir» a la pàgina de docents | Baix |
| Que els encerts de casa comptin per al repte sense saber-ho | Mitjana | Baix | La política i el text del repte ho diuen («a classe o a casa amb la teva targeta») | Baix |
| Sense connexió durant l’estona | Mitjana | Baix | Els encerts es compten quan torna la connexió; l’infant no perd res | Baix |

## 6. El que queda fora

Qualsevol funció que mostri alguna cosa d’un infant a altres infants (per exemple, duels entre alumnes) no és en aquesta avaluació. Abans de fer-la caldrà demanar a més el permís de les famílies («Jugar amb la meva classe»), signar un annex nou i fer una altra avaluació.

## 7. Conclusió

Amb les mesures descrites, el risc que queda és baix i les funcions es poden fer servir al pilot quan l’advocat revisi aquest esborrany. Es revisa si canvien les funcions o les dades.

Revisat per: [PENDENT: advocat] · Delegat de protecció de dades del centre: [PENDENT] · Data: [PENDENT]

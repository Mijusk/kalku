# Annex 1 al contracte d’encàrrec: funcions de classe en línia

> **Esborrany pendent de revisió legal**
> Completa el contracte d’encàrrec de tractament (`contrato-encargo-tratamiento.ca.md`). No se signa fins que un advocat el revisi i s’omplin els marcadors `[PENDENT: …]`. Versió de l’annex: 0.1. Versió de la política associada: 0.7.

A [PENDENT: ciutat], el [PENDENT: data].

## 1. Objecte

Aquest annex afegeix al contracte les **funcions de classe en línia** de Kalku i fixa com es tracten les dades quan el professorat les fa servir:

- **Estona de classe amb els aparells dels infants:** el docent tria una habilitat i 10, 15 o 20 minuts. Cada alumne juga al seu aparell, al seu nivell, i la pissarra de l’aula mostra un cap que perd vida amb el total d’encerts de tota la classe.
- **Repte de classe de la setmana:** un cap de tota la classe per setmana (de dilluns a diumenge, hora de Madrid). Cada encert d’un alumne de la classe, a classe o a casa amb la seva targeta, compta per al total.

El **mode pissarra sense aparells** i els **diplomes per imprimir** no tracten dades personals al servidor: el que recorden (el cap a mitges, els ajustos, el nom de la classe) es queda a l’aparell de l’aula, i el nom de cada infant s’escriu a mà al diploma.

## 2. Com funcionen

1. **Només funcionen si el docent les posa en marxa.** L’estona de classe comença quan el docent ho demana i acaba a la seva hora o quan l’acaba. El repte de la setmana **ve desactivat** i l’activa o desactiva el docent (o la direcció del centre) per a la seva classe, en qualsevol moment.
2. **Només totals de la classe.** Ni el docent, ni la pissarra, ni els infants veuen qui ha encertat ni quant en porta cadascun en aquestes funcions. El servidor calcula el total i només retorna el total.
3. **Cada infant juga al seu nivell.** Si l’habilitat que tria el docent és massa difícil per a un infant, aquest infant continua amb la seva.
4. **Sense notes ni comparacions.** No hi ha classificacions entre infants ni entre classes. Fallar no resta.

## 3. Dades que es tracten

- **De l’alumnat: cap dada nova.** Es fan servir les respostes que Kalku ja guarda (si va ser correcta i la data) i la pertinença a la classe, només per calcular els totals.
- **De la classe:** l’habilitat, els minuts i l’hora d’inici i de fi de l’última estona de classe, i si el repte de la setmana està activat.
- **Del professorat:** cap de nova. Es fa servir el seu compte de docent per comprovar que la classe és seva o del seu centre.

## 4. Qui veu què

| Qui | Estona de classe | Repte de la setmana |
| --- | --- | --- |
| Docent de la classe i direcció del centre | Total d’encerts de la classe durant l’estona i nombre d’alumnes | Si està activat i el total de la setmana |
| Cada alumne de la classe | Quina habilitat toca i fins quan | El total de la seva classe i el que li queda al cap |
| Altres docents, altres classes i famílies | Res | Res |
| Ningú | El que ha fet cada infant | El que ha fet cada infant |

## 5. Instruccions del centre

En posar en marxa aquestes funcions, el professorat del centre dona la instrucció documentada de tractar les dades descrites per calcular i mostrar els totals. L’encarregat no farà servir aquests totals per a cap altra finalitat: ni classificacions, ni publicitat, ni perfils.

## 6. Conservació

No hi ha terminis nous. Les dades de la classe s’esborren amb la classe, en esborrar el compte del docent o en acabar el contracte. Cada nova estona de classe substitueix l’anterior.

## 7. El que aquest annex no cobreix

Les funcions que mostrin alguna cosa d’un infant a altres infants (per exemple, duels entre alumnes) no hi són incloses. Si arriben a existir, necessitaran un annex nou, una avaluació d’impacte nova i el permís de les famílies.

## 8. Vigència

La mateixa que la del contracte d’encàrrec. Si el centre no vol fer servir aquestes funcions, n’hi ha prou de no posar-les en marxa; el repte de la setmana continua desactivat.

Signatures: [PENDENT: responsable] · [PENDENT: encarregat]

import type { DialogLine, SceneId } from './scenes.js';

/**
 * «Aventura»: los diálogos de Pradera Uno para 8–12 años (docs/JUEGO-SIN-FIN.md §1).
 * Mismos pasos y mismas mates que la versión de 5–8; cambia el tono: humor,
 * misterio y la Liga de Calculistas. Mismo número de líneas en el prólogo
 * (cada línea es una viñeta).
 */
const l = (who: DialogLine['who'], es: string, ca: string): DialogLine => ({ who, text: { es, ca } });

export const SCENES_OLDER: Readonly<Record<SceneId, readonly DialogLine[]>> = {
  prologue: [
    l(
      'narrator',
      'Kalku funciona con números: los puentes se sostienen con sumas y las puertas se abren con acertijos. Nadie se pregunta nunca qué pasaría sin ellos.',
      'Kalku funciona amb números: els ponts s’aguanten amb sumes i les portes s’obren amb endevinalles. Ningú no es pregunta mai què passaria sense ells.',
    ),
    l(
      'narrator',
      'Hasta que una noche, sin ruido, los números empiezan a desaparecer. Solo queda un rastro: virutas grises, como de goma de borrar.',
      'Fins que una nit, sense fer soroll, els números comencen a desaparèixer. Només en queda un rastre: encenalls grisos, com de goma d’esborrar.',
    ),
    l(
      'narrator',
      'Por la mañana, Pradera Uno está gris. El puente, caído. El reloj de la plaza, sin campanas. Y las criaturas, sin chispa, ya no se fían de nadie.',
      'Al matí, Pradera Un és grisa. El pont, caigut. El rellotge de la plaça, sense campanes. I les criatures, sense espurna, ja no es refien de ningú.',
    ),
    l(
      'narrator',
      'La Liga de Calculistas necesita a alguien nuevo. Alguien con buena cabeza para los números… Te acaban de despertar.',
      'La Lliga de Calculistes necessita algú de nou. Algú amb bon cap per als números… T’acaben de despertar.',
    ),
  ],
  'uni-hello': [
    l('uni', 'Por fin. Soy Uni, chispa oficial de la Liga. Y no, no soy una luciérnaga.', 'Per fi. Soc la Uni, espurna oficial de la Lliga. I no, no soc una cuca de llum.'),
    l('uni', 'Antes de investigar nada, déjame verte bien. ¿Qué pinta tienes?', 'Abans d’investigar res, deixa’m veure’t bé. Quina pinta fas?'),
  ],
  'tecla-training': [
    l('tecla', '{apodo}. Soy Tecla, antigua agente de la Liga de Calculistas. Retirada… hasta hoy.', '{apodo}. Soc la Tecla, antiga agent de la Lliga de Calculistes. Retirada… fins avui.'),
    l('tecla', 'Alguien está borrando los números de Kalku. Para seguirle la pista necesitamos chispas, y las chispas salen de cuentas bien resueltas.', 'Algú està esborrant els números de Kalku. Per seguir-li la pista necessitem espurnes, i les espurnes surten de comptes ben resolts.'),
    l('tecla', 'Primero, una prueba de acceso. Sin cronómetro y sin trampas: quiero ver cómo piensas.', 'Primer, una prova d’accés. Sense cronòmetre i sense trampes: vull veure com penses.'),
  ],
  'tecla-training-done': [
    l('tecla', 'Prueba superada. Te damos la bienvenida a la Liga, agente {apodo}.', 'Prova superada. Et donem la benvinguda a la Lliga, agent {apodo}.'),
    l('tecla', 'Tu equipo: mi vieja tapa de olla, pintada de azul. No te rías: es tu Escudo.', 'El teu equip: la meva vella tapa d’olla, pintada de blau. No riguis: és el teu Escut.'),
    l('tecla', 'Primera pista: un Sumus Brote ha visto algo esta noche. Está gris y muerto de miedo en la hierba alta.', 'Primera pista: un Sumus Brot ha vist alguna cosa aquesta nit. És gris i mort de por a l’herba alta.'),
    l('uni', 'Devuélvele la chispa y quizá hable. Yo te cubro.', 'Torna-li l’espurna i potser parlarà. Jo et cobreixo.'),
  ],
  // Dos globos antes de jugar; cada regla, cuando aparece (revisión del 13 dic, cambio 3).
  'first-battle-tip': [
    l('uni', 'Sin chispa ni te reconoce. Cada turno te salen dos cartas de cuentas: lanza la «Suma» y resuélvela.', 'Sense espurna ni et reconeix. Cada torn et surten dues cartes de comptes: llança la «Suma» i resol-la.'),
    l('uni', 'El bocadillo avisa de su ataque. Si no lo paras con el Escudo, pierdes un corazón. Sin corazones, se escapa.', 'La bafarada avisa del seu atac. Si no l’atures amb l’Escut, perds un cor. Sense cors, s’escapa.'),
  ],
  'first-battle-miss': [
    l('uni', 'Fallar solo te da una pista y otro intento. Si te atascas, llámame 🤝 y la hacemos juntos: 2 veces por combate.', 'Fallar només et dona una pista i un altre intent. Si t’encalles, crida’m 🤝 i el fem junts: 2 vegades per combat.'),
  ],
  'first-battle-chain': [
    l('uni', 'Cada acierto a la primera carga el ⚡. Lleno, suelta la Cadena: tres cuentas seguidas que lo aturden.', 'Cada encert a la primera carrega el ⚡. Ple, deixa anar la Cadena: tres comptes seguits que l’atordeixen.'),
  ],
  'first-battle-hit': [
    l('uni', 'Recupera color. Buena señal: los testigos con color hablan más.', 'Recupera color. Bon senyal: els testimonis amb color parlen més.'),
    l('uni', 'Cada bicho es débil a la operación contraria a la suya: un Sumus odia las restas. Úsalo.', 'Cada bestiola és feble a l’operació contrària a la seva: un Sumus odia les restes. Fes-ho servir.'),
  ],
  'first-battle-rescue': [
    l('uni', 'Ya casi brilla. «Rescatar»: junta las piedras que hacen su chispa justa y tenemos testigo.', 'Ja gairebé brilla. «Rescatar»: ajunta les pedres que fan la seva espurna justa i tenim testimoni.'),
  ],
  'first-rescue-done': [
    l('uni', 'Testigo a salvo. Dice que vio una nube gris enorme… que hacía «ñam».', 'Testimoni a salvo. Diu que va veure un núvol gris enorme… que feia «nyam».'),
    l('tecla', 'Una nube que come números. Y se llevó las campanas: el reloj de la plaza está parado en las doce.', 'Un núvol que menja números. I es va endur les campanes: el rellotge de la plaça s’ha aturat a les dotze.'),
    l('uni', 'Dicen en la Liga: «Cuando suenen todas, el tiempo volverá a andar». Habrá que recuperarlas.', 'Diuen a la Lliga: «Quan sonin totes, el temps tornarà a córrer». Caldrà recuperar-les.'),
    l('tecla', 'Bruno, el carpintero, estaba junto al puente cuando se cayó. Interrógale… con amabilidad.', 'En Bruno, el fuster, era vora el pont quan va caure. Interroga’l… amb amabilitat.'),
  ],
  'bruno-fixes': [
    l('bruno', 'Cinco huecos, cinco cuentas exactas. Eres de fiar, {apodo}.', 'Cinc forats, cinc comptes exactes. Ets de fiar, {apodo}.'),
    l('bruno', 'Entre las tablas había virutas grises. Huelen a… cuaderno viejo.', 'Entre les taules hi havia encenalls grisos. Fan olor de… quadern vell.'),
    l('uni', 'Pista anotada. Al otro lado, el Castillo de las Sumas. Y un portero de piedra que no parece de los que charlan.', 'Pista anotada. A l’altra banda, el Castell de les Sumes. I un porter de pedra que no sembla dels que xerren.'),
  ],
  'lina-cave': [
    l('lina', '¡Agente! Soy Lina. Esta es mi cueva… y ahora es la guarida de los Tachones.', 'Agent! Soc la Lina. Aquesta és la meva cova… i ara és el cau dels Ratllots.'),
    l('lina', 'Apagaron los tres cristales y dejaron a unos Restus de guardia. Como si alguien les hubiera dado órdenes.', 'Van apagar els tres cristalls i hi van deixar uns Restus de guàrdia. Com si algú els hagués donat ordres.'),
    l('lina', 'Enciende los cristales y veremos dónde tienen a Trufa.', 'Encén els cristalls i veurem on tenen la Trufa.'),
  ],
  'pedrolo-riddles': [
    l('pedrolo', 'Alto. Pedrolo, guardián de la Puerta. Llevo trescientos años sin dejar pasar a nadie y no pienso estropear la racha.', 'Alto. En Pedrolo, guardià de la Porta. Fa tres-cents anys que no deixo passar ningú i no penso espatllar la ratxa.'),
    l('pedrolo', 'Bueno, salvo a quien resuelva mis tres acertijos. Piensa con calma: las piedras no tenemos prisa.', 'Bé, llevat de qui resolgui les meves tres endevinalles. Pensa amb calma: les pedres no tenim pressa.'),
  ],
  'borron-appears': [
    l('borron', '¡ÑAM! ¿La agente de la Liga? La otra noche ni me tocaste.', 'NYAM! L’agent de la Lliga? L’altra nit ni em vas tocar.'),
    l('uni', 'La otra noche no teníamos dos sellos. Caso cerrado, Gran Borrón.', 'L’altra nit no teníem dos segells. Cas tancat, Gran Borrón.'),
    l('borron', 'Si me quitas los números, desapareceré… ¡como desaparecí del cuaderno donde nací!', 'Si em treus els números, desapareixeré… com vaig desaparèixer del quadern on vaig néixer!'),
  ],
  'borron-shrinks': [l('borron', '¡Eh! ¡Sin números me encojo! Esto no estaba en el plan…', 'Eh! Sense números m’encongeixo! Això no era al pla…')],
  finale: [
    l('borroncito', 'Snif… Era un tachón de un cuaderno viejo. Alguien arrancó la hoja y me quedé sin casa.', 'Snif… Era una ratllada d’un quadern vell. Algú va arrencar el full i em vaig quedar sense casa.'),
    l('borroncito', 'Una voz me pidió que comiera números… y que le diera la campana más grande. Firmaba con un cero.', 'Una veu em va demanar que mengés números… i que li donés la campana més gran. Signava amb un zero.'),
    l('tecla', 'Un cero… Vaya. Eso explica muchas cosas. Pequeño, aquí tendrás tachones de sobra. Y tu banda también.', 'Un zero… Vaja. Això explica moltes coses. Petit, aquí tindràs ratllades de sobres. I la teva colla també.'),
    l('uni', 'Pradera Uno recupera sus colores y las dos campanas suenan juntas. Buen trabajo, agente {apodo}.', 'Pradera Un recupera els colors i les dues campanes sonen juntes. Bona feina, agent {apodo}.'),
    l('tecla', 'Pero el caso no está cerrado. Al otro lado del río, en el Bosque de las Decenas, también faltan números… Continuará.', 'Però el cas no està tancat. A l’altra banda del riu, al Bosc de les Desenes, també hi falten números… Continuarà.'),
  ],
  defeat: [
    l('uni', 'Se nos ha escapado. Retirada táctica: descansamos y volvemos. No has perdido nada: tu placa y tus cosas siguen aquí.', 'Se’ns ha escapat. Retirada tàctica: descansem i tornem. No has perdut res: la teva placa i les teves coses continuen aquí.'),
  ],
  'idle-uni': [l('uni', 'La tarjeta de arriba es tu expediente: ahí pone el siguiente paso.', 'La targeta de dalt és el teu expedient: hi diu el pròxim pas.')],
  'idle-tecla': [l('tecla', 'Un buen agente comprueba sus cuentas dos veces, {apodo}.', 'Un bon agent comprova els comptes dues vegades, {apodo}.')],
  'idle-bruno': [l('bruno', 'Si vuelves a ver virutas grises, avísame. Las guardo en un tarro.', 'Si tornes a veure encenalls grisos, avisa’m. Els guardo en un pot.')],
  'idle-lina': [l('lina', 'Estoy dibujando un mapa de todos los números tachados de la cueva. Algo esconden.', 'Estic dibuixant un mapa de tots els números ratllats de la cova. Alguna cosa amaguen.')],
  'idle-pedrolo': [l('pedrolo', 'Una puerta abierta también hay que vigilarla. Sobre todo de ceros.', 'Una porta oberta també s’ha de vigilar. Sobretot de zeros.')],
  'idle-borroncito': [l('borroncito', '¿Tienes algún cuaderno viejo? Prometo comerme solo los tachones.', 'Tens algun quadern vell? Prometo menjar-me només les ratllades.')],
  'after-ending': [
    l('uni', 'Caso de Pradera Uno resuelto. Aún quedan criaturas por rescatar y gemas por ganar… y un cero por encontrar.', 'Cas de Pradera Un resolt. Encara queden criatures per rescatar i gemmes per guanyar… i un zero per trobar.'),
    l('uni', 'Nueva pista: el cartel del camino ya señala al Bosque de las Decenas.', 'Nova pista: el cartell del camí ja assenyala el Bosc de les Desenes.'),
  ],

  'forest-arrive': [
    l('uni', 'Bosque de las Decenas. Aquí todo se cuenta de diez en diez… o se contaba.', 'Bosc de les Desenes. Aquí tot es compta de deu en deu… o es comptava.'),
    l('uni', 'Lianas grises por todas partes y números del revés. Alguien ha pasado por aquí, agente.', 'Lianes grises per tot arreu i números del revés. Algú ha passat per aquí, agent.'),
  ],
  'olma-hello': [
    l('olma', 'Así que vienes de la Liga. Soy Olma, guardabosques. Llevo tres noches sin dormir.', 'Així que véns de la Lliga. Soc l’Olma, guardaboscos. Fa tres nits que no dormo.'),
    l('olma', 'Algo ha liado las decenas con las unidades: donde ponía 47, ahora pone 74.', 'Alguna cosa ha embolicat les desenes amb les unitats: on hi deia 47, ara hi diu 74.'),
    l('olma', 'Cada familia del bosque necesita un saco con sus bellotas exactas. Tengo sacos de muchos tamaños: ayúdame a llenarlos.', 'Cada família del bosc necessita un sac amb els seus glans exactes. Tinc sacs de moltes mides: ajuda’m a omplir-los.'),
  ],
  'olma-path': [
    l('olma', 'Tres sacos, cuentas exactas. Ahora lo urgente: anochece y las crías no han vuelto a sus madrigueras.', 'Tres sacs, comptes exactes. Ara, el que és urgent: es fa fosc i les cries no han tornat als caus.'),
    l('olma', 'Alguien apagó los farolillos del claro a propósito. Lianas del Enredo encima y criaturas enredadas alrededor.', 'Algú va apagar els fanalets de la clariana expressament. Lianes de l’Embolic a sobre i criatures embolicades al voltant.'),
    l('uni', 'Tres farolillos, tres combates. Y con luz veremos quién ha pasado por aquí.', 'Tres fanalets, tres combats. I amb llum veurem qui ha passat per aquí.'),
  ],
  'olma-lanterns': [
    l('olma', 'Las crías, en casa. Y con luz se ven las huellas: van al Árbol Hueco.', 'Les cries, a casa. I amb llum es veuen les petjades: van a l’Arbre Buit.'),
    l('olma', 'Huellas… redondas. Como ceros.', 'Petjades… rodones. Com zeros.'),
    l('olma', 'Allí vive Cuco. Sabe más de lo que cuenta, y guarda la puerta del Castillo de las Decenas.', 'Allà hi viu en Cuco. Sap més del que explica, i guarda la porta del Castell de les Desenes.'),
  ],
  'cuco-riddles': [
    l('cuco', 'Uh-uh. Alguien de la Liga. Hacía años que no venía nadie.', 'Uh-uh. Algú de la Lliga. Feia anys que no en venia ningú.'),
    l('cuco', 'Tres acertijos. Sin prisa: el bosque lleva siglos esperando, puede esperar un poco más.', 'Tres endevinalles. Sense pressa: el bosc fa segles que espera, pot esperar una mica més.'),
  ],
  'enredo-appears': [
    l('enredo', '¡Cuarenta y siete! ¡Setenta y cuatro! ¿Qué más da? ¡Me dijeron que el orden no importa!', 'Quaranta-set! Setanta-quatre! Què hi fa? Em van dir que l’ordre no importa!'),
    l('uni', 'Te mintieron. Las decenas delante, las unidades detrás. Vamos a demostrarlo.', 'Et van mentir. Les desenes davant, les unitats darrere. Anem a demostrar-ho.'),
  ],
  'enredo-shrinks': [l('enredo', 'Eh… cada cuenta bien hecha me deshace un nudo. Esto no me lo contaron.', 'Eh… cada compte ben fet em desfà un nus. Això no m’ho van explicar.')],
  'forest-finale': [
    l('ovillo', 'Uf… Era un ovillo de lana. Una voz me dijo: «Si lo lías todo, por fin se fijarán en ti».', 'Uf… Era un cabdell de llana. Una veu em va dir: «Si ho emboliques tot, per fi es fixaran en tu».'),
    l('ovillo', 'Firmaba con un cero. Otra vez.', 'Signava amb un zero. Una altra vegada.'),
    l('olma', 'Aquí nadie te va a olvidar, Ovillo. Te quedas a contar bellotas conmigo.', 'Aquí ningú no t’oblidarà, Cabdell. Et quedes a comptar glans amb mi.'),
    l('uni', 'Bosque resuelto, agente {apodo}. Pero ese cero va siempre un paso por delante… El caso continúa.', 'Bosc resolt, agent {apodo}. Però aquest zero sempre va un pas per davant… El cas continua.'),
  ],
  'forest-after-ending': [
    l('uni', 'Nueva pista: el cartel del campamento marca un camino hacia los Montes de las Tablas.', 'Nova pista: el cartell del campament marca un camí cap a les Muntanyes de les Taules.'),
    l('uni', 'Mientras, Olma, Cuco y Ovillo tienen encargos para ti.', 'Mentrestant, l’Olma, en Cuco i en Cabdell tenen encàrrecs per a tu.'),
  ],
  'idle-olma': [l('olma', 'Diez bellotas, una decena. Si alguien te dice lo contrario, desconfía.', 'Deu glans, una desena. Si algú et diu el contrari, desconfia’n.')],
  'idle-cuco': [l('cuco', 'Uh-uh… Un cero en su sitio lo cambia todo. 15 y 105 no se parecen nada.', 'Uh-uh… Un zero al seu lloc ho canvia tot. 15 i 105 no s’assemblen gens.')],
  'idle-ovillo': [l('ovillo', 'Cuatro decenas y siete unidades: cuarenta y siete. ¡Ya no me lío!', 'Quatre desenes i set unitats: quaranta-set. Ja no m’embolico!')],

  // Montes de las Tablas.
  'mountain-arrive': [
    l('uni', 'Los Montes de las Tablas. Aquí los números saltan: de dos en dos, de cinco en cinco, de diez en diez.', 'Les Muntanyes de les Taules. Aquí els números salten: de dos en dos, de cinc en cinc, de deu en deu.'),
    l('uni', 'Y justo ahora, un alud lo tapa todo. Demasiada casualidad. Empecemos por el refugio.', 'I just ara, una allau ho tapa tot. Massa casualitat. Comencem pel refugi.'),
  ],
  'cima-hello': [
    l('cima', 'Agente de la Liga, ¿eh? Soy Cima. Veinte años en este refugio y nunca vi un alud así.', 'Agent de la Lliga, eh? Soc la Cima. Vint anys en aquest refugi i mai no havia vist una allau així.'),
    l('cima', 'Bajó rodando como si alguien lo empujara y cerró la Fortaleza de un portazo. Es una puerta de muelles.', 'Va baixar rodolant com si algú l’empenyés i va tancar la Fortalesa d’un cop. És una porta de molles.'),
    l('cima', 'Los muelles salieron volando y ahora las criaturas saltan con ellos. Tráeme tres y abrimos.', 'Les molles van sortir volant i ara les criatures salten amb elles. Porta-me’n tres i obrim.'),
    l('uni', 'Recuperar muelles de criaturas saltarinas. Lo que no haga la Liga…', 'Recuperar molles de criatures saltadores. El que no faci la Lliga…'),
  ],
  'stones-climbed': [
    l('uni', 'Desde arriba se ve el paso. Y una madriguera enterrada en nieve: la de Eco.', 'Des de dalt es veu el pas. I un cau enterrat sota la neu: el de l’Eco.'),
    l('uni', 'Las marmotas duermen hasta que brillan los cristales del paso. Alguien los apagó. Siguen dormidas.', 'Les marmotes dormen fins que brillen els cristalls del pas. Algú els va apagar. Encara dormen.'),
    l('uni', 'Tres cristales, tres combates. Despertador oficial de la Liga.', 'Tres cristalls, tres combats. Despertador oficial de la Lliga.'),
    l('uni', 'Estas botas suben donde antes no llegábamos. Seguro que en la pradera y en el bosque hay rincones que no vimos.', 'Aquestes botes pugen on abans no arribàvem. Segur que a la prada i al bosc hi ha racons que no vam veure.'),
  ],
  'ice-lit': [
    l('uni', 'Luz. Las marmotas salen una a una. Y en el hielo hay huellas… redondas. Otra vez.', 'Llum. Les marmotes surten una a una. I al gel hi ha petjades… rodones. Una altra vegada.'),
    l('uni', 'La madriguera grande se mueve. Eco se despierta. Dicen que esa marmota lo oye todo.', 'El cau gran es mou. L’Eco es desperta. Diuen que aquesta marmota ho sent tot.'),
  ],
  'eco-riddles': [
    l('eco', 'La Liga… la Liga… la Liga. Soy Eco. Todo lo que se dice en la montaña acaba aquí, aquí, aquí.', "La Lliga… la Lliga… la Lliga. Soc l'Eco. Tot el que es diu a la muntanya acaba aquí, aquí, aquí."),
    l('eco', 'Multiplicar es repetir: tres veces cuatro es cuatro más cuatro más cuatro. Tres acertijos y te cuento lo que oí.', "Multiplicar és repetir: tres vegades quatre és quatre més quatre més quatre. Tres endevinalles i t'explico el que vaig sentir."),
  ],
  'eco-opens': [
    l('eco', 'La Liga… la Liga. Soy Eco. Gracias por el despertador, dor, dor.', 'La Lliga… la Lliga. Soc l’Eco. Gràcies pel despertador, dor, dor.'),
    l('eco', 'Antes de dormirme oí una voz redonda: «Multiplícalo todo por cero y desaparecerá».', 'Abans d’adormir-me vaig sentir una veu rodona: «Multiplica-ho tot per zero i desapareixerà».'),
    l('eco', 'Después, el Gran Alud empezó a rodar. Mi cueva sale a la cima. Ve.', 'Després, la Gran Allau va començar a rodolar. La meva cova surt al cim. Vés-hi.'),
  ],
  'alud-appears': [
    l('alud', '¡Por cero! ¡Todo por cero! ¡Así no quedará nada!', 'Per zero! Tot per zero! Així no en quedarà res!'),
    l('uni', 'Por cero sale cero, sí. Pero tú no eres un cero. Vamos a demostrártelo, cuenta a cuenta.', "Per zero surt zero, sí. Però tu no ets un zero. T'ho demostrarem, compte a compte."),
  ],
  'alud-shield': [
    l('uni', 'Se ha encerrado en un escudo de rocas. Desde ahí no escucha a nadie.', "S'ha tancat en un escut de roques. Des d'allà no escolta ningú."),
    l('alud', 'NADIE SUBE. NADIE CUENTA. TODO RUEDA.', 'NINGÚ NO PUJA. NINGÚ NO COMPTA. TOT RODOLA.'),
    l('uni', 'Con las botas, sí subimos. Dos subidas por las piedras y el escudo cae.', 'Amb les botes, sí que hi pugem. Dues pujades per les pedres i l’escut cau.'),
  ],
  'alud-shield-crack': [
    l('alud', 'Una grieta… ¿Cómo has llegado hasta aquí arriba?', 'Una esquerda… Com has arribat fins aquí dalt?'),
    l('uni', 'Saltando de n en n. Una subida más y tendrá que escucharnos.', 'Saltant de n en n. Una pujada més i ens haurà d’escoltar.'),
  ],
  'alud-shrinks': [l('alud', 'Cada cuenta bien hecha… me frena. Esto no era el plan.', 'Cada compte ben fet… em frena. Això no era el pla.')],
  'mountain-finale': [
    l('bolita', 'Uf… Era una bola de nieve pequeñita. Una voz me dijo que, si rodaba lo bastante, sería enorme y todos me verían.', 'Uf… Era una boleta de neu petitona. Una veu em va dir que, si rodolava prou, seria enorme i tothom em veuria.'),
    l('bolita', 'Firmaba con un cero.', 'Signava amb un zero.'),
    l('cima', 'Aquí arriba se te ve muy bien, Bolita. Quédate en el refugio.', "Aquí dalt se't veu molt bé, Boleta. Queda't al refugi."),
    l('uni', 'Montes resueltos, agente {apodo}. El cero ya ha fallado tres veces. Tarde o temprano tendrá que dar la cara.', "Muntanyes resoltes, agent {apodo}. El zero ja ha fallat tres vegades. Tard o d'hora haurà de donar la cara."),
  ],
  'mountain-after-ending': [
    l('uni', 'Mientras seguimos la pista del cero, Cima, Eco y Bolita tienen encargos para ti.', "Mentre seguim la pista del zero, la Cima, l'Eco i la Boleta tenen encàrrecs per a tu."),
  ],
  'idle-cima': [l('cima', 'Diez dedos, dos manos: cinco por dos. La montaña te enseña a contar en grupos.', "Deu dits, dues mans: cinc per dos. La muntanya t'ensenya a comptar en grups.")],
  'idle-eco': [l('eco', 'Siete por ocho, cincuenta y seis… seis… seis. Ese siempre se resiste.', 'Set per vuit, cinquanta-sis… sis… sis. Aquest sempre es resisteix.')],
  'idle-bolita': [l('bolita', 'Ya no ruedo. Ahora cuento copos: de diez en diez, que es más rápido.', 'Ja no rodolo. Ara compto flocs: de deu en deu, que és més ràpid.')],
  // Lago del Reparto.
  'lake-arrive': [
    l('uni', 'El Lago del Reparto. Aquí el agua se reparte igual entre todas las orillas… o se repartía.', "L'Estany del Repartiment. Aquí l'aigua es reparteix igual entre totes les vores… o es repartia."),
    l('uni', 'Ese remolino de ahí en medio no es normal. Primero, el muelle.', 'Aquell remolí del mig no és normal. Primer, el moll.'),
  ],
  'remo-hello': [
    l('remo', 'Agente de la Liga, ¿eh? Soy Remo. Llevo toda la vida repartiendo peces a las orillas: a cada una, lo mismo.', 'Agent de la Lliga, eh? Soc en Remo. Fa tota la vida que reparteixo peixos a les vores: a cadascuna, el mateix.'),
    l('remo', 'Desde que apareció el remolino, nada llega igual a ningún sitio. Y mi cesta, hecha pedazos.', 'Des que va aparèixer el remolí, res no arriba igual enlloc. I la meva cistella, feta miques.'),
    l('remo', 'Las criaturas usan mis mimbres para sus nidos en las islas. Devuélveles la chispa y tráeme tres.', 'Les criatures fan servir els meus vims per als nius de les illes. Torna’ls l’espurna i porta-me’n tres.'),
  ],
  'sluices-open': [
    l('uni', 'Compuertas abiertas. El agua corre hacia la cala… a oscuras.', 'Comportes obertes. L’aigua corre cap a la cala… a les fosques.'),
    l('remo', 'Nácar salió a buscar conchas al atardecer. Con la cala a oscuras, no sabrá volver.', 'La Nàcar va sortir a buscar petxines al vespre. Amb la cala a les fosques, no sabrà tornar.'),
    l('uni', 'Alguien apagó los farolillos, y no fue el remolino. Tres combates y que se vea la orilla.', 'Algú va apagar els fanalets, i no va ser el remolí. Tres combats i que es vegi la vora.'),
    l('uni', 'Nota: con la cesta, en el Bosque y los Montes habrá compuertas que antes no se abrían.', 'Nota: amb la cistella, al Bosc i a les Muntanyes hi haurà comportes que abans no s’obrien.'),
  ],
  'lake-lit': [
    l('nacar', 'Tierra firme. Gracias, agente. Sin esas luces, todavía estaría dando vueltas.', 'Terra ferma. Gràcies, agent. Sense aquestes llums, encara estaria donant voltes.'),
    l('uni', 'Su gruta está aquí al lado. Dicen que Nácar lo sabe todo del lago.', 'La seva gruta és aquí al costat. Diuen que la Nàcar ho sap tot de l’estany.'),
  ],
  'nacar-riddles': [
    l('nacar', 'La Liga. Por fin. Soy Nácar: aquí se oye todo lo que pasa en el agua.', "La Lliga. Per fi. Soc la Nàcar: aquí se sent tot el que passa a l'aigua."),
    l('nacar', 'Dividir es repartir sin que nadie salga perdiendo. Tres acertijos y te cuento lo que oí.', 'Dividir és repartir sense que ningú no hi surti perdent. Tres endevinalles i t’explico el que vaig sentir.'),
  ],
  'nacar-opens': [
    l('nacar', 'Soy Nácar. En el agua se oye todo, ¿sabes? Y anoche oí una voz redonda.', 'Soc la Nàcar. A l’aigua se sent tot, saps? I ahir a la nit vaig sentir una veu rodona.'),
    l('nacar', 'Decía: «Que nadie reparta nada. Que todo gire hasta el cero».', 'Deia: «Que ningú no reparteixi res. Que tot giri fins al zero».'),
    l('nacar', 'Después, el remolino creció. Mi gruta sale justo a su lado. Ve.', 'Després, el remolí va créixer. La meva gruta surt just al seu costat. Vés-hi.'),
  ],
  'remolino-appears': [
    l('remolino', '¡Girar, girar! ¡Nada se reparte! ¡Todo para el remolino!', 'Girar, girar! Res no es reparteix! Tot per al remolí!'),
    l('uni', 'Cada reparto justo te frena. Prepárate.', "Cada repartiment just et frena. Prepara't."),
    l('remolino', '¡Nadie para a un remolino!', 'Ningú no atura un remolí!'),
  ],
  'remolino-shield': [
    l('uni', 'Ha cerrado dos compuertas a su alrededor. Sin abrirlas, no llegamos.', 'Ha tancat dues comportes al seu voltant. Sense obrir-les, no hi arribem.'),
    l('remolino', 'CERRADO. NADA PASA. NADA SE REPARTE.', 'TANCAT. RES NO PASSA. RES NO ES REPARTEIX.'),
    l('uni', 'Con la cesta, sí. Un reparto justo por compuerta.', 'Amb la cistella, sí. Un repartiment just per comporta.'),
  ],
  'remolino-shield-crack': [
    l('remolino', 'Una compuerta abierta… ¿Cómo sabes repartir así?', 'Una comporta oberta… Com saps repartir així?'),
    l('uni', 'Una más y estamos dentro.', 'Una més i som a dins.'),
  ],
  'remolino-shrinks': [l('remolino', 'Cada reparto justo… me hace más lento. Esto no era el plan.', 'Cada repartiment just… em fa més lent. Això no era el pla.')],
  'lake-finale': [
    l('rizo', 'Uf… Era una onda pequeñita. Una voz me dijo que, si giraba sin parar, me lo quedaría todo.', "Uf… Era una ona petitona. Una veu em va dir que, si girava sense parar, m'ho quedaria tot."),
    l('rizo', 'Firmaba con un cero.', 'Signava amb un zero.'),
    l('remo', 'En el muelle hay sitio, Rizo. Aquí se reparte, no se acapara.', 'Al moll hi ha lloc, Ris. Aquí es reparteix, no s’acapara.'),
    l('uni', 'Otra vez ese cero, {apodo}. Cada vez está más cerca.', 'Un altre cop aquest zero, {apodo}. Cada cop és més a prop.'),
  ],
  'lake-after-ending': [
    l('uni', 'Lago del Reparto, a salvo. Pronto se abrirán más caminos.', "Estany del Repartiment, a resguard. Aviat s'obriran més camins."),
    l('uni', 'Mientras, Remo, Nácar y Rizo tienen encargos para ti.', 'Mentrestant, en Remo, la Nàcar i en Ris tenen encàrrecs per a tu.'),
  ],
  'idle-remo': [l('remo', 'Veinticuatro peces, seis orillas: cuatro por orilla. Ni uno más, ni uno menos.', 'Vint-i-quatre peixos, sis vores: quatre per vora. Ni un més, ni un menys.')],
  'idle-nacar': [l('nacar', 'Veintitrés entre cinco: cuatro, y sobran tres. Lo que sobra también cuenta.', 'Vint-i-tres entre cinc: quatre, i en sobren tres. El que sobra també compta.')],
  'idle-rizo': [l('rizo', 'Ya no giro. Ahora reparto ondas: a cada orilla, la misma.', 'Ja no giro. Ara reparteixo ones: a cada vora, la mateixa.')],
  'bruno-bridge': [
    l('bruno', '¡Yo no he sido! Me dormí y, ¡cataplum!, cinco huecos. Y al otro lado está el Castillo de las Sumas.', 'Jo no he estat! Em vaig adormir i, patapam!, cinc forats. I a l’altra banda hi ha el Castell de les Sumes.'),
    l('bruno', 'Han sido los Tachones, una banda de gomitas que se come la madera. Torpes, pero hambrientos.', 'Han estat els Ratllots, una colla de gometes que es menja la fusta. Matussers, però afamats.'),
    l('bruno', 'Tengo tablones de varios largos. Cada hueco pide un número exacto: ni un palmo más, ni uno menos.', 'Tinc taulons de diversos llargs. Cada forat demana un número exacte: ni un pam més, ni un menys.'),
    l('uni', 'Hay más de una forma de cerrar cada hueco, agente. Elige la que quieras: si suma justo, vale.', 'Hi ha més d’una manera de tancar cada forat, agent. Tria la que vulguis: si suma just, val.'),
  ],
  'bridge-tachon': [
    l('tachon', '¡Eh, eh! ¡Que me caigo! ¡Plof!', 'Eh, eh! Que caic! Plof!'),
    l('uni', 'Ha dejado una nota flotando: «Por orden del jefe. Firmado: 0». Otra vez el cero.', 'Ha deixat una nota surant: «Per ordre del cap. Signat: 0». Un altre cop el zero.'),
  ],
  'bridge-twist': [
    l('bruno', 'Último hueco y casi sin tablones. Aquí ya no vale cualquiera: solo una combinación encaja.', 'Últim forat i gairebé sense taulons. Aquí ja no val qualsevol: només una combinació encaixa.'),
    l('uni', 'Un reto de verdad. Sin prisa: descarta los que no caben.', 'Un repte de debò. Sense pressa: descarta els que no hi caben.'),
  ],
  'pedrolo-castle': [
    l('pedrolo', 'Alto. Pedrolo, portero del Castillo de las Sumas. Trescientos años de servicio y ni un día libre.', 'Alto. En Pedrolo, porter del Castell de les Sumes. Tres-cents anys de servei i ni un dia de festa.'),
    l('pedrolo', 'El Borrón dejó aquí una campana del reloj. Aina, la Guardiana, solo la devuelve a quien demuestra que sabe sumar.', 'El Borrón va deixar aquí una campana del rellotge. L’Aina, la Guardiana, només la torna a qui demostra que sap sumar.'),
    l('pedrolo', 'Cuatro salas, cuatro llaves. Luego, el trono. Y un consejo gratis: cuando Aina carga, escudo. Así paras el golpe fuerte.', 'Quatre sales, quatre claus. Després, el tron. I un consell de franc: quan l’Aina carrega, escut. Així atures el cop fort.'),
    l('pedrolo', 'Ah, y otra aprendiz, Nora, pasó por aquí esta mañana. Iba con prisa.', 'Ah, i una altra aprenent, la Nora, ha passat per aquí aquest matí. Anava amb pressa.'),
  ],
  'aina-throne': [
    l('aina', 'Cuatro llaves. No está mal. Pero las llaves se ganan; la campana se merece.', 'Quatre claus. No està malament. Però les claus es guanyen; la campana es mereix.'),
    l('aina', 'Duelo y prueba: doce cuentas, sin prisa y sin trampas. En guardia, Calculista.', 'Duel i prova: dotze comptes, sense pressa i sense trampes. En guàrdia, Calculista.'),
  ],
  'aina-phase': [
    l('aina', 'Interesante. Segunda ronda: aquí es donde la mayoría se rinde.', 'Interessant. Segona ronda: aquí és on la majoria es rendeix.'),
  ],
  'aina-bell': [
    l('aina', 'Lo has merecido. El Sello de la Suma, con tus estrellas. Y la campana.', 'T’ho has merescut. El Segell de la Suma, amb les teves estrelles. I la campana.'),
    l('aina', 'Con el sello va un poder: el tablón. Hay huecos en el río que solo se cruzan así.', 'Amb el segell va un poder: el tauló. Hi ha forats al riu que només es creuen així.'),
    l('aina', 'Y una cosa más: la Varita de Tiza. Úsala bien.', 'I una cosa més: la Vareta de Guix. Fes-la servir bé.'),
    l('uni', 'La campana vuelve a la torre del reloj. Vamos al pueblo: Tecla querrá oírla.', 'La campana torna a la torre del rellotge. Anem al poble: la Tecla la voldrà sentir.'),
  ],
  'tecla-trufa': [
    l('tecla', 'Esa campana… cuarenta años sin oírla. Buen trabajo, agente.', 'Aquesta campana… quaranta anys sense sentir-la. Bona feina, agent.'),
    l('tecla', 'Pero hay novedades: los Tachones se han llevado a Trufa, mi criatura come-zarzas.', 'Però hi ha novetats: els Ratllots s’han endut la Trufa, la meva criatura menja-esbarzers.'),
    l('tecla', 'Sin ella, una muralla de zarzas tapa la Torre de las Restas. Casualidad, ¿verdad? No lo creo.', 'Sense ella, una muralla d’esbarzers tapa la Torre de les Restes. Casualitat, oi? No ho crec.'),
    l('uni', 'Lina sabe dónde se esconden esos Tachones: en su cueva. Vamos.', 'La Lina sap on s’amaguen aquests Ratllots: a la seva cova. Som-hi.'),
  ],
  'trufa-freed': [
    l('lina', 'Ahí está Trufa. Atada con… ¿una goma de borrar?', 'Allà hi ha la Trufa. Lligada amb… una goma d’esborrar?'),
    l('capitan-tachon', '¡Esto no queda así! ¡El jefe se va a enterar! ¡Tachones, en retirada!', 'Això no queda així! El cap se n’assabentarà! Ratllots, en retirada!'),
    l('uni', 'El Capitán Tachón ha dejado un papel: una cuenta tachada y un cero bien gordo. Lo guardo.', 'El Capità Ratllot ha deixat un paper: un compte ratllat i un zero ben gros. Me’l guardo.'),
    l('trufa', '¡Ñam! Tengo un hambre de zarzas…', 'Nyam! Tinc una gana d’esbarzers…'),
  ],
  'brambles-twist': [
    l('trufa', 'Última capa. Quedan las zarzas justas: si me das de más, me empacho; si me das de menos, me quedo con hambre.', 'Última capa. Queden els esbarzers justos: si me’n dones de més, m’empatxo; si me’n dones de menys, em quedo amb gana.'),
  ],
  'brambles-gone': [
    l('trufa', '¡Ñam! Muralla despejada. Y yo, llenita.', 'Nyam! Muralla neta. I jo, ben tipa.'),
    l('lina', 'La Torre de las Restas. Te espero en la puerta: tengo algo que contarte de su guardián.', 'La Torre de les Restes. T’espero a la porta: t’he d’explicar una cosa del seu guardià.'),
    l('uni', 'Trufa se apunta al equipo. Si encontramos zarzas en otra región, ya sabemos quién se encarga.', 'La Trufa s’apunta a l’equip. Si trobem esbarzers en una altra regió, ja sabem qui se n’encarrega.'),
  ],
  'lina-tower': [
    l('nora', 'Vaya, vaya. Tú debes de ser {apodo}. Soy Nora. Yo ya he estado arriba.', 'Vaja, vaja. Tu deus ser {apodo}. Soc la Nora. Jo ja he estat a dalt.'),
    l('nora', 'Quito no me ha dado la campana: dice que me falta paciencia. Te dejo la revancha a ti.', 'En Quito no m’ha donat la campana: diu que em falta paciència. Et deixo la revenja a tu.'),
    l('lina', 'Ya la has oído. Cuatro llaves y Quito. Truco de exploradora: cuando cargue, escudo.', 'Ja l’has sentida. Quatre claus i en Quito. Truc d’exploradora: quan carregui, escut.'),
  ],
  'quito-throne': [
    l('quito', 'Cuatro llaves. Quito, Guardián de la Torre. Quito, de quitar: quito nubes, quito prisas, quito excusas.', 'Quatre claus. En Quito, Guardià de la Torre. Quito, de treure: trec núvols, trec presses, trec excuses.'),
    l('quito', 'Duelo y prueba. Restas de verdad. Que gane quien piense mejor.', 'Duel i prova. Restes de debò. Que guanyi qui pensi millor.'),
  ],
  'quito-phase': [
    l('quito', 'Me has quitado más de lo que esperaba. Segunda ronda.', 'M’has tret més del que esperava. Segona ronda.'),
  ],
  'quito-bell': [
    l('quito', 'Paciencia y cabeza. Te has ganado el Sello de la Resta. Y la campana.', 'Paciència i cap. T’has guanyat el Segell de la Resta. I la campana.'),
    l('quito', 'Su poder: quitar bloques. Hay caminos tapados con piedras que solo se abren restando.', 'El seu poder: treure blocs. Hi ha camins tapats amb pedres que només s’obren restant.'),
    l('quito', 'Y te quito… digo, te doy, la Goma de Quito.', 'I et trec… vull dir, et dono, la Goma d’en Quito.'),
    l('uni', 'Dos sellos, dos campanas. Hora de la revancha, agente: el Borrón está en el claro del este.', 'Dos segells, dues campanes. Hora de la revenja, agent: el Borrón és a la clariana de l’est.'),
  ],
  'idle-trufa': [
    l('trufa', 'Zarzas del bosque, zarzas del río… Las pruebo todas. Por la ciencia.', 'Esbarzers del bosc, esbarzers del riu… Els tasto tots. Per la ciència.'),
  ],
  'cuco-castle': [
    l('cuco', '¡Uh-uh! La Liga. Soy Cuco, portero del Castillo de las Decenas. Te abro mi árbol, que hay un cofre.', 'Uh-uh! La Lliga. Soc en Cuco, porter del Castell de les Desenes. T’obro el meu arbre, que hi ha un cofre.'),
    l('cuco', 'Decimón guarda la tercera campana. Cuenta de diez en diez y no perdona un despiste.', 'En Decimó guarda la tercera campana. Compta de deu en deu i no perdona un descuit.'),
    l('cuco', 'Uh-uh. Cuando cargue, escudo: los búhos lo vemos venir. Y Nora entró ayer. Todavía no ha salido.', 'Uh-uh. Quan carregui, escut: els mussols ho veiem venir. I la Nora hi va entrar ahir. Encara no n’ha sortit.'),
  ],
  'decimon-throne': [
    l('decimon', 'Decimón. Todo lo cuento de diez en diez, hasta mis rivales.', 'En Decimó. Tot ho compto de deu en deu, fins i tot els meus rivals.'),
    l('decimon', 'Duelo y prueba: decenas, unidades y cuentas de cien. En guardia.', 'Duel i prova: desenes, unitats i comptes de cent. En guàrdia.'),
  ],
  'decimon-phase': [
    l('decimon', 'Has pasado de la primera decena. Pocos lo hacen.', 'Has passat de la primera desena. Pocs ho fan.'),
  ],
  'decimon-bell': [
    l('decimon', 'Decenas y unidades, cada una en su sitio. El Sello de las Decenas es tuyo. Y la campana.', 'Desenes i unitats, cadascuna al seu lloc. El Segell de les Desenes és teu. I la campana.'),
    l('decimon', 'El poder: la cuerda de nudos, de diez en diez. Hay ramas que solo se cruzan así.', 'El poder: la corda de nusos, de deu en deu. Hi ha branques que només es creuen així.'),
    l('decimon', 'Y diez de diez: te llevas la Lupa de las Cifras.', 'I deu de deu: t’emportes la Lupa de les Xifres.'),
    l('uni', 'Tercera campana camino del pueblo. Y el Gran Enredo, en el corazón del bosque.', 'Tercera campana camí del poble. I el Gran Embolic, al cor del bosc.'),
  ],
  'cima-fortress': [
    l('cima', 'Tres muelles. Boing. La Fortaleza de las Tablas está abierta.', 'Tres molles. Boing. La Fortalesa de les Taules és oberta.'),
    l('cima', 'Dentro, Multina guarda la cuarta campana y las botas de saltos. Cuando cargue, escudo: como con un alud.', 'A dins, la Multina guarda la quarta campana i les botes de salts. Quan carregui, escut: com amb una allau.'),
    l('cima', 'Y si ves a una tal Nora, dile que me devuelva el mapa.', 'I si veus una tal Nora, digues-li que em torni el mapa.'),
  ],
  'multina-throne': [
    l('multina', 'Multina. Lo multiplico todo: las piedras, los saltos, las ganas de ganar.', 'La Multina. Ho multiplico tot: les pedres, els salts, les ganes de guanyar.'),
    l('multina', 'Duelo y prueba: tablas, todas. En guardia.', 'Duel i prova: taules, totes. En guàrdia.'),
  ],
  'multina-phase': [
    l('multina', 'El doble de difícil a partir de ahora.', 'El doble de difícil a partir d’ara.'),
  ],
  'multina-bell': [
    l('multina', 'Tablas dominadas. El Sello de las Tablas, con tus estrellas, y la campana.', 'Taules dominades. El Segell de les Taules, amb les teves estrelles, i la campana.'),
    l('multina', 'El poder del sello: las botas de saltos. Subes de tantos en tantos, sin fallar un número.', 'El poder del segell: les botes de salts. Puges de tants en tants, sense fallar un número.'),
    l('multina', 'Y para la mano, el Tambor de las Tablas. Que suene a compás.', 'I per a la mà, el Tambor de les Taules. Que soni a compàs.'),
  ],
  'remo-palace': [
    l('remo', 'Tres mimbres. Con ellos arreglo la puerta del Palacio del Reparto.', 'Tres vims. Amb ells arreglo la porta del Palau del Repartiment.'),
    l('remo', 'Mitad, su Guardiana, lo reparte todo. Quien la gana se lleva la campana y la cesta.', 'La Meitat, la seva Guardiana, ho reparteix tot. Qui la guanya s’emporta la campana i la cistella.'),
    l('remo', 'Consejo de barquero: cuando cargue, escudo, como ante una ola. Y Nora salió de ahí empapada. No preguntes.', 'Consell de barquer: quan carregui, escut, com davant d’una onada. I la Nora en va sortir xopa. No preguntis.'),
  ],
  'mitad-throne': [
    l('mitad', 'Mitad. Reparto el agua, los peces y las derrotas: a partes iguales.', 'La Meitat. Reparteixo l’aigua, els peixos i les derrotes: a parts iguals.'),
    l('mitad', 'Duelo y prueba: repartir sin que nadie salga perdiendo. En guardia.', 'Duel i prova: repartir sense que ningú no hi surti perdent. En guàrdia.'),
  ],
  'mitad-phase': [
    l('mitad', 'Media fuerza, el doble de ganas.', 'Mitja força, el doble de ganes.'),
  ],
  'mitad-bell': [
    l('mitad', 'Repartos justos, uno tras otro. El Sello del Reparto es tuyo. Y la campana.', 'Repartiments justos, un rere l’altre. El Segell del Repartiment és teu. I la campana.'),
    l('mitad', 'El poder: la cesta del reparto. Las compuertas solo se abren con un reparto justo; lo que sobra, también cuenta.', 'El poder: la cistella del repartiment. Les comportes només s’obren amb un repartiment just; el que sobra, també compta.'),
    l('mitad', 'Y la mitad de mi equipaje, que no es poco: el Paraguas de Gotas.', 'I la meitat del meu equipatge, que no és poc: el Paraigua de Gotes.'),
    l('uni', 'Cinco campanas en la torre. Remo nos espera en el muelle.', 'Cinc campanes a la torre. En Remo ens espera al moll.'),
  ],
  // 10 dic 2026 (docs/MISIONES-3.md): frases a mitad de las misiones y escenas de para quién es cada una.
  'lantern-one': [
    l('uni', 'Una cría menos perdida. Y en el barro… una huella redonda.', 'Una cria menys perduda. I al fang… una petjada rodona.'),
  ],
  'lantern-two': [
    l('uni', 'Otra huella redonda. Van todas hacia el mismo sitio.', 'Una altra petjada rodona. Van totes cap al mateix lloc.'),
  ],
  'springs-one': [
    l('uni', 'Muelle recuperado. Su dueño saltaba de dos en dos: dos, cuatro, seis. Muy de esta región.', 'Molla recuperada. Qui la tenia saltava de dos en dos: dos, quatre, sis. Molt d’aquesta regió.'),
  ],
  'springs-two': [
    l('uni', 'Segundo muelle. Este iba de cinco en cinco. Uno más y la puerta es nuestra.', 'Segona molla. Aquesta anava de cinc en cinc. Una més i la porta és nostra.'),
  ],
  'cima-stones': [
    l('cima', 'Buenas botas. Con ellas se suben los saltos de piedra, contando de tanto en tanto.', 'Bones botes. Amb elles es pugen els salts de pedra, comptant de tant en tant.'),
    l('cima', 'Arriba, en el paso, viven Eco y su familia. Desde el alud, ni una noticia.', 'Dalt, al pas, hi viuen l’Eco i la seva família. Des de l’allau, ni una notícia.'),
    l('uni', 'Subimos y miramos. La Liga no deja a nadie bajo la nieve.', 'Pugem i mirem. La Lliga no deixa ningú sota la neu.'),
  ],
  'ice-one': [
    l('uni', 'Primera marmota en pie. Mira el cristal como quien mira un despertador.', 'Primera marmota dempeus. Mira el cristall com qui mira un despertador.'),
  ],
  'ice-two': [
    l('uni', 'Segunda. Bosteza, se estira… y señala la madriguera grande. La de Eco.', 'La segona. Badalla, s’estira… i assenyala el cau gran. El de l’Eco.'),
  ],
  'reeds-one': [
    l('uni', 'Mimbre uno. Y su dueño reparte sus peces con su hermano: seis entre dos, tres cada uno.', 'Vim número u. I qui el tenia reparteix els peixos amb el seu germà: sis entre dos, tres cadascun.'),
  ],
  'reeds-two': [
    l('uni', 'Mimbre dos. El nido se lo hará de hierba. Uno más y Remo tiene cesta.', 'Vim número dos. El niu se’l farà d’herba. Un més i en Remo té cistella.'),
  ],
  'remo-sluices': [
    l('remo', 'Cesta nueva. Ahora, las compuertas del muelle: cerradas desde que empezó el remolino.', 'Cistella nova. Ara, les comportes del moll: tancades des que va començar el remolí.'),
    l('remo', 'Se abren con un reparto justo. Ni un pez de más en ninguna cesta.', 'S’obren amb un repartiment just. Ni un peix de més a cap cistella.'),
    l('uni', 'Repartir con precisión. Especialidad de la casa.', 'Repartir amb precisió. Especialitat de la casa.'),
  ],
  'lake-one': [
    l('uni', 'Movimiento en el agua. Una nutria. Ha visto la luz y nada hacia aquí.', 'Moviment a l’aigua. Una llúdria. Ha vist la llum i neda cap aquí.'),
  ],
  'lake-two': [
    l('nacar', '¡Os veo! Una luz más y llego a la orilla.', 'Us veig! Una llum més i arribo a la vora.'),
  ],
  'bruno-bike': [
    l('bruno', 'Agente, los tablones que sobraron del puente no se iban a quedar ahí tirados.', 'Agent, els taulons que van sobrar del pont no es quedarien allà llençats.'),
    l('bruno', 'Una bici. Hecha a mano. Tira un poco a la izquierda, pero corre que vuela.', 'Una bici. Feta a mà. Tira una mica a l’esquerra, però corre que vola.'),
    l('uni', 'Vehículo oficial de la Liga. Bueno… casi.', 'Vehicle oficial de la Lliga. Bé… gairebé.'),
  ],
};

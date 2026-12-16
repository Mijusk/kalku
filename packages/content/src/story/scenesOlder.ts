import type { DialogLine, SceneId } from './scenes.js';

/**
 * «Aventura»: los diálogos de Pradera Uno para 8–12 años (docs/JUEGO-SIN-FIN.md §1).
 * Mismos pasos y mismas mates que la versión de 5–8; cambia el tono: humor,
 * misterio y la Liga de Calculistas. Mismo número de líneas en el prólogo
 * (cada línea es una viñeta).
 */
const l = (who: DialogLine['who'], es: string, ca: string): DialogLine => ({ who, text: { es, ca } });

export const SCENES_OLDER: Readonly<Record<SceneId, readonly DialogLine[]>> = {
  // Tres viñetas y, enseguida, el duelo del primer minuto (coldOpen.ts). Aventura: de noche, delante de casa.
  prologue: [
    l(
      'narrator',
      'Kalku funciona con números: los puentes se sostienen con sumas y el reloj de la plaza da las horas con sus campanas.',
      'Kalku funciona amb números: els ponts s’aguanten amb sumes i el rellotge de la plaça toca les hores amb les seves campanes.',
    ),
    l(
      'narrator',
      'Esta noche, algo está borrando los números de Pradera Uno. Las campanas se callan, una a una.',
      'Aquesta nit, alguna cosa està esborrant els números de Pradera Un. Les campanes callen, una per una.',
    ),
    l(
      'narrator',
      'Y está justo delante de tu casa. Sales en pijama…',
      'I és just davant de casa teva. Surts en pijama…',
    ),
  ],
  'cold-open-wake': [
    l('uni', '¡Por fin! Soy Uni, chispa de la Liga de Calculistas. Y eso es el Gran Borrón.', 'Per fi! Soc la Uni, espurna de la Lliga de Calculistes. I això és el Gran Borrón.'),
    l('borron', 'Mmm… Esa panadería huele a números recién hechos.', 'Mmm… Aquesta fleca fa olor de números acabats de fer.'),
    l('uni', 'Toca la carta y resuelve la cuenta: ¡chispa a los ojos!', 'Toca la carta i resol el compte: espurna als ulls!'),
  ],
  'cold-open-hit': [
    l('borron', '¡ÑAM! Una casa gris, qué rica. ¿Quién sigue?', 'NYAM! Una casa grisa, que bona. Qui és el següent?'),
    l('uni', 'Mía ha salvado su naranja. ¡Ahora va a por Bruno!', 'La Mia ha salvat el seu taronja. Ara va per en Bruno!'),
  ],
  'cold-open-eaten': [
    l('borron', 'Y de postre… ¡la torre de las campanas!', 'I de postres… la torre de les campanes!'),
    l('uni', '¡El campanero es sordo y no le oye! ¡Despiértalo!', 'El campaner és sord i no el sent! Desperta’l!'),
  ],
  'cold-open-erase': [
    l('borron', '¡Basta de chispas! ¡Que se borre TODO!', 'Prou d’espurnes! Que s’esborri TOT!'),
    l('uni', '¡No tenemos escudo!', 'No tenim escut!'),
  ],
  'cold-open-flee': [
    l('tecla', '¡Atrás! Este pueblo todavía tiene Calculista.', 'Enrere! Aquest poble encara té Calculista.'),
    l('borron', 'Me llevo las campanas… pero me has dejado marca.', 'M’emporto les campanes… però m’has deixat marca.'),
  ],
  'cold-open-praise': [l('tecla', 'Cuatro chispas, y delante de eso. Mía, Bruno y el campanero están a salvo.', 'Quatre espurnes, i davant d’això. La Mia, en Bruno i el campaner estan a salvo.')],
  'cold-open-praise-helped': [l('tecla', 'Has seguido aunque costaba. Mía, Bruno y el campanero están a salvo.', 'Has continuat encara que costava. La Mia, en Bruno i el campaner estan a salvo.')],
  'cold-open-lid': [
    l('tecla', 'Soy la abuela Tecla. Lo que sabes no se borra.', 'Soc l’àvia Tecla. El que saps no s’esborra.'),
    l('uni', 'Se ha llevado las campanas. Cuando suenen todas, el tiempo volverá a andar.', 'S’ha endut les campanes. Quan sonin totes, el temps tornarà a caminar.'),
  ],
  'uni-hello': [
    l('uni', 'Ya amanece. Y no, no soy una luciérnaga: soy una chispa de la Liga.', 'Ja clareja. I no, no soc una cuca de llum: soc una espurna de la Lliga.'),
    l('uni', 'El borrado te ha dejado sin colores. Déjame verte bien: ¿cómo eras?', 'L’esborrada t’ha deixat sense colors. Deixa’m veure’t bé: com eres?'),
  ],
  'tecla-training': [
    l('tecla', '{apodo}. Soy Tecla, de la Liga de Calculistas. Mi tapa está gris: cada cuenta la repinta. Piensa sin prisa.', '{apodo}. Soc la Tecla, de la Lliga de Calculistes. La meva tapa és grisa: cada compte la repinta. Pensa sense pressa.'),
  ],
  'tecla-training-done': [
    l('tecla', 'Uf. Ya no tengo edad. Quédatela: es tu Escudo, agente {apodo}.', 'Uf. Ja no tinc edat. Queda-te-la: és el teu Escut, agent {apodo}.'),
    l('uni', 'Vamos a por las campanas. Primera pista: un Sumus Brote asustado en la hierba alta. Devuélvele la chispa.', 'Anem a buscar les campanes. Primera pista: un Sumus Brot espantat a l’herba alta. Torna-li l’espurna.'),
  ],
  // Dos globos antes de jugar; cada regla, cuando aparece (revisión del 13 dic, cambio 3).
  'first-battle-tip': [
    l('uni', 'Sin chispa ni te reconoce. Cada turno salen cartas de cuentas: lanza la que brilla y resuélvela.', 'Sense espurna ni et reconeix. Cada torn surten cartes de comptes: llança la que brilla i resol-la.'),
  ],
  'first-battle-shield': [
    l('uni', 'El bocadillo avisa de un golpe. Para con la tapa de Tecla, tu Escudo, o pierdes un corazón.', 'La bafarada avisa d’un cop. Atura’l amb la tapa de la Tecla, el teu Escut, o perds un cor.'),
  ],
  'shield-remind': [l('uni', 'Si el bocadillo avisa de un golpe, usa el Escudo: así no pierdes corazones.', 'Si la bafarada avisa d’un cop, fes servir l’Escut: així no perds cors.')],
  'color-back': [l('uni', 'El gris se retira. Cada cuenta tuya le devuelve un trozo de color a Kalku.', 'El gris es retira. Cada compte teu retorna un tros de color a Kalku.')],
  'first-battle-miss': [
    l('uni', 'Fallar solo te da una pista y otro intento. Si te atascas, llámame y la hacemos juntos: 2 veces por combate.', 'Fallar només et dona una pista i un altre intent. Si t’encalles, crida’m i el fem junts: 2 vegades per combat.'),
  ],
  'first-battle-chain': [
    l('uni', 'Cada acierto a la primera carga el Chispómetro. Lleno, suelta la Cadena: tres cuentas seguidas que lo aturden.', 'Cada encert a la primera carrega l’Espurnòmetre. Ple, deixa anar la Cadena: tres comptes seguits que l’atordeixen.'),
  ],
  'first-battle-hit': [
    l('uni', 'Recupera color. Buena señal: los testigos con color hablan más.', 'Recupera color. Bon senyal: els testimonis amb color parlen més.'),
    l('uni', 'Cada bicho es débil a la operación contraria a la suya: un Sumus odia las restas. Úsalo.', 'Cada bestiola és feble a l’operació contrària a la seva: un Sumus odia les restes. Fes-ho servir.'),
  ],
  'first-battle-rescue': [
    l('uni', 'Ya casi brilla. «Rescatar»: junta las piedras que hacen su chispa justa y tenemos testigo.', 'Ja gairebé brilla. «Rescatar»: ajunta les pedres que fan la seva espurna justa i tenim testimoni.'),
  ],
  'first-rescue-done': [
    l('uni', 'Testigo a salvo, y una chispa menos para el Borrón. Vio adónde se llevó las campanas.', 'Testimoni a salvo, i una espurna menys per al Borrón. Va veure on es va endur les campanes.'),
    l('tecla', 'Bruno, el carpintero, estaba junto al puente cuando se cayó. Interrógale… con amabilidad.', 'En Bruno, el fuster, era vora el pont quan va caure. Interroga’l… amb amabilitat.'),
  ],
  'bruno-fixes': [
    l('bruno', 'Cinco huecos, cinco cuentas exactas. Eres de fiar, {apodo}. Entre las tablas había virutas grises que huelen a cuaderno viejo.', 'Cinc forats, cinc comptes exactes. Ets de fiar, {apodo}. Entre les taules hi havia encenalls grisos que fan olor de quadern vell.'),
    l('uni', 'Pista anotada. Al otro lado, el Castillo de las Sumas y un portero de piedra que no parece de los que charlan.', 'Pista anotada. A l’altra banda, el Castell de les Sumes i un porter de pedra que no sembla dels que xerren.'),
  ],
  'lina-cave': [
    l('lina', '¡Agente! Soy Lina. Los Tachones han hecho de mi cueva su guarida: apagaron los cristales y dejaron Restus de guardia.', 'Agent! Soc la Lina. Els Ratllots han fet de la meva cova el seu cau: cristalls apagats i Restus de guàrdia.'),
    l('lina', 'Como si alguien les diera órdenes. Enciende los cristales y veremos dónde tienen a Trufa.', 'Com si algú els donés ordres. Encén els cristalls i veurem on tenen la Trufa.'),
  ],
  'pedrolo-riddles': [
    l('pedrolo', 'Alto. Pedrolo, guardián de la Puerta. Llevo trescientos años sin dejar pasar a nadie y no pienso estropear la racha.', 'Alto. En Pedrolo, guardià de la Porta. Fa tres-cents anys que no deixo passar ningú i no penso espatllar la ratxa.'),
    l('pedrolo', 'Bueno, salvo a quien resuelva mis tres acertijos. Piensa con calma: las piedras no tenemos prisa.', 'Bé, llevat de qui resolgui les meves tres endevinalles. Pensa amb calma: les pedres no tenim pressa.'),
  ],
  'borron-appears': [
    l('borron', '¡ÑAM! ¿Más chispas sueltas para mí? Si me quitas los números, desapareceré… ¡como del cuaderno donde nací!', 'NYAM! Més espurnes soltes per a mi? Si em treus els números, desapareixeré… com del quadern on vaig néixer!'),
    l('uni', 'La otra noche no teníamos escudo ni método. Ahora sí. Caso cerrado, Gran Borrón.', 'L’altra nit no teníem escut ni mètode. Ara sí. Cas tancat, Gran Borrón.'),
  ],
  'borron-shrinks': [l('borron', '¡Eh! ¡Sin números me encojo! Esto no estaba en el plan…', 'Eh! Sense números m’encongeixo! Això no era al pla…')],
  finale: [
    l('borroncito', 'Snif… Era un tachón de un cuaderno viejo. Una voz me pidió los números y la campana grande. Firmaba con un cero.', 'Snif… Era una ratllada d’un quadern vell. Una veu em va demanar els números i la campana gran. Signava amb un zero.'),
    l('tecla', 'Un cero… Eso explica muchas cosas. Pequeño, aquí tendrás tachones de sobra.', 'Un zero… Això explica moltes coses. Petit, aquí tindràs ratllades de sobres.'),
    l('uni', 'Pradera Uno recupera sus colores, agente {apodo}. Pero en el Bosque de las Decenas también faltan números… Continuará.', 'Pradera Un recupera els colors, agent {apodo}. Però al Bosc de les Desenes també hi falten números… Continuarà.'),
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
    l('olma', 'Vienes de la Liga, ¿no? Soy Olma, guardabosques. Algo ha liado decenas y unidades: donde ponía 47, ahora pone 74.', 'Véns de la Lliga, oi? Soc l’Olma, guardaboscos. Alguna cosa ha embolicat desenes i unitats: on deia 47, ara diu 74.'),
    l('olma', 'Cada familia necesita un saco con sus bellotas exactas. Ayúdame a llenarlos.', 'Cada família necessita un sac amb els seus glans exactes. Ajuda’m a omplir-los.'),
  ],
  'olma-path': [
    l('olma', 'Sacos listos. Lo urgente: anochece, alguien apagó adrede los farolillos y las crías no encuentran sus madrigueras.', 'Sacs a punt. Ara urgeix això: es fa fosc, algú ha apagat els fanalets i les cries no troben els caus.'),
    l('uni', 'Tres farolillos, tres combates. Y con luz veremos quién ha pasado por aquí.', 'Tres fanalets, tres combats. I amb llum veurem qui ha passat per aquí.'),
  ],
  'olma-lanterns': [
    l('olma', 'Las crías, en casa. Y con luz se ven huellas que van al Árbol Hueco. Huellas… redondas. Como ceros.', 'Les cries, a casa. I amb llum es veuen petjades que van a l’Arbre Buit. Petjades… rodones. Com zeros.'),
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
    l('ovillo', 'Uf… Era un ovillo de lana. Una voz me dijo: «Si lo lías todo, se fijarán en ti». Firmaba con un cero.', 'Uf… Era un cabdell de llana. Una veu em va dir: «Embolica-ho tot i et miraran». Signava amb un zero.'),
    l('olma', 'Aquí nadie te va a olvidar, Ovillo. Te quedas a contar bellotas conmigo.', 'Aquí ningú no t’oblidarà, Cabdell. Et quedes a comptar glans amb mi.'),
    l('uni', 'Bosque resuelto, agente {apodo}. Pero ese cero va siempre un paso por delante…', 'Bosc resolt, agent {apodo}. Però aquest zero sempre va un pas per davant…'),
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
    l('cima', 'Agente de la Liga, ¿eh? Soy Cima. Un alud bajó rodando, como empujado, y cerró la Fortaleza de un portazo.', 'Agent de la Lliga, eh? Soc la Cima. Una allau va baixar rodolant, com empesa, i va tancar la Fortalesa d’un cop.'),
    l('cima', 'Es una puerta de muelles, y los muelles los tienen ahora las criaturas para saltar. Tráeme tres y abrimos.', 'És una porta de molles, i ara les molles les tenen les criatures per saltar. Porta-me’n tres i obrim.'),
  ],
  'stones-climbed': [
    l('uni', 'La madriguera de Eco está bajo la nieve. Las marmotas despiertan cuando brillan los cristales, y alguien los apagó.', 'El cau de l’Eco és sota la neu. Les marmotes es desperten quan brillen els cristalls, i algú els va apagar.'),
    l('uni', 'Estas botas suben donde antes no llegábamos. En la pradera y el bosque habrá rincones que no vimos.', 'Aquestes botes pugen on abans no arribàvem. Al prat i al bosc hi haurà racons que no vam veure.'),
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
    l('eco', 'La Liga… la Liga. Soy Eco. Antes de dormirme oí una voz redonda: «Multiplícalo todo por cero y desaparecerá».', 'La Lliga… la Lliga. Soc l’Eco. Abans d’adormir-me vaig sentir una veu rodona: «Multiplica-ho tot per zero i desapareixerà».'),
    l('eco', 'Después, el Gran Alud empezó a rodar. Mi cueva sale a la cima. Ve.', 'Després, la Gran Allau va començar a rodolar. La meva cova surt al cim. Vés-hi.'),
  ],
  'alud-appears': [
    l('alud', '¡Por cero! ¡Todo por cero! ¡Así no quedará nada!', 'Per zero! Tot per zero! Així no en quedarà res!'),
    l('uni', 'Por cero sale cero, sí. Pero tú no eres un cero. Vamos a demostrártelo, cuenta a cuenta.', "Per zero surt zero, sí. Però tu no ets un zero. T'ho demostrarem, compte a compte."),
  ],
  'alud-shield': [
    l('alud', 'NADIE SUBE. NADIE CUENTA. TODO RUEDA.', 'NINGÚ NO PUJA. NINGÚ NO COMPTA. TOT RODOLA.'),
    l('uni', 'Se ha encerrado en un escudo de rocas. Con las botas, dos subidas por las piedras y el escudo cae.', 'S’ha tancat en un escut de roques. Amb les botes, dues pujades per les pedres i l’escut cau.'),
  ],
  'alud-shield-crack': [
    l('alud', 'Una grieta… ¿Cómo has llegado hasta aquí arriba?', 'Una esquerda… Com has arribat fins aquí dalt?'),
    l('uni', 'Saltando de n en n. Una subida más y tendrá que escucharnos.', 'Saltant de n en n. Una pujada més i ens haurà d’escoltar.'),
  ],
  'alud-shrinks': [l('alud', 'Cada cuenta bien hecha… me frena. Esto no era el plan.', 'Cada compte ben fet… em frena. Això no era el pla.')],
  'mountain-finale': [
    l('bolita', 'Uf… Era una bola de nieve pequeñita. Una voz me dijo que, rodando, todos me verían. Firmaba con un cero.', 'Uf… Era una bola de neu petitona. Una veu em va dir que, rodolant, tothom em veuria. Signava amb un zero.'),
    l('cima', 'Aquí arriba se te ve muy bien, Bolita. Quédate en el refugio.', 'Aquí dalt se’t veu molt bé, Boleta. Queda’t al refugi.'),
    l('uni', 'Montes resueltos, agente {apodo}. El cero ya ha fallado tres veces: tendrá que dar la cara.', 'Monts resolts, agent {apodo}. El zero ja ha fallat tres vegades: haurà de donar la cara.'),
  ],
  'mountain-after-ending': [
    l('uni', 'Mientras seguimos la pista del cero, Cima, Eco y Bolita tienen encargos para ti.', "Mentre seguim la pista del zero, la Cima, l'Eco i la Boleta tenen encàrrecs per a tu."),
  ],
  'idle-cima': [l('cima', 'Diez dedos, dos manos: cinco por dos. La montaña te enseña a contar en grupos.', "Deu dits, dues mans: cinc per dos. La muntanya t'ensenya a comptar en grups.")],
  'idle-eco': [l('eco', 'Siete por ocho, cincuenta y seis… seis… seis. Ese siempre se resiste.', 'Set per vuit, cinquanta-sis… sis… sis. Aquest sempre es resisteix.')],
  'idle-bolita': [l('bolita', 'Ya no ruedo. Ahora cuento copos: de diez en diez, que es más rápido.', 'Ja no rodolo. Ara compto flocs: de deu en deu, que és més ràpid.')],
  // Valle del Mercado (15 dic): Mercè la tendera, Teo el tejedor, Ona la aguadora, la Romana y la Tortuga Báscula.
  'market-arrive': [
    l('uni', 'El Valle del Mercado. Aquí todo se pesa y se mide… y alguien ha borrado las etiquetas.', 'La Vall del Mercat. Aquí tot es pesa i es mesura… i algú ha esborrat les etiquetes.'),
    l('uni', 'Etiquetas en blanco, con un cero en la esquina. Vamos a la plaza.', 'Etiquetes en blanc, amb un zero al racó. Anem a la plaça.'),
  ],
  'merce-hello': [
    l('merce', 'Agente de la Liga, ¿verdad? Soy Mercè. Sin etiquetas no sé cuánto pesa nada ni cuánto cuesta.', 'Agent de la Lliga, oi? Soc la Mercè. Sense etiquetes no sé quant pesa res ni quant costa.'),
    l('merce', 'Las criaturas juegan con ellas por el valle. Devuélveles la chispa y tráeme tres.', 'Les criatures hi juguen per la vall. Torna’ls l’espurna i porta-me’n tres.'),
  ],
  'labels-one': [
    l('uni', 'Una etiqueta: «1 kg». Mil gramos. Apúntalo.', 'Una etiqueta: «1 kg». Mil grams. Apunta-ho.'),
  ],
  'labels-two': [
    l('uni', '«1 m»: cien centímetros. Queda una.', '«1 m»: cent centímetres. En queda una.'),
  ],
  'merce-castle': [
    l('merce', 'Gracias. El castillo está cerrado: la Romana pesa a ojo y se ha quedado la séptima campana.', 'Gràcies. El castell és tancat: la Romana pesa a ull i s’ha quedat la setena campana.'),
    l('merce', 'Cuando cargue su golpe, escudo. Y mira siempre la unidad.', 'Quan carregui el cop, escut. I mira sempre la unitat.'),
  ],
  'romana-throne': [
    l('romana', 'La Romana, para servirte. Medio kilo pesa más que un kilo: 500 es más que 1, eso lo sabe cualquiera.', 'La Romana, per servir-te. Mig quilo pesa més que un quilo: 500 és més que 1, això ho sap tothom.'),
    l('romana', 'Demuéstrame lo contrario. ¡En guardia!', 'Demostra’m el contrari. En guàrdia!'),
  ],
  'romana-phase': [
    l('romana', '¿Gramos y kilos no son lo mismo? Sigo.', 'Grams i quilos no són el mateix? Continuo.'),
  ],
  'romana-bell': [
    l('romana', 'Medida justa, trato justo. El Sello de la Medida, la séptima campana y mi balanza de bolsillo.', 'Mesura justa, tracte just. El Segell de la Mesura, la setena campana i la meva balança de butxaca.'),
    l('uni', 'Primero la unidad, después el número. Teo está en los telares.', 'Primer la unitat, després el número. En Teo és als telers.'),
  ],
  'teo-giants': [
    l('teo', 'Soy Teo, tejedor. Los gigantes de la fiesta han perdido la altura: alguien se la borró, con un cero.', 'Soc en Teo, teixidor. Els gegants de la festa han perdut l’alçada: algú la hi va esborrar, amb un zero.'),
    l('teo', 'Mis cajas de tela cortan el camino a la fuente. Con esa balanza, pésalas y las movemos.', 'Les meves caixes de tela tallen el camí a la font. Amb aquesta balança, pesa-les i les movem.'),
  ],
  'crates-done': [
    l('teo', 'Paso libre. Ona, la aguadora, está en la fuente: sin luz no puede preparar la fiesta.', 'Pas lliure. L’Ona, l’aiguadora, és a la font: sense llum no pot preparar la festa.'),
    l('uni', 'Tres farolillos. Vamos.', 'Tres fanalets. Som-hi.'),
  ],
  'fountain-one': [
    l('uni', 'Un farolillo. Un gigante ha recuperado su altura: tres metros, trescientos centímetros.', 'Un fanalet. Un gegant ha recuperat l’alçada: tres metres, tres-cents centímetres.'),
  ],
  'fountain-two': [
    l('uni', 'Dos gigantes en pie. Queda uno.', 'Dos gegants drets. En queda un.'),
  ],
  'fountain-lit': [
    l('ona', 'Soy Ona. Gracias, agente: ya veo los cántaros.', 'Soc l’Ona. Gràcies, agent: ja veig els càntirs.'),
    l('ona', 'Anoche oí a la Tortuga Báscula en el patio del este: «Que pese solo lo mío. Lo demás, a cero».', 'Ahir a la nit vaig sentir la Tortuga Bàscula al pati de l’est: «Que pesi només el meu. La resta, a zero».'),
  ],
  'tortuga-appears': [
    l('tortuga', '¡Todo lo que pesa, a mi caparazón! ¡Nadie pesa más que yo!', 'Tot el que pesa, a la meva closca! Ningú no pesa més que jo!'),
    l('uni', 'Cada medida justa te quita una pesa. Prepárate.', 'Cada mesura justa et treu una pesa. Prepara’t.'),
  ],
  'tortuga-shield': [
    l('tortuga', 'PESAS. MÁS PESAS. NO ME MUEVO.', 'PESES. MÉS PESES. NO EM MOC.'),
    l('uni', 'Dos torres de pesas. Con la balanza, un equilibrio justo por torre.', 'Dues torres de peses. Amb la balança, un equilibri just per torre.'),
  ],
  'tortuga-shield-crack': [
    l('tortuga', 'Una torre por los suelos… ¿Cómo sabes pesar así?', 'Una torre per terra… Com saps pesar així?'),
    l('uni', 'Una más.', 'Una més.'),
  ],
  'tortuga-shrinks': [
    l('tortuga', 'Cada medida justa… pesa menos mi caparazón. Esto no era el plan.', 'Cada mesura justa… pesa menys la meva closca. Això no era el pla.'),
  ],
  'market-finale': [
    l('platillo', 'Uf… Era una tortuguita. Una voz me dijo: «Quédatelo todo y nadie pesará más que tú». Firmaba con un cero.', 'Uf… Era una tortugueta. Una veu em va dir: «Queda-t’ho tot i ningú no pesarà més que tu». Signava amb un zero.'),
    l('merce', 'En la plaza hay sitio, Platillo. Aquí se pesa justo, no se acapara.', 'A la plaça hi ha lloc, Platet. Aquí es pesa just, no s’acapara.'),
    l('uni', 'Ese cero otra vez, {apodo}.', 'Aquest zero una altra vegada, {apodo}.'),
  ],
  'market-after-ending': [
    l('uni', 'Valle del Mercado, a salvo. Pronto se abrirán más caminos.', 'Vall del Mercat, a resguard. Aviat s’obriran més camins.'),
    l('uni', 'Mientras, Mercè, Teo, Ona y Platillo tienen encargos para ti.', 'Mentrestant, la Mercè, en Teo, l’Ona i en Platet tenen encàrrecs per a tu.'),
  ],
  'idle-merce': [
    l('merce', 'Precio 37 €, pagas 50: trece de cambio. Contar hacia arriba nunca falla.', 'Preu 37 €, pagues 50: tretze de canvi. Comptar endavant no falla mai.'),
  ],
  'idle-teo': [
    l('teo', 'Dos metros y treinta: doscientos treinta centímetros. Fácil si no te comes los ceros.', 'Dos metres i trenta: dos-cents trenta centímetres. Fàcil si no et menges els zeros.'),
  ],
  'idle-ona': [
    l('ona', 'Medio litro y medio litro, un litro. Mil mililitros.', 'Mig litre i mig litre, un litre. Mil mil·lilitres.'),
  ],
  'idle-platillo': [
    l('platillo', 'Ya no acaparo. Peso justo: ni un gramo más.', 'Ja no acaparo. Peso just: ni un gram més.'),
  ],
  // Lago del Reparto.
  'lake-arrive': [
    l('uni', 'El Lago del Reparto. Aquí el agua se reparte igual entre todas las orillas… o se repartía.', "L'Estany del Repartiment. Aquí l'aigua es reparteix igual entre totes les vores… o es repartia."),
    l('uni', 'Ese remolino de ahí en medio no es normal. Primero, el muelle.', 'Aquell remolí del mig no és normal. Primer, el moll.'),
  ],
  'remo-hello': [
    l('remo', 'Agente de la Liga, ¿eh? Soy Remo: reparto peces, a cada orilla lo mismo. Pero el remolino rompió mi cesta.', 'Agent de la Lliga, eh? Soc en Remo: reparteixo peixos, a cada vora igual. Però el remolí m’ha trencat la cistella.'),
    l('remo', 'Las criaturas usan mis mimbres para sus nidos en las islas. Devuélveles la chispa y tráeme tres.', 'Les criatures fan servir els meus vims per als nius a les illes. Torna’ls l’espurna i porta-me’n tres.'),
  ],
  'sluices-open': [
    l('remo', 'Compuertas abiertas, pero la cala está a oscuras y Nácar no sabrá volver. Y los farolillos no los apagó el remolino.', 'Comportes obertes, però la cala és fosca i la Nàcar no sabrà tornar. I els fanalets no els va apagar el remolí.'),
    l('uni', 'Tres combates y que se vea la orilla. Nota: con la cesta habrá compuertas nuevas en el Bosque y los Montes.', 'Tres combats i que es vegi la vora. Nota: amb la cistella hi haurà comportes noves al Bosc i als Monts.'),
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
    l('nacar', 'Soy Nácar. En el agua se oye todo. Anoche una voz redonda decía: «Que nada se reparta. Todo, al cero».', 'Soc la Nàcar. A l’aigua se sent tot. Ahir una veu rodona deia: «Que res no es reparteixi. Tot, al zero».'),
    l('nacar', 'Después, el remolino creció. Mi gruta sale justo a su lado. Ve.', 'Després, el remolí va créixer. La meva gruta surt just al seu costat. Vés-hi.'),
  ],
  'remolino-appears': [
    l('remolino', '¡Girar, girar! ¡Nada se reparte! ¡Nadie para a un remolino!', 'Girar, girar! Res no es reparteix! Ningú no atura un remolí!'),
    l('uni', 'Cada reparto justo te frena. Prepárate.', 'Cada repartiment just et frena. Prepara’t.'),
  ],
  'remolino-shield': [
    l('remolino', 'CERRADO. NADA PASA. NADA SE REPARTE.', 'TANCAT. RES NO PASSA. RES NO ES REPARTEIX.'),
    l('uni', 'Ha cerrado dos compuertas. Con la cesta, un reparto justo por compuerta.', 'Ha tancat dues comportes. Amb la cistella, un repartiment just per comporta.'),
  ],
  'remolino-shield-crack': [
    l('remolino', 'Una compuerta abierta… ¿Cómo sabes repartir así?', 'Una comporta oberta… Com saps repartir així?'),
    l('uni', 'Una más y estamos dentro.', 'Una més i som a dins.'),
  ],
  'remolino-shrinks': [l('remolino', 'Cada reparto justo… me hace más lento. Esto no era el plan.', 'Cada repartiment just… em fa més lent. Això no era el pla.')],
  'lake-finale': [
    l('rizo', 'Uf… Era una onda pequeñita. Una voz me dijo que, si giraba sin parar, me lo quedaría todo. Firmaba con un cero.', 'Uf… Era una oneta petitona. Una veu em va dir que, si girava sense parar, m’ho quedaria tot. Signava amb un zero.'),
    l('remo', 'En el muelle hay sitio, Rizo. Aquí se reparte, no se acapara.', 'Al moll hi ha lloc, Ris. Aquí es reparteix, no s’acapara.'),
    l('uni', 'Otra vez ese cero, {apodo}. Cada vez está más cerca.', 'Una altra vegada aquest zero, {apodo}. Cada cop és més a prop.'),
  ],
  // Costa de los Espejos (15 dic): Albert el farero, Nerea la pescadora, Lía, Prisma y el Cangrejo Ermitaño.
  'coast-arrive': [
    l('uni', 'La Costa de los Espejos. El agua lo refleja todo… menos lo que el Borrón ha partido por la mitad.', 'La Costa dels Miralls. L’aigua ho reflecteix tot… menys el que el Borrón ha partit per la meitat.'),
    l('uni', 'Medias barcas, medias redes. Vamos al puerto.', 'Mitges barques, mitges xarxes. Anem al port.'),
  ],
  'albert-hello': [
    l('albert', 'Agente de la Liga, ¿verdad? Soy Albert, el farero. Alguien rompió mi mapa y firmó con un cero.', 'Agent de la Lliga, oi? Soc l’Albert, el farer. Algú em va trencar el mapa i va signar amb un zero.'),
    l('albert', 'Las criaturas tienen los trozos. Devuélveles la chispa y tráeme tres.', 'Les criatures tenen els trossos. Torna’ls l’espurna i porta-me’n tres.'),
  ],
  'map-one': [
    l('uni', 'Un trozo del mapa: una cuadrícula con el faro en una esquina.', 'Un tros del mapa: una quadrícula amb el far en un racó.'),
  ],
  'map-two': [
    l('uni', 'El faro y el mar ya encajan. Queda uno.', 'El far i el mar ja encaixen. En queda un.'),
  ],
  'albert-castle': [
    l('albert', 'El mapa, entero. Y mira el agua: un castillo reflejado. El de los Espejos.', 'El mapa, sencer. I mira l’aigua: un castell reflectit. El dels Miralls.'),
    l('albert', 'Prisma guarda la octava campana. Cuando cargue su golpe, escudo.', 'En Prisma guarda la vuitena campana. Quan carregui el cop, escut.'),
  ],
  'prisma-throne': [
    l('prisma', 'Prisma, caballero de cristal. Mi salón mide 6: seis baldosas. El borde es lo de menos.', 'Prisma, cavaller de vidre. El meu saló fa 6: sis rajoles. La vora és el de menys.'),
    l('prisma', 'Demuéstrame lo contrario. ¡En guardia!', 'Demostra’m el contrari. En guàrdia!'),
  ],
  'prisma-phase': [
    l('prisma', '¿Que el borde se cuenta por fuera? Sigo.', 'Que la vora es compta per fora? Continuo.'),
  ],
  'prisma-bell': [
    l('prisma', 'El borde, palito a palito. El Sello de las Formas, la octava campana y mi capa de espejos.', 'La vora, bastonet a bastonet. El Segell de les Formes, la vuitena campana i la meva capa de miralls.'),
    l('uni', 'Perímetro por fuera, baldosas por dentro. Nerea está junto al faro.', 'Perímetre per fora, rajoles per dins. La Nerea és vora el far.'),
  ],
  'nerea-nets': [
    l('nerea', 'Soy Nerea, pescadora. Mis redes son cuadrículas y alguien les ha hecho agujeros, con un cero.', 'Soc la Nerea, pescadora. Les meves xarxes són quadrícules i algú els ha fet forats, amb un zero.'),
    l('nerea', 'También rompió las losas del camino a las charcas. Con el Sello, complétalas.', 'També va trencar les lloses del camí a les basses. Amb el Segell, completa-les.'),
  ],
  'tiles-done': [
    l('nerea', 'Paso libre. Lía, mi sobrina, está en las charcas: sin luz no se ve el reflejo.', 'Pas lliure. La Lia, la meva neboda, és a les basses: sense llum no es veu el reflex.'),
    l('uni', 'Tres caracolas. Vamos.', 'Tres cargoles. Som-hi.'),
  ],
  'pools-one': [
    l('uni', 'Una caracola. En el agua, su gemela: misma fila, misma distancia.', 'Una cargola. A l’aigua, la seva bessona: mateixa filera, mateixa distància.'),
  ],
  'pools-two': [
    l('uni', 'Dos charcas vuelven a reflejar. Queda una.', 'Dues basses tornen a reflectir. En queda una.'),
  ],
  'pools-lit': [
    l('lia', 'Ya me veo en el agua. Soy Lía. Gracias, {apodo}.', 'Ja m’hi veig a l’aigua. Soc la Lia. Gràcies, {apodo}.'),
    l('lia', 'El Cangrejo Ermitaño está en la poza del acantilado. Se lleva todo lo que brilla.', 'El Cranc Ermità és a la bassa del penya-segat. S’emporta tot el que brilla.'),
  ],
  'cangrejo-appears': [
    l('cangrejo', 'Lo que brilla es mío. Caracolas, cristales y espejos, a mi concha.', 'El que brilla és meu. Cargoles, vidres i miralls, a la meva closca.'),
    l('uni', 'Le falta media concha. Cada cuenta justa se la completa.', 'Li falta mitja closca. Cada compte just la hi completa.'),
  ],
  'cangrejo-shield': [
    l('cangrejo', 'Mi escudo: medio espejo. No me ganarás.', 'El meu escut: mig mirall. No em guanyaràs.'),
    l('uni', 'Con el Sello de las Formas, sí. Completa la figura y caerá.', 'Amb el Segell de les Formes, sí. Completa la figura i caurà.'),
  ],
  'cangrejo-shield-crack': [
    l('cangrejo', '¿Eh? Se me ha caído un trozo de espejo.', 'Eh? Se m’ha caigut un tros de mirall.'),
    l('uni', 'Una figura más.', 'Una figura més.'),
  ],
  'cangrejo-shrinks': [
    l('cangrejo', 'La concha, entera… Ya no necesito nada más.', 'La closca, sencera… Ja no necessito res més.'),
  ],
  'coast-finale': [
    l('pinza', 'Era un cangrejito sin casa. Una voz me dijo que lo que brilla me haría grande. Firmaba con un cero.', 'Era un cranquet sense casa. Una veu em va dir que el que brilla em faria gran. Signava amb un zero.'),
    l('albert', 'En el puerto hay sitio, Pinza. Tu concha brillará como el faro.', 'Al port hi ha lloc, Pinça. La teva closca brillarà com el far.'),
    l('uni', 'Otra vez ese cero, {apodo}. Cada vez está más cerca.', 'Una altra vegada aquest zero, {apodo}. Cada cop és més a prop.'),
  ],
  'coast-after-ending': [
    l('uni', 'Costa de los Espejos, a salvo. Pronto se abrirán más caminos.', 'Costa dels Miralls, a resguard. Aviat s’obriran més camins.'),
    l('uni', 'Mientras, Albert, Nerea, Lía y Pinza tienen encargos para ti.', 'Mentrestant, l’Albert, la Nerea, la Lia i en Pinça tenen encàrrecs per a tu.'),
  ],
  'idle-albert': [l('albert', 'Del faro a la barca: se cuentan los pasos, no la casilla de salida.', 'Del far a la barca: es compten els passos, no la casella de sortida.')],
  'idle-nerea': [l('nerea', 'Una red de tres por dos: diez palitos de borde. Por fuera, siempre.', 'Una xarxa de tres per dos: deu bastonets de vora. Per fora, sempre.')],
  'idle-lia': [l('lia', 'Doblo el papel por la raya y las mitades coinciden. Eso es la simetría.', 'Doblego el paper per la ratlla i les meitats coincideixen. Això és la simetria.')],
  'idle-pinza': [l('pinza', 'Ya no me llevo lo que brilla. Solo me miro en las charcas.', 'Ja no m’enduc el que brilla. Només em miro a les basses.')],
  // Cumbres del Viento (15 dic): Estela la astrónoma, el pastor Bernat, Bolita, Moda y el Nubarrón.
  'peaks-arrive': [
    l('uni', 'Las Cumbres del Viento. Desde aquí se ve todo el cielo… cuando no hay niebla.', 'Els Cims del Vent. Des d’aquí es veu tot el cel… quan no hi ha boira.'),
    l('uni', 'Y hoy no se ve ni una estrella. Vamos al refugio.', 'I avui no es veu ni una estrella. Anem al refugi.'),
  ],
  'estela-hello': [
    l('estela', 'Agente de la Liga, ¿verdad? Soy Estela, astrónoma. Alguien llenó mi tabla de ceros.', 'Agent de la Lliga, oi? Soc l’Estela, astrònoma. Algú em va omplir la taula de zeros.'),
    l('estela', 'Hay criaturas del cielo posadas en tres nubes. Cuéntalas y la tabla volverá a decir la verdad.', 'Hi ha criatures del cel posades en tres núvols. Compta-les i la taula tornarà a dir la veritat.'),
  ],
  'night-one': [
    l('uni', 'Una nube contada. Palito a palito, y el quinto cruzado.', 'Un núvol comptat. Pal a pal, i el cinquè creuat.'),
  ],
  'night-two': [
    l('uni', 'Dos filas de la tabla ya tienen número. Queda una.', 'Dues files de la taula ja tenen número. En queda una.'),
  ],
  'estela-castle': [
    l('estela', 'Tabla completa. Y la niebla se abre: ahí está el Observatorio de las Nubes.', 'Taula completa. I la boira s’obre: aquí hi ha l’Observatori dels Núvols.'),
    l('estela', 'Moda guarda la novena campana. Cuando cargue su golpe, escudo.', 'La Moda guarda la novena campana. Quan carregui el cop, escut.'),
  ],
  'moda-throne': [
    l('moda', 'Moda, la de los banderines. El 3 ha salido 5 veces: la moda es 5. Fácil.', 'Moda, la dels banderins. El 3 ha sortit 5 vegades: la moda és 5. Fàcil.'),
    l('moda', 'Demuéstrame lo contrario. ¡En guardia!', 'Demostra’m el contrari. En guàrdia!'),
  ],
  'moda-phase': [
    l('moda', '¿Que la moda es el 3, no el 5? Sigo.', 'Que la moda és el 3, no el 5? Continuo.'),
  ],
  'moda-bell': [
    l('moda', 'La moda es el dato que más se repite. El Sello de los Datos, la novena campana y mi banderín.', 'La moda és la dada que més es repeteix. El Segell de les Dades, la novena campana i el meu banderí.'),
    l('uni', 'El Sello levanta viento. Bernat, el pastor, está junto al observatorio.', 'El Segell aixeca vent. En Bernat, el pastor, és vora l’observatori.'),
  ],
  'bernat-fog': [
    l('bernat', 'Soy Bernat, pastor. Cuento mis ovejas con palitos, pero alguien trajo esta niebla. Con un cero.', 'Soc en Bernat, pastor. Compto les ovelles amb pals, però algú va portar aquesta boira. Amb un zero.'),
    l('bernat', 'Dos bancos de niebla cierran el collado. Con tu viento, sóplalos.', 'Dos bancs de boira tanquen el coll. Amb el teu vent, bufa’ls.'),
  ],
  'fog-done': [
    l('bernat', 'Paso libre. Bolita está en el collado, sin sus cometas.', 'Pas lliure. La Boleta és al coll, sense els seus estels.'),
    l('uni', 'Se las llevaron las criaturas del collado. Vamos.', 'Se’ls van endur les criatures del coll. Som-hi.'),
  ],
  'kites-one': [
    l('uni', 'Una cometa. Sube con el viento.', 'Un estel. Puja amb el vent.'),
  ],
  'kites-two': [
    l('uni', 'Dos cometas en el cielo. Queda una.', 'Dos estels al cel. En queda un.'),
  ],
  'kites-up': [
    l('bolita', 'Mis tres cometas. Gracias, {apodo}.', 'Els meus tres estels. Gràcies, {apodo}.'),
    l('bolita', 'El Nubarrón está en la cima. Mientras esté ahí, nadie verá el cielo.', 'El Nuvolot és al cim. Mentre hi sigui, ningú no veurà el cel.'),
  ],
  'nubarron-appears': [
    l('nubarron', 'Nada de números. Si nadie cuenta, el cielo es mío.', 'Res de números. Si ningú no compta, el cel és meu.'),
    l('uni', 'Cada cuenta justa le quita niebla.', 'Cada compte just li treu boira.'),
  ],
  'nubarron-shield': [
    l('nubarron', 'Mi escudo de niebla. No me ganarás.', 'El meu escut de boira. No em guanyaràs.'),
    l('uni', 'Con el Sello de los Datos, sí. Cuenta bien y el viento lo apartará.', 'Amb el Segell de les Dades, sí. Compta bé i el vent l’apartarà.'),
  ],
  'nubarron-shield-crack': [
    l('nubarron', '¿Eh? Se me escapa la niebla.', 'Eh? Se m’escapa la boira.'),
    l('uni', 'Una cuenta más.', 'Un compte més.'),
  ],
  'nubarron-shrinks': [
    l('nubarron', 'Ya no tapo nada… y se ven las estrellas.', 'Ja no tapo res… i es veuen les estrelles.'),
  ],
  'peaks-finale': [
    l('nubecilla', 'Era una nubecilla. Una voz me dijo que, si tapaba el cielo, nadie me contaría nunca. Firmaba con un cero.', 'Era un nuvolet. Una veu em va dir que, si tapava el cel, ningú no em comptaria mai. Signava amb un zero.'),
    l('estela', 'En el refugio hay sitio, Nubecilla. Serás la primera fila de mi tabla.', 'Al refugi hi ha lloc, Nuvolet. Seràs la primera fila de la meva taula.'),
    l('uni', 'Otra vez ese cero, {apodo}. Cada vez está más cerca.', 'Una altra vegada aquest zero, {apodo}. Cada cop és més a prop.'),
  ],
  'clock-call': [
    l('tecla', 'Agente {apodo}: nueve campanas y el reloj anda… pero va mal. La escuela abre antes de hora.', 'Agent {apodo}: nou campanes i el rellotge camina… però va malament. L’escola obre abans d’hora.'),
    l('bruno', 'El Borroncito ha desaparecido. Solo quedan huellas redondas, y van hacia la torre.', 'El Borronet ha desaparegut. Només queden petjades rodones, i van cap a la torre.'),
    l('uni', 'Huellas redondas… como un cero. Vamos, {apodo}.', 'Petjades rodones… com un zero. Som-hi, {apodo}.'),
  ],
  'borron-revenge': [
    l('borron', '¿Te acuerdas de mí, agente? Ahora tengo los doce números del reloj.', 'Te’n recordes de mi, agent? Ara tinc els dotze números del rellotge.'),
    l('borron', 'Revancha. Esta vez, contra todo lo que has aprendido.', 'Revenja. Aquesta vegada, contra tot el que has après.'),
  ],
  'borron-revenge-phase': [
    l('borron', '¡Eh! ¡Esos números eran para mí!', 'Eh! Aquests números eren per a mi!'),
  ],
  'tower-shrinks': [
    l('borroncito', 'Lo siento, agente. Me prometió que nunca más tendría hambre.', 'Ho sento, agent. Em va prometre que mai més no tindria gana.'),
    l('borroncito', 'El que firma con un cero. Está arriba. Con la décima campana.', 'El que signa amb un zero. És a dalt. Amb la desena campana.'),
  ],
  'zero-meets': [
    l('cero', 'Agente {apodo}. Por fin. Llevo todo el curso dejándote pistas.', 'Agent {apodo}. Per fi. Porto tot el curs deixant-te pistes.'),
    l('cero', 'Del 1 al 12. Diez campanas. Y ni un sitio para el cero. ¿Sabes lo que es eso?', 'De l’1 al 12. Deu campanes. I ni un lloc per al zero. Saps què és això?'),
    l('uni', 'Mira la aguja larga, {apodo}. Vamos a enseñarle dónde está su sitio.', 'Mira l’agulla llarga, {apodo}. Anem a ensenyar-li on és el seu lloc.'),
  ],
  'zero-place': [
    l('tecla', 'Sin ti, el 10 sería un 1 y el 1.025 se vendría abajo. Tú guardas el sitio.', 'Sense tu, el 10 seria un 1 i l’1.025 s’ensorraria. Tu guardes el lloc.'),
    l('cero', 'Lo siento. Paré el reloj y engañé al Borroncito. No estuvo bien.', 'Ho sento. Vaig aturar el rellotge i vaig enganyar el Borronet. No va estar bé.'),
    l('uni', 'Pues arréglalo, Cero: toca tú la décima campana.', 'Doncs arregla-ho, Zero: toca tu la desena campana.'),
  ],
  'trotamundos': [
    l('tecla', 'Diez campanadas, {apodo}. El reloj anda y Kalku vuelve a tener tiempo.', 'Deu campanades, {apodo}. El rellotge camina i Kalku torna a tenir temps.'),
    l('tecla', 'Por todo lo que has aprendido, te nombro Trotamundos de Kalku. Toma tu mochila y el mapa.', 'Per tot el que has après, et nomeno Rodamón de Kalku. Pren la motxilla i el mapa.'),
    l('uni', 'Desde aquí arriba se ve algo nuevo: una tierra en blanco más allá de las Cumbres.', 'Des d’aquí dalt es veu una cosa nova: una terra en blanc més enllà dels Cims.'),
    l('uni', 'Ahí no ha llegado nadie todavía. Y suena una campana… que no es de este reloj.', 'Allà no hi ha arribat ningú encara. I sona una campana… que no és d’aquest rellotge.'),
  ],
  'peaks-after-ending': [
    l('uni', 'Cumbres del Viento, a salvo. Pronto se abrirán más caminos.', 'Cims del Vent, a resguard. Aviat s’obriran més camins.'),
    l('uni', 'Mientras, Estela, Bernat, Bolita y Nubecilla tienen encargos para ti.', 'Mentrestant, l’Estela, en Bernat, la Boleta i en Nuvolet tenen encàrrecs per a tu.'),
  ],
  'idle-estela': [l('estela', 'En una tabla, a un lado lo que cuento y al otro cuántas veces sale. Así no se pierde nada.', 'En una taula, a un costat el que compto i a l’altre quantes vegades surt. Així no es perd res.')],
  'idle-bernat': [l('bernat', 'Cuatro palitos y el quinto cruzado: un grupo de cinco. Luego se cuentan de cinco en cinco.', 'Quatre pals i el cinquè creuat: un grup de cinc. Després es compten de cinc en cinc.')],
  'idle-nubecilla': [l('nubecilla', 'Ya no tapo el cielo. Solo hago sombra a quien la pide.', 'Ja no tapo el cel. Només faig ombra a qui la demana.')],
  'season-close': [
    l('tecla', 'Escucha. La Torre del Reloj suena con las campanas que has ganado: las siete tierras tienen otra vez su color.', 'Escolta. La Torre del Rellotge sona amb les campanes que has guanyat: les set terres tornen a tenir el seu color.'),
    l('bruno', 'Sumar, restar, multiplicar, repartir, medir, dibujar formas, contar datos… Lo has hecho todo, y sin rendirte.', 'Sumar, restar, multiplicar, repartir, mesurar, dibuixar formes, comptar dades… Ho has fet tot, i sense rendir-te.'),
    l('tecla', 'Toma: el Sello de las siete tierras, {apodo}. Lo llevan los que no se rinden.', 'Té: el Segell de les set terres, {apodo}. El porten els que no es rendeixen.'),
    l('uni', 'En la torre hay una nota firmada con un cero: «La Torre aún no da la hora. ¿Quién la ayudará?»', 'A la torre hi ha una nota signada amb un zero: «La Torre encara no dona l’hora. Qui l’ajudarà?»'),
    l('uni', 'Lo has conseguido, {apodo}. Esta parte de la aventura termina aquí. Continuará…', 'Ho has aconseguit, {apodo}. Aquesta part de l’aventura s’acaba aquí. Continuarà…'),
  ],
  'lake-after-ending': [
    l('uni', 'Lago del Reparto, a salvo. Pronto se abrirán más caminos.', "Estany del Repartiment, a resguard. Aviat s'obriran més camins."),
    l('uni', 'Mientras, Remo, Nácar y Rizo tienen encargos para ti.', 'Mentrestant, en Remo, la Nàcar i en Ris tenen encàrrecs per a tu.'),
  ],
  'idle-remo': [l('remo', 'Veinticuatro peces, seis orillas: cuatro por orilla. Ni uno más, ni uno menos.', 'Vint-i-quatre peixos, sis vores: quatre per vora. Ni un més, ni un menys.')],
  'idle-nacar': [l('nacar', 'Veintitrés entre cinco: cuatro, y sobran tres. Lo que sobra también cuenta.', 'Vint-i-tres entre cinc: quatre, i en sobren tres. El que sobra també compta.')],
  'idle-rizo': [l('rizo', 'Ya no giro. Ahora reparto ondas: a cada orilla, la misma.', 'Ja no giro. Ara reparteixo ones: a cada vora, la mateixa.')],
  'bruno-bridge': [
    l('bruno', '¡Yo no he sido! Los Tachones, una banda de gomitas, se comieron la madera. Detrás está el Castillo de las Sumas.', 'Jo no he estat! Els Ratllots, una colla de gometes, s’han menjat la fusta. Darrere hi ha el Castell de les Sumes.'),
    l('uni', 'Cada hueco pide un número exacto. Elige tablones como quieras: si suma justo, vale.', 'Cada forat demana un número exacte. Tria taulons com vulguis: si suma just, val.'),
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
    l('pedrolo', 'Alto. Pedrolo, portero. Aina, la Guardiana, solo devuelve la campana a quien sabe sumar. Cuatro salas, cuatro llaves, y luego el trono.', 'Alto. Pedrolo, porter. L’Aina, la Guardiana, només torna la campana a qui sap sumar. Quatre sales, quatre claus, i després el tron.'),
    l('pedrolo', 'Consejo gratis: cuando Aina carga, escudo. Ah, y otra aprendiz, Nora, pasó esta mañana con prisa.', 'Consell gratis: quan l’Aina carrega, escut. Ah, i una altra aprenent, la Nora, ha passat aquest matí amb pressa.'),
  ],
  'aina-throne': [
    l('aina', 'Cuatro llaves. No está mal. Pero las llaves se ganan; la campana se merece.', 'Quatre claus. No està malament. Però les claus es guanyen; la campana es mereix.'),
    l('aina', 'Duelo y prueba: doce cuentas, sin prisa y sin trampas. En guardia, Calculista.', 'Duel i prova: dotze comptes, sense pressa i sense trampes. En guàrdia, Calculista.'),
  ],
  'aina-phase': [
    l('aina', 'Interesante. Segunda ronda: vamos a ver lo que sabes.', 'Interessant. Segona ronda: a veure què saps.'),
  ],
  'aina-bell': [
    l('aina', 'Lo has merecido. El Sello de la Suma, la campana y la Varita de Tiza. Con el tablón cruzarás huecos del río.', 'T’ho has merescut. El Segell de la Suma, la campana i la Vareta de Guix. Amb el tauló creuaràs forats del riu.'),
    l('uni', 'La campana vuelve al reloj. Vamos al pueblo: Tecla querrá oírla.', 'La campana torna al rellotge. Anem al poble: la Tecla la voldrà sentir.'),
  ],
  'tecla-trufa': [
    l('tecla', 'Cuarenta años sin oír esa campana. Pero los Tachones se llevaron a Trufa, y sin ella las zarzas tapan la Torre.', 'Quaranta anys sense sentir aquesta campana. Però els Ratllots s’han endut la Trufa, i sense ella els esbarzers tapen la Torre.'),
    l('uni', 'Lina sabe dónde se esconden: en su cueva. Vamos.', 'La Lina sap on s’amaguen: a la seva cova. Som-hi.'),
  ],
  'trufa-freed': [
    l('capitan-tachon', '¡Esto no queda así! ¡El jefe se va a enterar! ¡Tachones, en retirada!', 'Això no quedarà així! El cap se n’assabentarà! Ratllots, en retirada!'),
    l('uni', 'Trufa estaba atada con una goma de borrar. Y el Capitán dejó un papel: una cuenta tachada y un cero gordo.', 'La Trufa estava lligada amb una goma d’esborrar. I el Capità va deixar un paper: un compte ratllat i un zero gros.'),
    l('trufa', '¡Ñam! Tengo un hambre de zarzas…', 'Nyam! Tinc una gana d’esbarzers…'),
  ],
  'brambles-twist': [
    l('trufa', 'Última capa. Quedan las zarzas justas: si me das de más, me empacho; si me das de menos, me quedo con hambre.', 'Última capa. Queden els esbarzers justos: si me’n dones de més, m’empatxo; si me’n dones de menys, em quedo amb gana.'),
  ],
  'brambles-gone': [
    l('trufa', '¡Ñam! Muralla despejada. Y yo, llenita.', 'Nyam! Muralla neta. I jo, ben tipa.'),
    l('lina', 'La Torre de las Restas. Te espero en la puerta: tengo algo que contarte. Y Trufa se apunta al equipo.', 'La Torre de les Restes. T’espero a la porta: t’he d’explicar una cosa. I la Trufa s’apunta a l’equip.'),
  ],
  'lina-tower': [
    l('nora', 'Tú debes de ser {apodo}. Soy Nora. Quito no me dio la campana: dice que me falta paciencia. Te dejo la revancha.', 'Tu deus ser {apodo}. Soc la Nora. En Quito no m’ha donat la campana: diu que no tinc paciència. Tota teva.'),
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
    l('quito', 'Paciencia y cabeza. El Sello de la Resta, la campana y te quito… digo, te doy, mi Goma: quita bloques del camino.', 'Paciència i cap. El Segell de la Resta, la campana i et trec… vull dir, et dono, la Goma: treu blocs.'),
    l('uni', 'Dos sellos, dos campanas. Hora de la revancha: el Borrón está en el claro del este.', 'Dos segells, dues campanes. Hora de la revenja: el Borrón és a la clariana de l’est.'),
  ],
  'idle-trufa': [
    l('trufa', 'Zarzas del bosque, zarzas del río… Las pruebo todas. Por la ciencia.', 'Esbarzers del bosc, esbarzers del riu… Els tasto tots. Per la ciència.'),
  ],
  'cuco-castle': [
    l('cuco', '¡Uh-uh! Soy Cuco. Te abro mi árbol: hay un cofre. Decimón guarda la tercera campana y no perdona despistes.', 'Uh-uh! Soc en Cuco. T’obro el meu arbre: hi ha un cofre. En Decimó guarda la tercera campana i no perdona despistats.'),
    l('cuco', 'Cuando cargue, escudo: los búhos lo vemos venir. Y Nora entró ayer. Todavía no ha salido.', 'Quan carregui, escut: els mussols ho veiem venir. I la Nora hi va entrar ahir. Encara no n’ha sortit.'),
  ],
  'decimon-throne': [
    l('decimon', 'Decimón. Todo lo cuento de diez en diez, hasta mis rivales.', 'En Decimó. Tot ho compto de deu en deu, fins i tot els meus rivals.'),
    l('decimon', 'Duelo y prueba: decenas, unidades y cuentas de cien. En guardia.', 'Duel i prova: desenes, unitats i comptes de cent. En guàrdia.'),
  ],
  'decimon-phase': [
    l('decimon', 'Has pasado de la primera decena. Pocos lo hacen.', 'Has passat de la primera desena. Pocs ho fan.'),
  ],
  'decimon-bell': [
    l('decimon', 'Cada cifra en su sitio. El Sello de las Decenas, la campana y la Lupa. Con la cuerda cruzarás las ramas.', 'Cada xifra al seu lloc. El Segell de les Desenes, la campana i la Lupa. Amb la corda creuaràs les branques.'),
    l('uni', 'Tercera campana camino del pueblo. Y el Gran Enredo, en el corazón del bosque.', 'Tercera campana camí del poble. I el Gran Embolic, al cor del bosc.'),
  ],
  'cima-fortress': [
    l('cima', 'Boing. La Fortaleza de las Tablas está abierta. Multina guarda la cuarta campana y las botas. Cuando cargue, escudo.', 'Boing. La Fortalesa de les Taules és oberta. La Multina guarda la quarta campana i les botes. Quan carregui, escut.'),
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
    l('multina', 'Tablas dominadas. El Sello de las Tablas, la campana y las botas: subes de tantos en tantos, sin fallar un número.', 'Taules dominades. El Segell de les Taules, la campana i les botes: puges de tants en tants, sense fallar cap número.'),
    l('multina', 'Y para la mano, el Tambor de las Tablas. Que suene a compás.', 'I per a la mà, el Tambor de les Taules. Que soni a compàs.'),
  ],
  'remo-palace': [
    l('remo', 'Tres mimbres: la puerta del Palacio del Reparto, arreglada. Mitad, su Guardiana, tiene la campana y la cesta.', 'Tres vims: la porta del Palau del Repartiment, arreglada. La Meitat, la seva Guardiana, té la campana i la cistella.'),
    l('remo', 'Cuando cargue, escudo, como ante una ola. Y Nora salió de ahí empapada. No preguntes.', 'Quan carregui, escut, com davant d’una onada. I la Nora en va sortir xopa. No preguntis.'),
  ],
  'mitad-throne': [
    l('mitad', 'Mitad. Reparto el agua, los peces y las derrotas: a partes iguales.', 'La Meitat. Reparteixo l’aigua, els peixos i les derrotes: a parts iguals.'),
    l('mitad', 'Duelo y prueba: repartir sin que nadie salga perdiendo. En guardia.', 'Duel i prova: repartir sense que ningú no hi surti perdent. En guàrdia.'),
  ],
  'mitad-phase': [
    l('mitad', 'Media fuerza, el doble de ganas.', 'Mitja força, el doble de ganes.'),
  ],
  'mitad-bell': [
    l('mitad', 'Repartos justos. El Sello del Reparto, la campana, la cesta y la mitad de mi equipaje: el Paraguas de Gotas.', 'Repartiments justos. El Segell del Repartiment, la campana, la cistella i la meitat del meu equipatge: el Paraigua de Gotes.'),
    l('uni', 'Las compuertas se abren con un reparto justo; lo que sobra también cuenta. Remo nos espera en el muelle.', 'Les comportes s’obren amb un repartiment just; el que sobra també compta. En Remo ens espera al moll.'),
  ],
  'nacar-mill': [
    l('nacar', 'El Borrón ha esparcido el trigo del molino de la orilla. Las criaturas de la hierba se han llevado los sacos.', 'El Borrón ha escampat el blat del molí de la riba. Les criatures de l’herba s’han endut els sacs.'),
    l('nacar', 'Tres sacos. Sin trigo no hay pan que partir.', 'Tres sacs. Sense blat no hi ha pa per partir.'),
  ],
  'grain-back': [
    l('nacar', 'Trigo de vuelta. Pero el molino corta el pan torcido: trozos desiguales, nadie sabe qué le toca.', 'Blat de tornada. Però el molí talla el pa tort: trossos desiguals, ningú no sap què li toca.'),
    l('nacar', 'Molán, el panadero, guarda la campana. Cuando cargue, escudo.', 'En Molan, el forner, guarda la campana. Quan carregui, escut.'),
  ],
  'molan-throne': [
    l('molan', 'Molán. Siempre me quedo el trozo grande: un octavo, que 8 es más que 4.', 'Molan. Sempre em quedo el tros gran: un vuitè, que 8 és més que 4.'),
    l('molan', 'Duelo y prueba. Si sabes partir mejor que yo, la campana es tuya.', 'Duel i prova. Si saps partir millor que jo, la campana és teva.'),
  ],
  'molan-phase': [
    l('molan', 'Me queda un cuarto de fuerza. Que no es poco.', 'Em queda un quart de força. Que no és poc.'),
  ],
  'molan-bell': [
    l('molan', 'Vale: entre más gente, trozo más pequeño. El Sello de los Trozos, la campana y la muela partidora.', 'D’acord: entre més gent, tros més petit. El Segell dels Trossos, la campana i la mola partidora.'),
    l('uni', 'El molino ya corta trozos iguales. Al Remolino le queda poco.', 'El molí ja talla trossos iguals. Al Remolí li queda poc.'),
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
    l('cima', 'Buenas botas: suben los saltos de piedra de tanto en tanto. Arriba viven Eco y su familia. Ni una noticia.', 'Bones botes: pugen els salts de pedra de tant en tant. A dalt viuen l’Eco i la família. Cap notícia.'),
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
    l('remo', 'Cesta nueva. Las compuertas del muelle se abren con un reparto justo: ni un pez de más en ninguna cesta.', 'Cistella nova. Les comportes del moll s’obren amb un repartiment just: ni un peix de més a cap cistella.'),
    l('uni', 'Repartir con precisión. Especialidad de la casa.', 'Repartir amb precisió. Especialitat de la casa.'),
  ],
  'lake-one': [
    l('uni', 'Movimiento en el agua. Una nutria. Ha visto la luz y nada hacia aquí.', 'Moviment a l’aigua. Una llúdria. Ha vist la llum i neda cap aquí.'),
  ],
  'lake-two': [
    l('nacar', '¡Os veo! Una luz más y llego a la orilla.', 'Us veig! Una llum més i arribo a la vora.'),
  ],
  'bruno-bike': [
    l('bruno', 'Agente, con los tablones que sobraron te he hecho una bici. Tira un poco a la izquierda, pero corre que vuela.', 'Agent, amb els taulons que van sobrar t’he fet una bici. Tira una mica a l’esquerra, però corre que vola.'),
    l('uni', 'Vehículo oficial de la Liga. Bueno… casi.', 'Vehicle oficial de la Lliga. Bé… gairebé.'),
  ],
};

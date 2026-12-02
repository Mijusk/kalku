import type { DialogLine, SceneId } from './scenes.js';

/**
 * «Aventura»: los diálogos de Pradera Uno para 8–12 años (docs/JUEGO-SIN-FIN.md §1).
 * Mismos pasos y mismas mates que la versión de 5–8; cambia el tono: humor,
 * misterio y la Liga de Calculistas. Mismo número de líneas en el prólogo
 * (cada línea es una viñeta).
 */
const l = (who: DialogLine['who'], es: string, ca: string): DialogLine => ({ who, text: { es, ca } });

export const SCENES_OLDER: Readonly<Record<SceneId, readonly DialogLine[]>> = {
  // El primer minuto: dos viñetas y, enseguida, el duelo contra el Borrón (PrologueScene).
  prologue: [
    l(
      'narrator',
      'Kalku funciona con números: los puentes se sostienen con sumas y las puertas se abren con acertijos.',
      'Kalku funciona amb números: els ponts s’aguanten amb sumes i les portes s’obren amb endevinalles.',
    ),
    l(
      'narrator',
      'Esta noche, algo está borrando los números de Pradera Uno. Y está justo delante de tu casa.',
      'Aquesta nit, alguna cosa està esborrant els números de Pradera Un. I és just davant de casa teva.',
    ),
  ],
  'cold-open-wake': [
    l('uni', '¡Despierta! Soy Uni, de la Liga de Calculistas. Y eso de ahí es el Gran Borrón.', 'Desperta! Soc la Uni, de la Lliga de Calculistes. I això d’allà és el Gran Borrón.'),
    l('borron', 'Mmm… Números frescos. ¿Vienes a traerme más?', 'Mmm… Números frescos. Vens a portar-me’n més?'),
    l('uni', 'No hay tiempo para presentaciones: resuelve la cuenta y le lanzamos una chispa.', 'No hi ha temps per a presentacions: resol el compte i li llancem una espurna.'),
  ],
  'cold-open-hit': [
    l('borron', '¡ÑAM! Crujiente. ¿Tienes más?', 'NYAM! Cruixent. En tens més?'),
    l('uni', 'Cuenta perfecta… y se la ha comido. Vale. Plan B: un Rayo.', 'Compte perfecte… i se l’ha menjat. D’acord. Pla B: un Llamp.'),
  ],
  'cold-open-eaten': [
    l('borron', 'Cada chispa que me lanzas me hace más grande. ¿Eso no os lo enseñan en la Liga?', 'Cada espurna que em llances em fa més gran. Això no us ho ensenyen a la Lliga?'),
    l('borron', 'Mi turno. Que se borre TODO.', 'El meu torn. Que s’esborri TOT.'),
    l('uni', '¡Al suelo!', 'A terra!'),
  ],
  'cold-open-rescue': [
    l('tecla', '¡Atrás, Borrón! Este pueblo todavía tiene Calculista.', 'Enrere, Borrón! Aquest poble encara té Calculista.'),
    l('borron', 'Una abuela con ábaco… Por hoy ya he cenado. Volveré.', 'Una àvia amb àbac… Per avui ja he sopat. Tornaré.'),
    l('tecla', 'Dos cuentas sin un fallo, y contra eso. Tienes buena cabeza.', 'Dos comptes sense cap error, i contra això. Tens bon cap.'),
    l(
      'tecla',
      'Pero el Borrón se come las chispas sueltas. Para pararlo hace falta método: el de la Liga. Te lo enseñaré.',
      'Però el Borrón es menja les espurnes soltes. Per aturar-lo cal mètode: el de la Lliga. Te l’ensenyaré.',
    ),
    l(
      'narrator',
      'Al amanecer, Pradera Uno está gris. El puente, caído. La cueva, a oscuras. Y las criaturas ya no se fían de nadie.',
      'A trenc d’alba, Pradera Un és grisa. El pont, caigut. La cova, a les fosques. I les criatures ja no es refien de ningú.',
    ),
  ],
  'uni-hello': [
    l('uni', 'Por fin despiertas. Te lo recuerdo: Uni, chispa oficial de la Liga. Y no, no soy una luciérnaga.', 'Per fi et despertes. T’ho recordo: la Uni, espurna oficial de la Lliga. I no, no soc una cuca de llum.'),
    l('uni', 'Anoche estaba muy oscuro. Déjame verte bien. ¿Qué pinta tienes?', 'Ahir a la nit era molt fosc. Deixa’m veure’t bé. Quina pinta fas?'),
  ],
  'tecla-training': [
    l('tecla', '{apodo}. Soy Tecla, antigua agente de la Liga de Calculistas. Retirada… hasta anoche.', '{apodo}. Soc la Tecla, antiga agent de la Lliga de Calculistes. Retirada… fins ahir a la nit.'),
    l('tecla', 'Tus chispas funcionan, pero el Borrón se las come. Para pararlo necesitamos chispas de Calculista.', 'Les teves espurnes funcionen, però el Borrón se les menja. Per aturar-lo necessitem espurnes de Calculista.'),
    l('tecla', 'Primero, una prueba de acceso. Sin cronómetro y sin trampas: quiero ver cómo piensas.', 'Primer, una prova d’accés. Sense cronòmetre i sense trampes: vull veure com penses.'),
  ],
  'tecla-training-done': [
    l('tecla', 'Prueba superada. Te damos la bienvenida a la Liga, agente {apodo}.', 'Prova superada. Et donem la benvinguda a la Lliga, agent {apodo}.'),
    l('tecla', 'Primera pista: un Sumus Brote ha visto algo esta noche. Está gris y muerto de miedo en la hierba alta.', 'Primera pista: un Sumus Brot ha vist alguna cosa aquesta nit. És gris i mort de por a l’herba alta.'),
    l('uni', 'Devuélvele la chispa y quizá hable. Yo te cubro.', 'Torna-li l’espurna i potser parlarà. Jo et cobreixo.'),
  ],
  'first-battle-tip': [
    l('uni', 'Sin chispa ni te reconoce. Tus hechizos son las operaciones que sabes: lanza una «Suma» y resuelve la cuenta.', 'Sense espurna ni et reconeix. Els teus encanteris són les operacions que saps: llança una «Suma» i resol el compte.'),
    l('uni', 'El bocadillo dice lo que hará en su turno. Si ataca, pierdes un corazón; el Escudo lo para. Sin corazones, se escapa.', 'La bafarada diu què farà al seu torn. Si ataca, perds un cor; l’Escut l’atura. Sense cors, s’escapa.'),
    l('uni', 'Cada bicho es débil a la operación contraria a la suya: un Sumus odia las restas. Úsalo.', 'Cada bestiola és feble a l’operació contrària a la seva: un Sumus odia les restes. Fes-ho servir.'),
  ],
  'first-battle-hit': [l('uni', 'Recupera color. Buena señal: los testigos con color hablan más.', 'Recupera color. Bon senyal: els testimonis amb color parlen més.')],
  'first-battle-rescue': [
    l('uni', 'Ya casi brilla. «Rescatar», una cuenta más, y tenemos testigo.', 'Ja gairebé brilla. «Rescatar», un compte més, i tenim testimoni.'),
  ],
  'first-rescue-done': [
    l('uni', 'Testigo a salvo. Dice que vio una nube gris enorme… que hacía «ñam».', 'Testimoni a salvo. Diu que va veure un núvol gris enorme… que feia «nyam».'),
    l('tecla', 'Una nube que come números. No había oído nada parecido en cuarenta años de servicio.', 'Un núvol que menja números. No havia sentit res de semblant en quaranta anys de servei.'),
    l('tecla', 'Bruno, el carpintero, estaba junto al puente cuando se cayó. Interrógale… con amabilidad.', 'En Bruno, el fuster, era vora el pont quan va caure. Interroga’l… amb amabilitat.'),
  ],
  'bruno-planks': [
    l('bruno', '¡Yo no he sido! Estaba durmiendo y, ¡cataplum!, el puente sin números y al agua.', 'Jo no he estat! Dormia i, patapam!, el pont sense números i a l’aigua.'),
    l('bruno', 'Encima, unas criaturas se llevaron mis tres tablones. Van grises, así que no lo hacen por maldad.', 'A sobre, unes criatures es van endur els meus tres taulons. Van grises, així que no ho fan per maldat.'),
    l('bruno', 'Devuélveles la chispa en la hierba alta y recupera los tablones. Yo pongo el martillo.', 'Torna’ls l’espurna a l’herba alta i recupera els taulons. Jo hi poso el martell.'),
  ],
  'bruno-fixes': [
    l('bruno', 'Tres tablones. Ni uno más, ni uno menos. Eres de fiar, {apodo}.', 'Tres taulons. Ni un més, ni un menys. Ets de fiar, {apodo}.'),
    l('bruno', 'Por cierto: entre las tablas encontré esto. Virutas grises. Y huelen a… cuaderno viejo.', 'Per cert: entre les taules he trobat això. Encenalls grisos. I fan olor de… quadern vell.'),
    l('uni', 'Pista anotada. Y al otro lado del puente hay un cofre. No digo nada, solo lo digo.', 'Pista anotada. I a l’altra banda del pont hi ha un cofre. No dic res, només ho dic.'),
    l('uni', 'Siguiente parada: la cueva. Lina, la exploradora, dice que ha visto algo raro.', 'Pròxima parada: la cova. La Lina, l’exploradora, diu que ha vist una cosa estranya.'),
  ],
  'lina-cave': [
    l('lina', '¡Agente! Soy Lina. Te lo juro: anoche algo enorme salió de esta cueva flotando.', 'Agent! Soc la Lina. T’ho juro: ahir a la nit una cosa enorme va sortir flotant d’aquesta cova.'),
    l('lina', 'Se llevó la luz de los tres cristales. Unas criaturas grises los vigilan, como si les hubieran dado órdenes.', 'Es va endur la llum dels tres cristalls. Unes criatures grises els vigilen, com si els haguessin donat ordres.'),
    l('lina', 'Enciende los cristales y veremos qué escondía ahí dentro.', 'Encén els cristalls i veurem què hi amagava a dins.'),
  ],
  'lina-light': [
    l('lina', 'Mira las paredes: alguien ha escrito números… y los ha tachado uno a uno.', 'Mira les parets: algú hi ha escrit números… i els ha ratllat un per un.'),
    l('lina', 'Las huellas grises van hacia la Puerta de Piedra. Quien sea, se esconde detrás.', 'Les petjades grises van cap a la Porta de Pedra. Sigui qui sigui, s’amaga al darrere.'),
  ],
  'pedrolo-riddles': [
    l('pedrolo', 'Alto. Pedrolo, guardián de la Puerta. Llevo trescientos años sin dejar pasar a nadie y no pienso estropear la racha.', 'Alto. En Pedrolo, guardià de la Porta. Fa tres-cents anys que no deixo passar ningú i no penso espatllar la ratxa.'),
    l('pedrolo', 'Bueno, salvo a quien resuelva mis tres acertijos. Piensa con calma: las piedras no tenemos prisa.', 'Bé, llevat de qui resolgui les meves tres endevinalles. Pensa amb calma: les pedres no tenim pressa.'),
  ],
  'pedrolo-opens': [
    l('pedrolo', 'Tres de tres. Vaya. Se acabó la racha.', 'Tres de tres. Vaja. S’ha acabat la ratxa.'),
    l('pedrolo', 'Lo que buscas está en el claro del este. Anoche le oí llorar. No suena a villano.', 'El que busques és a la clariana de l’est. Ahir a la nit el vaig sentir plorar. No sona a dolent.'),
    l('uni', 'Las criaturas que has rescatado vienen con nosotros, {apodo}. Hora de resolver el caso.', 'Les criatures que has rescatat vénen amb nosaltres, {apodo}. Hora de resoldre el cas.'),
  ],
  'borron-appears': [
    l('borron', '¡ÑAM! ¿Una agente de la Liga? ¡Llegas tarde! ¡Ya casi no quedan números!', 'NYAM! Una agent de la Lliga? Arribes tard! Ja gairebé no queden números!'),
    l('uni', 'Caso cerrado, Gran Borrón. Devuelve lo que te has comido.', 'Cas tancat, Gran Borrón. Torna el que t’has menjat.'),
    l('borron', 'Si me los quitas, desapareceré… ¡como desaparecí del cuaderno donde nací!', 'Si me’ls treus, desapareixeré… com vaig desaparèixer del quadern on vaig néixer!'),
  ],
  'borron-shrinks': [l('borron', '¡Eh! ¡Sin números me encojo! Esto no estaba en el plan…', 'Eh! Sense números m’encongeixo! Això no era al pla…')],
  finale: [
    l('borroncito', 'Snif… Era un tachón de un cuaderno viejo. Alguien arrancó la hoja y me quedé sin casa.', 'Snif… Era una ratllada d’un quadern vell. Algú va arrencar el full i em vaig quedar sense casa.'),
    l('borroncito', 'Una voz me dijo que, si comía números, volvería a ser grande. No sé de quién era. Firmaba con un cero.', 'Una veu em va dir que, si menjava números, tornaria a ser gran. No sé de qui era. Signava amb un zero.'),
    l('tecla', 'Un cero… Vaya. Eso explica muchas cosas. Pequeño, aquí tendrás tachones de sobra y nadie te arrancará de ningún sitio.', 'Un zero… Vaja. Això explica moltes coses. Petit, aquí tindràs ratllades de sobres i ningú no t’arrencarà d’enlloc.'),
    l('uni', 'Pradera Uno recupera sus colores. Buen trabajo, agente {apodo}.', 'Pradera Un recupera els colors. Bona feina, agent {apodo}.'),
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
    l('olma', 'Algo ha liado las decenas con las unidades: donde ponía 47 ahora pone 74. Las criaturas están hechas un lío.', 'Alguna cosa ha embolicat les desenes amb les unitats: on hi deia 47 ara hi diu 74. Les criatures estan fetes un embolic.'),
    l('olma', 'Devuélveles la chispa. Cada una guarda una bellota: tráeme tres y te abro paso.', 'Torna’ls l’espurna. Cadascuna guarda un gla: porta-me’n tres i t’obro pas.'),
  ],
  'olma-path': [
    l('olma', 'Tres bellotas. Trato hecho. El claro de los farolillos es tuyo.', 'Tres glans. Tracte fet. La clariana dels fanalets és teva.'),
    l('olma', 'Ojo: alguien los apagó a propósito. Enciéndelos con buenas cuentas y verás qué esconden.', 'Compte: algú els va apagar expressament. Encén-los amb bons comptes i veuràs què amaguen.'),
  ],
  'olma-lanterns': [
    l('olma', 'Con luz se ven las huellas: van al Árbol Hueco. Huellas… redondas. Como ceros.', 'Amb llum es veuen les petjades: van a l’Arbre Buit. Petjades… rodones. Com zeros.'),
    l('olma', 'Allí vive Cuco. Sabe más de lo que cuenta, pero solo habla con quien resuelve sus acertijos.', 'Allà hi viu en Cuco. Sap més del que explica, però només parla amb qui resol les seves endevinalles.'),
  ],
  'cuco-riddles': [
    l('cuco', 'Uh-uh. Alguien de la Liga. Hacía años que no venía nadie.', 'Uh-uh. Algú de la Lliga. Feia anys que no en venia ningú.'),
    l('cuco', 'Tres acertijos. Sin prisa: el bosque lleva siglos esperando, puede esperar un poco más.', 'Tres endevinalles. Sense pressa: el bosc fa segles que espera, pot esperar una mica més.'),
  ],
  'cuco-opens': [
    l('cuco', 'Tres de tres. Bien. Te diré lo que vi: una sombra redonda le susurró algo al Gran Enredo.', 'Tres de tres. Bé. Et diré el que vaig veure: una ombra rodona va xiuxiuejar alguna cosa al Gran Embolic.'),
    l('cuco', 'Desde entonces está furioso y lo lía todo. Está en el corazón del bosque.', 'Des d’aleshores està furiós i ho embolica tot. És al cor del bosc.'),
  ],
  'enredo-appears': [
    l('enredo', '¡Cuarenta y siete! ¡Setenta y cuatro! ¿Qué más da? ¡Me dijeron que el orden no importa!', 'Quaranta-set! Setanta-quatre! Què hi fa? Em van dir que l’ordre no importa!'),
    l('uni', 'Te mintieron. Las decenas delante, las unidades detrás. Vamos a demostrarlo.', 'Et van mentir. Les desenes davant, les unitats darrere. Anem a demostrar-ho.'),
  ],
  'enredo-shrinks': [l('enredo', 'Eh… cada cuenta bien hecha me deshace un nudo. Esto no me lo contaron.', 'Eh… cada compte ben fet em desfà un nus. Això no m’ho van explicar.')],
  'forest-finale': [
    l('ovillo', 'Uf… Era un ovillo de lana. Una voz me dijo que si lo liaba todo, nadie se fijaría en mí… nunca más.', 'Uf… Era un cabdell de llana. Una veu em va dir que si ho embolicava tot, ningú no es fixaria en mi… mai més.'),
    l('ovillo', 'Firmaba con un cero. Otra vez.', 'Signava amb un zero. Una altra vegada.'),
    l('olma', 'Aquí nadie te va a olvidar, Ovillo. Te quedas a contar bellotas conmigo.', 'Aquí ningú no t’oblidarà, Cabdell. Et quedes a comptar glans amb mi.'),
    l('uni', 'Bosque resuelto, agente {apodo}. Pero ese cero va siempre un paso por delante… El caso continúa.', 'Bosc resolt, agent {apodo}. Però aquest zero sempre va un pas per davant… El cas continua.'),
  ],
  'forest-after-ending': [
    l('uni', 'Nueva pista: el cartel del campamento marca un camino hacia los Montes de las Tablas.', 'Nova pista: el cartell del campament marca un camí cap a les Muntanyes de les Taules.'),
    l('uni', 'Mientras, Olma, Cuco y Ovillo tienen encargos para ti.', 'Mentrestant, l’Olma, en Cuco i en Cabdell tenen encàrrecs per a tu.'),
  ],
  'idle-olma': [l('olma', 'Diez bellotas, una decena. Si alguien te dice lo contrario, desconfía.', 'Deu glans, una desena. Si algú et diu el contrari, desconfia’n.')],
  'idle-cuco': [l('cuco', 'Uh-uh… Los ceros no ocupan sitio, pero cambian mucho las cosas.', 'Uh-uh… Els zeros no ocupen lloc, però canvien molt les coses.')],
  'idle-ovillo': [l('ovillo', 'Cuatro decenas y siete unidades: cuarenta y siete. ¡Ya no me lío!', 'Quatre desenes i set unitats: quaranta-set. Ja no m’embolico!')],

  // Montes de las Tablas.
  'mountain-arrive': [
    l('uni', 'Los Montes de las Tablas. Aquí los números saltan: de dos en dos, de cinco en cinco, de diez en diez.', 'Les Muntanyes de les Taules. Aquí els números salten: de dos en dos, de cinc en cinc, de deu en deu.'),
    l('uni', 'Y justo ahora, un alud lo tapa todo. Demasiada casualidad. Empecemos por el refugio.', 'I just ara, una allau ho tapa tot. Massa casualitat. Comencem pel refugi.'),
  ],
  'cima-hello': [
    l('cima', 'Agente de la Liga, ¿eh? Soy Cima. Llevo veinte años en este refugio y nunca había visto un alud así.', 'Agent de la Lliga, eh? Soc la Cima. Fa vint anys que visc en aquest refugi i mai no havia vist una allau així.'),
    l('cima', 'Bajó rodando sin parar, como si alguien lo hubiera empujado. Para subir tras él hacen falta botas de saltos.', "Va baixar rodolant sense parar, com si algú l'hagués empès. Per pujar-hi darrere calen botes de salts."),
    l('cima', 'Las criaturas tienen mis muelles. Devuélveles la chispa y tráeme tres.', "Les criatures tenen les meves molles. Torna'ls l'espurna i porta-me'n tres."),
  ],
  'cima-boots': [
    l('cima', 'Tres muelles. Botas listas: con ellas se sube de tres en tres, de cuatro en cuatro…', 'Tres molles. Botes llestes: amb elles es puja de tres en tres, de quatre en quatre…'),
    l('cima', 'Los saltos de piedra llevan al paso de los cristales. Di el número de cada piedra antes de pisarla: si fallas, se hunde y vuelves atrás.', 'Els salts de pedra porten al pas dels cristalls. Digues el número de cada pedra abans de trepitjar-la: si falles, s’enfonsa i tornes enrere.'),
  ],
  'stones-climbed': [
    l('uni', 'Desde arriba se ve el paso. Abierto… y a oscuras. Alguien apagó los cristales, y no fue el alud.', "Des de dalt es veu el pas. Obert… i a les fosques. Algú va apagar els cristalls, i no va ser l'allau."),
    l('uni', 'Estas botas suben donde antes no llegábamos. Seguro que en la pradera y en el bosque hay rincones que no vimos.', 'Aquestes botes pugen on abans no arribàvem. Segur que a la prada i al bosc hi ha racons que no vam veure.'),
  ],
  'ice-lit': [
    l('uni', 'Luz. Y en el hielo hay huellas… redondas. Otra vez.', 'Llum. I al gel hi ha petjades… rodones. Una altra vegada.'),
    l('uni', 'Suben hacia la cueva de Eco. Dicen que esa marmota lo oye todo.', "Pugen cap a la cova de l'Eco. Diuen que aquesta marmota ho sent tot."),
  ],
  'eco-riddles': [
    l('eco', 'La Liga… la Liga… la Liga. Soy Eco. Todo lo que se dice en la montaña acaba aquí, aquí, aquí.', "La Lliga… la Lliga… la Lliga. Soc l'Eco. Tot el que es diu a la muntanya acaba aquí, aquí, aquí."),
    l('eco', 'Multiplicar es repetir: tres veces cuatro es cuatro más cuatro más cuatro. Tres acertijos y te cuento lo que oí.', "Multiplicar és repetir: tres vegades quatre és quatre més quatre més quatre. Tres endevinalles i t'explico el que vaig sentir."),
  ],
  'eco-opens': [
    l('eco', 'Tres de tres. Oí una voz redonda: «Multiplícalo todo por cero y desaparecerá».', 'Tres de tres. Vaig sentir una veu rodona: «Multiplica-ho tot per zero i desapareixerà».'),
    l('eco', 'Después, el Gran Alud empezó a rodar. La cueva sale a la cima. Ve.', 'Després, la Gran Allau va començar a rodolar. La cova surt al cim. Vés-hi.'),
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
    l('remo', 'Desde que apareció el remolino, nada llega igual a ningún sitio. Y mi cesta, hecha pedazos.', "Des que va aparèixer el remolí, res no arriba igual enlloc. I la meva cistella, feta miques."),
    l('remo', 'Las criaturas tienen mis mimbres. Devuélveles la chispa y tráeme tres.', "Les criatures tenen els meus vims. Torna'ls l'espurna i porta-me'n tres."),
  ],
  'remo-basket': [
    l('remo', 'Tres mimbres. Cesta lista: con ella se reparte a partes iguales, uno a cada cesta, vuelta tras vuelta.', 'Tres vims. Cistella llesta: amb ella es reparteix a parts iguals, un a cada cistella, volta rere volta.'),
    l('remo', 'Las compuertas de la orilla solo se abren con un reparto justo. Y si sobra algo, se queda en el muelle: eso también cuenta.', "Les comportes de la vora només s'obren amb un repartiment just. I si en sobra algun, es queda al moll: això també compta."),
  ],
  'sluices-open': [
    l('uni', 'Compuertas abiertas. El agua corre hacia la cala… que está a oscuras. Alguien apagó los farolillos, y no fue el remolino.', "Comportes obertes. L'aigua corre cap a la cala… que està a les fosques. Algú va apagar els fanalets, i no va ser el remolí."),
    l('uni', 'Por cierto: con la cesta quizá haya compuertas escondidas en el Bosque y en los Montes. Apuntado.', 'Per cert: amb la cistella potser hi ha comportes amagades al Bosc i a les Muntanyes. Apuntat.'),
  ],
  'lake-lit': [
    l('uni', 'Luz otra vez. Desde la cala se ve la gruta de Nácar. Dicen que lo sabe todo del lago.', "Llum un altre cop. Des de la cala es veu la gruta de la Nàcar. Diuen que ho sap tot de l'estany."),
  ],
  'nacar-riddles': [
    l('nacar', 'La Liga. Por fin. Soy Nácar: aquí se oye todo lo que pasa en el agua.', "La Lliga. Per fi. Soc la Nàcar: aquí se sent tot el que passa a l'aigua."),
    l('nacar', 'Dividir es repartir sin que nadie salga perdiendo. Tres acertijos y te cuento lo que oí.', 'Dividir és repartir sense que ningú no hi surti perdent. Tres endevinalles i t’explico el que vaig sentir.'),
  ],
  'nacar-opens': [
    l('nacar', 'Tres de tres. Oí una voz redonda: «Que nadie reparta nada. Que todo gire hasta el cero».', 'Tres de tres. Vaig sentir una veu rodona: «Que ningú no reparteixi res. Que tot giri fins al zero».'),
    l('nacar', 'Después, el remolino creció. La gruta sale justo a su lado. Ve.', 'Després, el remolí va créixer. La gruta surt just al seu costat. Ves-hi.'),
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
};

// Rinde — recipes from the cuisines a person can choose (see cuisines.js). Each country has at least three
// dishes that are really eaten there, adapted only where an ingredient is hard to find in a Spanish
// supermarket; when that happens the ingredient note or the tip names the original.
// Same format as recipes.js. `country` is the ISO code of cuisines.js.

const W = [];
const r = (o) => W.push({ cuisine: 'internacional', ...o });

// ---------------------------------------------------------------- Cuba
r({ id: 'arroz-congri', name: 'Arroz congrí', country: 'cu',
  desc: 'Arroz cocido con frijoles negros y su caldo, sofrito y comino. El acompañante de todo en Cuba.',
  type: 'arroz', meals: ['comida', 'cena'], time: [10, 35], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['arroz', 300, 'g'], ['alubias-negras', 400, 'g', { note: 'con su caldo' }], ['bacon', 80, 'g', { opt: true, note: 'o tocino' }], ['cebolla', 1, 'ud'], ['pimiento', 1, 'ud', { note: 'verde', alt: ['pimientos-congelados'] }], ['ajo', 3, 'diente'], ['comino', 1, 'cdta'], ['oregano', 1, 'cdta'], ['laurel', 1, 'hoja'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Sofríe el bacon troceado en el aceite hasta que suelte la grasa.', 4], ['Añade la cebolla, el pimiento y el ajo bien picados y sofríe a fuego medio hasta que estén blandos.', 8], ['Incorpora el comino, el orégano, el laurel y el arroz lavado, y remueve 1 minuto para que se impregne.', 1], ['Añade los frijoles con su caldo y completa con agua hasta tener 600 ml de líquido. Sala.'], ['Cuece a fuego vivo hasta que el líquido baje al nivel del arroz; tapa, baja al mínimo y deja 20 minutos sin destapar.', 20], ['Apaga, deja reposar tapado 5 minutos y suelta el grano con un tenedor.', 5]],
  tip: 'El caldo de los frijoles es lo que tiñe el arroz: no lo tires. Acompaña con tostones o plátano maduro frito.', tools: ['Cazuela con tapa'] });

r({ id: 'picadillo-habanera', name: 'Picadillo a la habanera', short: 'Picadillo cubano', country: 'cu',
  desc: 'Carne picada guisada con sofrito, tomate, aceitunas y pasas, con arroz blanco.',
  type: 'carne', meals: ['comida', 'cena'], time: [10, 25], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['carne-picada', 500, 'g'], ['cebolla', 1, 'ud'], ['pimiento', 1, 'ud', { alt: ['pimientos-congelados'] }], ['ajo', 3, 'diente'], ['tomate-frito', 200, 'g', { alt: ['tomate-triturado'] }], ['aceitunas', 60, 'g', { note: 'verdes, mejor rellenas' }], ['pasas', 40, 'g', { opt: true }], ['vino-blanco', 60, 'ml', { opt: true, note: 'vino seco' }], ['comino', 1, 'cdta'], ['oregano', 1, 'cdta'], ['laurel', 1, 'hoja'], ['arroz', 300, 'g', { note: 'blanco, para acompañar' }], ['aceite', 2, 'cda'], ['sal'], ['pimienta']],
  steps: [['Pon a cocer el arroz en agua con sal.', 18], ['Sofríe en el aceite la cebolla, el pimiento y el ajo picados finos.', 8], ['Sube el fuego, añade la carne y desmenúzala con la cuchara mientras se dora.', 6], ['Echa el vino y deja que se evapore; añade el tomate, el comino, el orégano, el laurel, sal y pimienta.', 2], ['Incorpora las aceitunas en rodajas y las pasas, tapa y cuece a fuego suave.', 12], ['Sirve con el arroz blanco al lado.']],
  tip: 'Con un huevo frito encima es el «picadillo a caballo». El dulzor de las pasas contra lo salado de la aceituna es la gracia del plato.', tools: ['Sartén honda', 'Cazo'] });

r({ id: 'ropa-vieja', name: 'Ropa vieja', country: 'cu',
  desc: 'Carne de ternera cocida, deshilachada y guisada en un sofrito de tomate y pimientos.',
  type: 'carne', meals: ['comida'], time: [20, 120], diff: 2, serves: 4, tags: ['tupper'],
  ings: [['ternera', 700, 'g', { note: 'falda o aguja, en un trozo' }], ['cebolla', 2, 'ud'], ['pimiento', 2, 'ud', { note: 'rojo y verde' }], ['ajo', 4, 'diente'], ['tomate-triturado', 400, 'g', { alt: ['tomate-frito'] }], ['vino-blanco', 100, 'ml', { opt: true, note: 'vino seco' }], ['comino', 1, 'cdta'], ['oregano', 1, 'cdta'], ['laurel', 2, 'hoja'], ['aceite', 3, 'cda'], ['arroz', 300, 'g', { opt: true, note: 'blanco, para acompañar' }], ['sal'], ['pimienta']],
  steps: [['Cuece la carne cubierta de agua con media cebolla, un diente de ajo, una hoja de laurel y sal hasta que esté muy tierna.', 90], ['Deja templar en el caldo y deshilacha la carne con dos tenedores, siguiendo la fibra. Guarda un vaso de caldo.'], ['Sofríe en el aceite el resto de la cebolla, los pimientos en tiras y el ajo picado.', 10], ['Añade el tomate, el comino, el orégano, el otro laurel y el vino, y cocina hasta que espese.', 10], ['Incorpora la carne y el caldo reservado y deja que se impregne a fuego suave.', 15]],
  tip: 'Como todo guiso, está mejor al día siguiente. El caldo que sobra sirve para cocer el arroz.', tools: ['Olla', 'Sartén honda'],
  swaps: ['En olla exprés, la carne está tierna en unos 40 minutos.'] });

r({ id: 'tostones', name: 'Tostones de plátano verde', short: 'Tostones', country: 'cu',
  desc: 'Rodajas de plátano macho fritas, aplastadas y fritas otra vez hasta quedar crujientes.',
  type: 'snack', meals: ['comida', 'cena'], time: [10, 10], diff: 1, serves: 3, tags: [],
  ings: [['platano-macho', 2, 'ud', { note: 'verdes y duros' }], ['aceite', 150, 'ml', { note: 'para freír' }], ['sal'], ['ajo', 2, 'diente', { opt: true, note: 'para el mojito' }], ['lima', 1, 'ud', { opt: true, alt: ['limon'] }]],
  steps: [['Pela los plátanos: corta las puntas, haz un corte a lo largo de la piel y retírala. Córtalos en rodajas de 3 cm.'], ['Fríelos en el aceite a fuego medio hasta que estén dorados por fuera y tiernos por dentro.', 5], ['Sácalos y aplástalos uno a uno con el fondo de un vaso, hasta dejarlos de 1 cm.'], ['Fríelos otra vez a fuego fuerte hasta que queden crujientes. Escurre y sala.', 3], ['Si quieres mojito: machaca el ajo con sal y mézclalo con el zumo de lima y una cucharada del aceite caliente.']],
  tip: 'Tienen que ser plátanos verdes: los maduros no se aplastan bien y son para freír en tajadas dulces.', tools: ['Sartén honda'] });

// ---------------------------------------------------------------- Colombia
r({ id: 'arepas-queso', name: 'Arepas con queso', country: 'co',
  desc: 'Arepas de harina de maíz con queso en la masa, doradas en la sartén y rellenas.',
  type: 'desayuno', meals: ['desayuno', 'merienda', 'cena'], time: [10, 15], diff: 1, serves: 3, tags: [],
  ings: [['harina-maiz', 250, 'g'], ['queso-tierno', 120, 'g', { alt: ['mozzarella', 'queso-rallado'], note: 'rallado' }], ['mantequilla', 20, 'g', { alt: ['margarina'] }], ['sal', 1, 'cdta']],
  steps: [['Mezcla la harina con la sal y añade poco a poco unos 330 ml de agua tibia mientras amasas, hasta tener una masa suave que no se agriete.'], ['Incorpora la mitad del queso y la mantequilla blanda y amasa 2 minutos. Deja reposar tapada.', 5], ['Forma 6 bolas y aplánalas en discos de 1 cm de grosor.'], ['Ásalas en una sartén untada con mantequilla a fuego medio-bajo, 5 o 6 minutos por lado, hasta que suenen huecas.', 12], ['Ábrelas y rellénalas con el resto del queso mientras están calientes.']],
  tip: 'Si la masa se agrieta al formar las arepas, le falta agua: mójate las manos y vuelve a amasar.', tools: ['Sartén', 'Bol'] });

r({ id: 'ajiaco', name: 'Ajiaco santafereño', short: 'Ajiaco', country: 'co',
  desc: 'La sopa de Bogotá: pollo, patatas que se deshacen y maíz, con nata y aguacate al servir.',
  type: 'sopa', meals: ['comida'], time: [15, 65], diff: 2, serves: 4, tags: ['cuchara', 'tupper'],
  ings: [['pollo-cuartos', 600, 'g', { alt: ['pechuga-pollo'] }], ['patata', 900, 'g', { note: 'mejor de dos tipos, una harinosa' }], ['maiz', 2, 'lata', { note: 'o 2 mazorcas en trozos' }], ['cebolleta', 2, 'ud', { alt: ['cebolla'] }], ['ajo', 2, 'diente'], ['cilantro', null, null, { note: 'fresco' }], ['caldo', 1, 'pastilla'], ['nata', 200, 'ml', { opt: true, note: 'para servir' }], ['aguacate', 1, 'ud', { opt: true, note: 'para servir' }], ['arroz', 200, 'g', { opt: true, note: 'blanco, aparte' }], ['sal'], ['pimienta']],
  steps: [['Pon el pollo en una olla con 2 litros de agua, la pastilla de caldo, las cebolletas, el ajo y los tallos del cilantro, y cuece a fuego medio.', 30], ['Saca el pollo y añade al caldo las patatas peladas en rodajas: la harinosa más fina, para que se deshaga y espese.'], ['Añade el maíz y cuece hasta que la sopa quede espesa.', 30], ['Desmenuza el pollo, devuélvelo a la olla y rectifica de sal y pimienta.', 5], ['Sirve con nata, aguacate, el cilantro picado y arroz blanco aparte.']],
  tip: 'El sabor auténtico lo dan las guascas, una hierba seca que venden en tiendas latinas: añade una cucharada al final. Las alcaparras se ponen en la mesa.', tools: ['Olla grande'] });

r({ id: 'huevos-pericos', name: 'Huevos pericos', country: 'co',
  desc: 'Huevos revueltos con tomate y cebolleta, el desayuno colombiano de cada día.',
  type: 'huevos', meals: ['desayuno', 'cena'], time: [5, 8], diff: 1, serves: 2, tags: [],
  ings: [['huevo', 4, 'ud'], ['tomate', 1, 'ud'], ['cebolleta', 1, 'ud', { alt: ['cebolla'] }], ['mantequilla', 10, 'g', { alt: ['aceite'] }], ['sal'], ['pan', 2, 'rebanada', { opt: true, note: 'o una arepa' }]],
  steps: [['Pica el tomate y la cebolleta en trozos pequeños.'], ['Sofríelos en la mantequilla a fuego medio hasta que el tomate se ablande.', 4], ['Bate los huevos con sal, échalos en la sartén y remueve despacio hasta que cuajen jugosos.', 3], ['Sirve enseguida con arepa o pan.']],
  tip: 'En Colombia se usa cebolla larga, más suave que la nuestra: la cebolleta es lo más parecido.', tools: ['Sartén'] });

// ---------------------------------------------------------------- Perú
r({ id: 'ceviche', name: 'Ceviche peruano', short: 'Ceviche', country: 'pe',
  desc: 'Pescado blanco marinado unos minutos en lima con cebolla morada, guindilla y cilantro.',
  type: 'pescado', meals: ['comida', 'cena'], time: [20, 25], diff: 2, serves: 2, tags: ['fria'],
  ings: [['pescado-blanco', 400, 'g', { note: 'muy fresco y congelado antes: corvina, lubina o merluza' }], ['lima', 6, 'ud', { alt: ['limon'] }], ['cebolla', 1, 'ud', { note: 'morada' }], ['guindilla', null, null, { note: 'o ají limo' }], ['cilantro', null, null, { note: 'fresco' }], ['ajo', 1, 'diente', { opt: true }], ['boniato', 1, 'ud', { opt: true, note: 'cocido, para acompañar' }], ['maiz', 1, 'lata', { opt: true, note: 'o choclo' }], ['sal']],
  steps: [['Si lo acompañas con boniato, cuécelo entero en agua y córtalo en rodajas.', 25], ['Corta la cebolla en pluma fina y déjala en agua con hielo mientras preparas el resto.'], ['Corta el pescado en dados de 2 cm, ponlo en un bol frío y sala.'], ['Exprime las limas sin apretar de más, para que no amargue, y vierte el zumo sobre el pescado con la guindilla picada y el ajo rallado.'], ['Mezcla y deja solo hasta que el pescado se vuelva blanco por fuera. Añade la cebolla escurrida y el cilantro picado.', 3], ['Sirve enseguida con el boniato y el maíz.']],
  tip: 'Por seguridad, el pescado que se come crudo debe haberse congelado antes (5 días en un congelador doméstico) por el anisakis. El jugo que queda, la leche de tigre, se bebe.', tools: ['Bol', 'Cuchillo afilado'] });

r({ id: 'lomo-saltado', name: 'Lomo saltado', country: 'pe',
  desc: 'Tiras de ternera salteadas a fuego vivo con cebolla, tomate y soja, con patatas fritas y arroz.',
  type: 'carne', meals: ['comida', 'cena'], time: [15, 25], diff: 2, serves: 2, tags: [],
  ings: [['ternera', 400, 'g', { note: 'solomillo o cadera, en tiras' }], ['cebolla', 1, 'ud', { note: 'morada' }], ['tomate', 2, 'ud'], ['ajo', 2, 'diente'], ['guindilla', null, null, { opt: true, note: 'o ají amarillo' }], ['salsa-soja', 3, 'cda'], ['vinagre', 1, 'cda'], ['cilantro', null, null, { note: 'fresco' }], ['patata', 2, 'ud', { alt: ['patatas-fritas'], note: 'para freír' }], ['arroz', 200, 'g'], ['aceite', 3, 'cda'], ['comino', 1, 'pizca'], ['sal'], ['pimienta']],
  steps: [['Cuece el arroz y fríe las patatas cortadas en bastones.', 20], ['Salpimienta la carne con el comino y saltéala en la sartén muy caliente con aceite, en dos tandas, solo hasta dorarla. Reserva.', 3], ['En la misma sartén saltea a fuego fuerte la cebolla en gajos gruesos, el ajo y la guindilla.', 2], ['Añade el tomate en gajos, la carne, la soja y el vinagre, y saltea 1 minuto para que la salsa reduzca sin que el tomate se deshaga.', 1], ['Apaga, añade el cilantro picado y las patatas fritas, mezcla y sirve con el arroz.']],
  tip: 'El secreto es el fuego muy fuerte y poca carne cada vez: si la sartén se llena, la carne cuece en vez de dorarse.', tools: ['Wok o sartén grande', 'Cazo'],
  swaps: ['Con patatas fritas congeladas te ahorras la fritura.'] });

r({ id: 'causa-limena', name: 'Causa limeña de atún', short: 'Causa limeña', country: 'pe',
  desc: 'Capas de puré de patata frío con lima, relleno de atún, aguacate y huevo.',
  type: 'ensalada', meals: ['comida', 'cena'], time: [25, 55], diff: 2, serves: 4, tags: ['fria'],
  ings: [['patata', 800, 'g', { note: 'amarilla y harinosa' }], ['lima', 2, 'ud', { alt: ['limon'] }], ['aceite', 3, 'cda'], ['curcuma', 1, 'pizca', { opt: true, note: 'o pasta de ají amarillo' }], ['guindilla', null, null, { opt: true }], ['atun', 2, 'lata', { alt: ['pechuga-pollo'] }], ['mayonesa', 3, 'cda'], ['cebolla', 0.25, 'ud', { opt: true }], ['aguacate', 1, 'ud'], ['huevo', 2, 'ud'], ['aceitunas', 30, 'g', { note: 'negras' }], ['sal']],
  steps: [['Cuece las patatas con piel; en otro cazo, los huevos 10 minutos.', 25], ['Pela las patatas templadas y pásalas por el pasapurés. Mezcla con el zumo de lima, el aceite, la cúrcuma, la guindilla y sal hasta tener una masa suave.'], ['Mezcla el atún escurrido con la mayonesa y la cebolla picada muy fina.'], ['En un molde o un aro, alterna una capa de patata, el relleno, láminas de aguacate y otra capa de patata.'], ['Enfría en la nevera, desmolda y decora con rodajas de huevo y aceitunas.', 30]],
  tip: 'Lo que le da su color y su chispa es la pasta de ají amarillo: si la encuentras en una tienda latina, usa una cucharada en lugar de la cúrcuma y la guindilla.', tools: ['Cazuela', 'Pasapurés', 'Molde o aro'] });

// ---------------------------------------------------------------- Argentina
r({ id: 'empanadas-criollas', name: 'Empanadas criollas de carne', short: 'Empanadas criollas', country: 'ar',
  desc: 'Relleno de carne con cebolla, comino, huevo duro y aceituna, cerradas con repulgue y al horno.',
  type: 'carne', meals: ['comida', 'cena'], time: [30, 40], diff: 2, serves: 4, tags: ['horno', 'tupper'],
  ings: [['masa-empanada', 1, 'ud', { note: '12 obleas grandes' }], ['carne-picada', 400, 'g', { note: 'mejor picada gruesa' }], ['cebolla', 2, 'ud'], ['pimiento', 1, 'ud', { note: 'rojo' }], ['cebolleta', 1, 'ud', { opt: true }], ['huevo', 3, 'ud', { note: '2 duros y 1 para pintar' }], ['aceitunas', 50, 'g', { note: 'verdes' }], ['comino', 1, 'cdta'], ['pimenton', 1, 'cdta'], ['guindilla', null, null, { opt: true }], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Cuece 2 huevos y pícalos.', 10], ['Sofríe la cebolla y el pimiento picados en el aceite hasta que estén tiernos.', 10], ['Añade la carne y dórala; condimenta con el comino, el pimentón, la guindilla y sal, añade la cebolleta picada y deja enfriar del todo.', 8], ['Pon en cada oblea una cucharada de carne, huevo y aceituna. Cierra en media luna y haz el repulgue pellizcando el borde, o séllalo con un tenedor.'], ['Pinta con huevo batido y hornea a 200 °C hasta que estén doradas.', 18]],
  tip: 'El relleno tiene que estar frío al cerrar: así no rompe la masa y queda jugoso. Se congelan crudas y se hornean sin descongelar.', tools: ['Horno', 'Sartén'] });

r({ id: 'milanesa-napolitana', name: 'Milanesa a la napolitana', short: 'Milanesa napolitana', country: 'ar',
  desc: 'Filete empanado cubierto de tomate, jamón y mozzarella gratinada.',
  type: 'carne', meals: ['comida', 'cena'], time: [15, 15], diff: 1, serves: 4, tags: ['horno'],
  ings: [['ternera', 500, 'g', { note: '4 filetes finos' }], ['huevo', 2, 'ud'], ['pan-rallado', 120, 'g'], ['ajo', 1, 'diente'], ['perejil', null, null, { opt: true }], ['tomate-frito', 150, 'g'], ['jamon', 4, 'loncha', { note: 'cocido' }], ['mozzarella', 1, 'ud'], ['oregano', 1, 'pizca'], ['aceite', 100, 'ml', { note: 'para freír' }], ['patata', 3, 'ud', { opt: true, alt: ['patatas-fritas'], note: 'fritas, para acompañar' }], ['sal']],
  steps: [['Bate los huevos con el ajo y el perejil picados y sal. Pasa los filetes por el huevo y luego por pan rallado, apretando bien.'], ['Fríelos en el aceite caliente hasta dorar por los dos lados. Escurre sobre papel.', 5], ['Ponlos en una bandeja de horno y cubre cada uno con tomate, una loncha de jamón y mozzarella. Espolvorea orégano.'], ['Gratina a 220 °C hasta que el queso se funda y se dore.', 6], ['Sirve con patatas fritas.']],
  tip: 'Si el filete es grueso, golpéalo entre dos papeles de horno con un cazo hasta dejarlo de medio centímetro: queda más tierno y se fríe antes.', tools: ['Sartén', 'Horno'] });

r({ id: 'bife-chimichurri', name: 'Bife con chimichurri', country: 'ar',
  desc: 'Carne a la plancha muy caliente con la salsa argentina de perejil, ajo, orégano y vinagre.',
  type: 'carne', meals: ['comida', 'cena'], time: [15, 40], diff: 1, serves: 3, tags: [],
  ings: [['ternera', 600, 'g', { note: 'entrecot, vacío o falda' }], ['perejil', 1, 'ud', { note: 'un manojo' }], ['ajo', 3, 'diente'], ['oregano', 1, 'cda'], ['guindilla', null, null, { note: 'o ají molido' }], ['pimenton', 1, 'cdta', { opt: true }], ['vinagre', 3, 'cda'], ['aceite', 100, 'ml'], ['sal']],
  steps: [['Chimichurri: pica muy fino el perejil y el ajo y mézclalos con el orégano, la guindilla, el pimentón y una pizca de sal.'], ['Añade el vinagre, 2 cucharadas de agua caliente y el aceite, y deja reposar.', 30], ['Saca la carne de la nevera un rato antes y sálala con sal gruesa justo antes de cocinarla.'], ['Ásala en una plancha muy caliente, 3 o 4 minutos por lado para un punto medio, y deja reposar 5 minutos.', 8], ['Corta en tiras contra la fibra y sirve con el chimichurri por encima.']],
  tip: 'El chimichurri mejora de un día para otro y aguanta una semana en un tarro en la nevera.', tools: ['Plancha o sartén', 'Tarro'] });

// ---------------------------------------------------------------- Venezuela
r({ id: 'reina-pepiada', name: 'Arepa reina pepiada', short: 'Reina pepiada', country: 've',
  desc: 'Arepas venezolanas rellenas de pollo desmenuzado con aguacate y mayonesa.',
  type: 'cena-rapida', meals: ['cena', 'comida', 'desayuno'], time: [20, 35], diff: 2, serves: 3, tags: [],
  ings: [['harina-maiz', 250, 'g'], ['pechuga-pollo', 300, 'g'], ['aguacate', 2, 'ud'], ['mayonesa', 3, 'cda'], ['cebolla', 0.5, 'ud'], ['cilantro', null, null, { note: 'fresco' }], ['lima', 1, 'ud', { alt: ['limon'] }], ['ajo', 1, 'diente', { opt: true }], ['sal'], ['pimienta']],
  steps: [['Cuece la pechuga en agua con sal, déjala templar y desmenúzala.', 15], ['Machaca el aguacate con el zumo de lima, la mayonesa, la cebolla y el ajo muy picados, el cilantro, sal y pimienta, y mézclalo con el pollo.'], ['Amasa la harina con una cucharadita de sal y unos 330 ml de agua tibia hasta que no se pegue. Forma 6 arepas de 1,5 cm de grosor.'], ['Dóralas en una sartén a fuego medio 5 minutos por lado y termínalas en el horno a 200 °C, hasta que suenen huecas.', 20], ['Ábrelas por un lado y rellénalas generosamente.']],
  tip: 'Su nombre homenajea a Susana Duijm, Miss Mundo 1955: «pepiada» quiere decir curvilínea.', tools: ['Sartén', 'Horno', 'Cazo'] });

r({ id: 'pabellon-criollo', name: 'Pabellón criollo', country: 've',
  desc: 'El plato nacional: carne mechada, caraotas negras, arroz blanco y tajadas de plátano maduro.',
  type: 'carne', meals: ['comida'], time: [25, 120], diff: 2, serves: 4, tags: ['tupper'],
  ings: [['ternera', 600, 'g', { note: 'falda, en un trozo' }], ['alubias-negras', 400, 'g', { note: 'caraotas' }], ['arroz', 300, 'g'], ['platano-macho', 2, 'ud', { note: 'muy maduro, con la piel negra' }], ['cebolla', 2, 'ud'], ['pimiento', 1, 'ud'], ['ajo', 4, 'diente'], ['tomate', 2, 'ud', { alt: ['tomate-triturado'] }], ['comino', 1, 'cdta'], ['azucar', 1, 'cdta'], ['aceite', 4, 'cda'], ['sal'], ['pimienta']],
  steps: [['Cuece la carne en agua con sal hasta que esté tierna. Desmenúzala en hebras y guarda un poco del caldo.', 90], ['Sofríe una cebolla, el pimiento, 2 dientes de ajo y el tomate picados; añade la carne, el comino y un cazo de caldo y cocina hasta que se seque un poco.', 15], ['En otro cazo sofríe la otra cebolla y el resto del ajo, añade las caraotas con su caldo, el azúcar y sal, y cuece hasta que espesen.', 15], ['Cuece el arroz blanco.', 18], ['Fríe el plátano en tajadas largas hasta que se caramelice.', 6], ['Sirve todo en el mismo plato, cada cosa en su sitio.']],
  tip: 'El toque dulce de las caraotas es muy venezolano; allí se consigue con papelón (panela).', tools: ['Olla', 'Sartén', 'Cazo'],
  swaps: ['En olla exprés, la carne está tierna en unos 40 minutos.'] });

r({ id: 'cachapas', name: 'Cachapas con queso', short: 'Cachapas', country: 've',
  desc: 'Tortitas de maíz dulce dobladas sobre queso tierno que se funde.',
  type: 'desayuno', meals: ['desayuno', 'merienda', 'cena'], time: [10, 20], diff: 1, serves: 3, tags: [],
  ings: [['maiz', 3, 'lata', { note: 'escurrido' }], ['harina-maiz', 60, 'g'], ['leche', 80, 'ml'], ['azucar', 2, 'cda'], ['sal', 1, 'pizca'], ['mantequilla', 20, 'g'], ['queso-tierno', 150, 'g', { alt: ['mozzarella'], note: 'o queso de mano' }]],
  steps: [['Tritura el maíz con la leche, el azúcar y la sal hasta tener un puré algo grueso.'], ['Añade la harina de maíz y mezcla: debe quedar una masa espesa que caiga despacio de la cuchara.'], ['Unta una sartén antiadherente con mantequilla y vierte un cucharón formando una torta de 1 cm.'], ['Cocina a fuego medio-bajo hasta que se despegue, dale la vuelta y dora el otro lado.', 6], ['Pon el queso en lonchas sobre una mitad, dobla y sirve con un poco de mantequilla.']],
  tip: 'Con maíz tierno de mazorca quedan todavía mejor: desgrana 4 mazorcas y necesitarás menos harina.', tools: ['Batidora', 'Sartén antiadherente'] });

// ---------------------------------------------------------------- China
r({ id: 'pollo-kung-pao', name: 'Pollo kung pao', country: 'cn',
  desc: 'Dados de pollo salteados con guindillas secas, cacahuetes y una salsa agridulce brillante.',
  type: 'carne', meals: ['comida', 'cena'], time: [15, 20], diff: 2, serves: 2, tags: [],
  ings: [['pechuga-pollo', 400, 'g'], ['cacahuetes', 60, 'g', { note: 'tostados sin sal' }], ['guindilla', null, null, { note: '6 u 8 secas' }], ['ajo', 3, 'diente'], ['jengibre', 15, 'g'], ['cebolleta', 2, 'ud'], ['salsa-soja', 3, 'cda'], ['vinagre', 1, 'cda', { note: 'mejor de arroz' }], ['azucar', 1, 'cda'], ['harina', 2, 'cdta', { note: 'mejor maicena' }], ['vino-blanco', 1, 'cda', { opt: true, note: 'o vino de arroz' }], ['pimienta', 1, 'pizca', { opt: true, note: 'mejor de Sichuan' }], ['arroz', 200, 'g'], ['aceite', 2, 'cda']],
  steps: [['Pon a cocer el arroz.', 18], ['Corta el pollo en dados y mézclalo con 1 cucharada de soja, el vino y 1 cucharadita de maicena. Deja reposar.', 10], ['Salsa: mezcla 2 cucharadas de soja, el vinagre, el azúcar, el resto de la maicena y 3 cucharadas de agua.'], ['Calienta el aceite en el wok, fríe las guindillas unos segundos sin que se quemen, añade el pollo y saltéalo a fuego fuerte.', 4], ['Añade el ajo, el jengibre y lo blanco de la cebolleta, saltea 1 minuto, vierte la salsa y remueve hasta que brille y espese.', 1], ['Apaga, añade los cacahuetes y lo verde de la cebolleta, y sirve con el arroz.']],
  tip: 'El picor sale de las guindillas enteras: si las partes, picará mucho más. La pimienta de Sichuan le da su cosquilleo característico.', tools: ['Wok o sartén grande', 'Cazo'] });

r({ id: 'tomate-huevo', name: 'Huevos revueltos con tomate al estilo chino', short: 'Huevo con tomate chino', country: 'cn',
  desc: 'El plato casero más popular de China: huevo jugoso y tomate salteado, sobre arroz.',
  type: 'huevos', meals: ['cena', 'comida'], time: [5, 6], diff: 1, serves: 2, tags: [],
  ings: [['huevo', 4, 'ud'], ['tomate', 3, 'ud', { note: 'maduros' }], ['cebolleta', 1, 'ud'], ['azucar', 1, 'cdta'], ['salsa-soja', 1, 'cdta', { opt: true }], ['aceite', 2, 'cda'], ['sal'], ['arroz', 160, 'g', { opt: true, note: 'para acompañar' }]],
  steps: [['Bate los huevos con una pizca de sal. Corta los tomates en gajos y pica la cebolleta.'], ['Calienta 1 cucharada de aceite a fuego fuerte, echa los huevos y remueve en trozos grandes; sácalos cuando aún estén jugosos.', 1], ['En la misma sartén, con el resto del aceite, saltea lo blanco de la cebolleta y el tomate hasta que suelte su jugo.', 3], ['Añade el azúcar, sal y la soja, devuelve el huevo, mezcla 30 segundos y termina con lo verde de la cebolleta.', 1]],
  tip: 'El azúcar no lo hace dulce: equilibra la acidez del tomate. Con arroz recién hecho es una cena completa en diez minutos.', tools: ['Wok o sartén'] });

// ---------------------------------------------------------------- Japón
r({ id: 'oyakodon', name: 'Oyakodon', country: 'jp',
  desc: 'Cuenco de arroz con pollo y huevo cocidos en un caldo dulce de soja.',
  type: 'arroz', meals: ['comida', 'cena'], time: [10, 20], diff: 1, serves: 2, tags: [],
  ings: [['pollo-cuartos', 300, 'g', { note: 'muslo deshuesado', alt: ['pechuga-pollo'] }], ['huevo', 4, 'ud'], ['cebolla', 1, 'ud'], ['arroz', 200, 'g', { note: 'mejor redondo' }], ['salsa-soja', 3, 'cda'], ['azucar', 1, 'cda'], ['vino-blanco', 2, 'cda', { note: 'o mirin' }], ['caldo', 0.5, 'pastilla', { note: 'o dashi' }], ['cebolleta', 1, 'ud', { opt: true }]],
  steps: [['Pon a cocer el arroz.', 18], ['En una sartén pequeña pon 150 ml de agua con el caldo, la soja, el azúcar y el vino; añade la cebolla en tiras finas y cuece.', 3], ['Añade el pollo en trozos pequeños y cuece tapado a fuego medio hasta que esté hecho.', 6], ['Bate los huevos sin mezclarlos del todo y viértelos en dos veces sobre el pollo. Tapa: deben quedar cremosos.', 1], ['Desliza la mezcla sobre cuencos de arroz caliente y termina con cebolleta.']],
  tip: 'Oyakodon significa «cuenco de padre e hijo»: el pollo y el huevo. El huevo debe quedar poco hecho, como una tortilla jugosa.', tools: ['Sartén pequeña con tapa', 'Cazo'] });

r({ id: 'yakisoba', name: 'Yakisoba de cerdo y verduras', short: 'Yakisoba', country: 'jp',
  desc: 'Fideos salteados con cerdo, col y zanahoria en una salsa agridulce. Ideal para vaciar la nevera.',
  type: 'pasta', meals: ['comida', 'cena'], time: [10, 12], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['fideos-orientales', 250, 'g'], ['cerdo-tacos', 200, 'g', { alt: ['bacon', 'pechuga-pollo'], note: 'en tiras finas' }], ['col', 200, 'g'], ['zanahoria', 1, 'ud'], ['cebolla', 0.5, 'ud'], ['salsa-soja', 2, 'cda'], ['tomate-frito', 1, 'cda', { note: 'o kétchup' }], ['azucar', 1, 'cdta'], ['aceite', 2, 'cda'], ['sesamo', 1, 'cdta', { opt: true }], ['pimienta']],
  steps: [['Cuece los fideos 1 minuto menos de lo que indique el paquete, escúrrelos y pásalos por agua fría.', 3], ['Mezcla la salsa: la soja, el tomate, el azúcar y 1 cucharada de agua.'], ['Saltea el cerdo en el aceite a fuego fuerte hasta dorar; añade la cebolla y la zanahoria en tiras y luego la col en trozos.', 5], ['Añade los fideos y la salsa y saltea, levantando con dos palas, hasta que se tuesten un poco.', 3], ['Sirve con sésamo por encima.']],
  tip: 'La salsa original lleva salsa Worcestershire: si tienes, añade 1 cucharada y quita el azúcar.', tools: ['Wok o sartén grande', 'Cazo'] });

r({ id: 'pollo-teriyaki', name: 'Pollo teriyaki con arroz', short: 'Pollo teriyaki', country: 'jp',
  desc: 'Contramuslos con la piel crujiente glaseados en soja y miel, sobre arroz.',
  type: 'carne', meals: ['comida', 'cena'], time: [5, 20], diff: 1, serves: 2, tags: ['tupper'],
  ings: [['pollo-cuartos', 500, 'g', { note: 'contramuslos deshuesados, con piel' }], ['salsa-soja', 3, 'cda'], ['miel', 1, 'cda', { alt: ['azucar'] }], ['vino-blanco', 2, 'cda', { note: 'o sake y mirin' }], ['jengibre', 10, 'g', { opt: true }], ['ajo', 1, 'diente', { opt: true }], ['aceite', 1, 'cda'], ['arroz', 200, 'g'], ['sesamo', 1, 'cdta', { opt: true }], ['cebolleta', 1, 'ud', { opt: true }]],
  steps: [['Pon a cocer el arroz.', 18], ['Mezcla la soja, la miel, el vino y el jengibre y el ajo rallados.'], ['Pincha la piel del pollo y dóralo en la sartén con el aceite, con la piel hacia abajo, a fuego medio hasta que esté crujiente.', 8], ['Dale la vuelta, cocina 4 minutos más y retira la grasa sobrante con papel de cocina.', 4], ['Vierte la salsa y deja que hierva, dando vueltas al pollo hasta que quede glaseado y brillante.', 3], ['Corta en tiras y sirve sobre el arroz con sésamo y cebolleta.']],
  tip: 'Teri es «brillo» y yaki, «asado»: la salsa se reduce al final para que el pollo quede lacado.', tools: ['Sartén', 'Cazo'] });

// ---------------------------------------------------------------- Francia
r({ id: 'quiche-lorraine', name: 'Quiche lorraine', country: 'fr',
  desc: 'Tarta salada de masa quebrada con bacon y una crema de huevo y nata.',
  type: 'huevos', meals: ['comida', 'cena'], time: [15, 50], diff: 2, serves: 6, tags: ['horno', 'tupper'],
  ings: [['masa-quebrada', 1, 'ud'], ['bacon', 150, 'g', { note: 'en tacos' }], ['huevo', 3, 'ud'], ['nata', 200, 'ml'], ['leche', 100, 'ml'], ['queso-rallado', 60, 'g', { opt: true, note: 'gruyer o emmental' }], ['sal', 1, 'pizca'], ['pimienta']],
  steps: [['Forra un molde de 24 cm con la masa, pínchala con un tenedor y hornéala a 200 °C con peso encima (legumbres secas sobre papel).', 10], ['Dora el bacon en una sartén sin aceite y escúrrelo.', 4], ['Bate los huevos con la nata, la leche, pimienta y muy poca sal, porque el bacon ya sala.'], ['Reparte el bacon y el queso sobre la masa, vierte la crema y hornea a 180 °C hasta que esté cuajada y dorada.', 30], ['Deja reposar antes de cortar.', 10]],
  tip: 'La quiche lorraine original no lleva queso; el gruyer es un añadido muy habitual. Está buena caliente, templada o fría.', tools: ['Horno', 'Molde de tarta', 'Sartén'] });

r({ id: 'crepes', name: 'Crepes', country: 'fr',
  desc: 'Finas y flexibles, con azúcar y limón o con chocolate. Para desayunar o merendar.',
  type: 'postre', meals: ['desayuno', 'merienda'], time: [10, 20], diff: 1, serves: 4, tags: [],
  ings: [['harina', 125, 'g'], ['huevo', 2, 'ud'], ['leche', 250, 'ml'], ['mantequilla', 25, 'g'], ['azucar', 1, 'cda'], ['sal', 1, 'pizca'], ['limon', 1, 'ud', { opt: true, note: 'con azúcar, el relleno clásico' }], ['chocolate', 60, 'g', { opt: true, note: 'para rellenar' }]],
  steps: [['Bate la harina con el azúcar, la sal y los huevos; añade la leche poco a poco para que no se formen grumos.'], ['Incorpora la mantequilla derretida.'], ['Calienta una sartén antiadherente untada con mantequilla, vierte un cucharón pequeño y gira la sartén para cubrir el fondo.'], ['Cuando los bordes se doren y se despeguen, dale la vuelta y cocina unos segundos más. Repite con el resto.', 15], ['Rellena con azúcar y unas gotas de limón, o con chocolate fundido.']],
  tip: 'Si puedes, deja reposar la masa media hora en la nevera: quedan más finas y elásticas.', tools: ['Sartén antiadherente', 'Bol', 'Varillas'] });

r({ id: 'ratatouille', name: 'Ratatouille', country: 'fr',
  desc: 'Guiso provenzal de berenjena, calabacín, pimiento y tomate, cada verdura en su punto.',
  type: 'verdura', meals: ['comida', 'cena'], time: [20, 45], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['berenjena', 1, 'ud'], ['calabacin', 1, 'ud'], ['pimiento', 2, 'ud', { note: 'rojo y verde' }], ['cebolla', 1, 'ud'], ['tomate', 4, 'ud', { alt: ['tomate-triturado'] }], ['ajo', 3, 'diente'], ['aceite', 5, 'cda'], ['oregano', 1, 'cdta', { note: 'o hierbas provenzales' }], ['laurel', 1, 'hoja'], ['albahaca', 10, 'g', { opt: true }], ['sal'], ['pimienta']],
  steps: [['Corta todas las verduras en dados de 2 cm, cada una por separado.'], ['Saltea la berenjena con 2 cucharadas de aceite hasta dorarla y reserva; haz lo mismo con el calabacín y luego con los pimientos.', 15], ['En la misma cazuela sofríe la cebolla y el ajo; añade el tomate pelado y troceado, las hierbas y el laurel, y cuece.', 10], ['Vuelve a echar todas las verduras, salpimienta y cuece tapado a fuego suave.', 20], ['Termina con albahaca fresca. Se sirve caliente o fría.']],
  tip: 'Cocinar cada verdura por separado es lo que evita que acabe en papilla. Al día siguiente está aún mejor.', tools: ['Cazuela'] });

// ---------------------------------------------------------------- Portugal
r({ id: 'caldo-verde', name: 'Caldo verde', country: 'pt',
  desc: 'Crema ligera de patata con hilos de berza y rodajas de chorizo.',
  type: 'sopa', meals: ['comida', 'cena'], time: [15, 30], diff: 1, serves: 4, tags: ['cuchara'],
  ings: [['patata', 600, 'g', { note: 'harinosa' }], ['col', 200, 'g', { note: 'berza o col rizada' }], ['cebolla', 1, 'ud'], ['ajo', 2, 'diente'], ['chorizo', 100, 'g'], ['aceite', 3, 'cda'], ['sal']],
  steps: [['Cuece las patatas peladas, la cebolla y el ajo en 1,2 litros de agua con sal hasta que estén tiernos.', 20], ['Tritúralo todo hasta tener una crema fina y añade 2 cucharadas de aceite.'], ['Corta la berza en tiras finísimas: enrolla las hojas y córtalas como hilos.'], ['Añade la berza a la crema hirviendo y cuece: debe quedar verde y algo firme.', 4], ['Sirve con rodajas de chorizo doradas en la sartén y un hilo de aceite.']],
  tip: 'En Portugal se hace con couve galega: la berza es lo más parecido. Es un plato muy barato, hecho con casi nada.', tools: ['Olla', 'Batidora'] });

r({ id: 'bacalhau-bras', name: 'Bacalao a Brás', country: 'pt',
  desc: 'Bacalao desmigado con cebolla, patatas paja y huevo cremoso, con aceitunas negras.',
  type: 'pescado', meals: ['comida', 'cena'], time: [15, 25], diff: 2, serves: 3, tags: [],
  ings: [['pescado-blanco', 300, 'g', { note: 'bacalao desalado y desmigado' }], ['patata', 3, 'ud', { note: 'en paja' }], ['huevo', 4, 'ud'], ['cebolla', 2, 'ud'], ['ajo', 2, 'diente'], ['aceitunas', 40, 'g', { note: 'negras' }], ['perejil', null, null], ['aceite', 100, 'ml', { note: 'parte para freír' }], ['sal'], ['pimienta']],
  steps: [['Corta las patatas en bastones muy finos (patatas paja) y fríelas hasta que estén doradas. Escurre.', 8], ['En una sartén grande pocha la cebolla en tiras finas y el ajo con 3 cucharadas de aceite.', 10], ['Añade el bacalao desmigado y cocina removiendo.', 3], ['Incorpora las patatas y, a fuego muy bajo, los huevos batidos con pimienta; remueve hasta que estén cremosos, sin cuajar del todo.', 2], ['Sirve con perejil picado y aceitunas negras.']],
  tip: 'Si compras bacalao salado, desálalo 24 a 36 horas en agua fría en la nevera, cambiando el agua 3 o 4 veces. El desmigado ya desalado ahorra el paso.', tools: ['Sartén grande'],
  swaps: ['Con una bolsa de patatas paja de aperitivo, está listo en 15 minutos.'] });

r({ id: 'bifanas', name: 'Bifanas', country: 'pt',
  desc: 'Bocadillo de lomo de cerdo adobado en ajo, vino blanco y pimentón.',
  type: 'cena-rapida', meals: ['cena', 'comida'], time: [10, 40], diff: 1, serves: 4, tags: [],
  ings: [['lomo-cerdo', 400, 'g', { note: 'filetes finos' }], ['ajo', 4, 'diente'], ['vino-blanco', 150, 'ml'], ['pimenton', 1, 'cdta'], ['laurel', 1, 'hoja'], ['guindilla', null, null, { opt: true }], ['aceite', 2, 'cda'], ['pan', 4, 'ud', { note: 'panecillos' }], ['sal']],
  steps: [['Machaca el ajo con el pimentón y sal, mézclalo con el vino, el laurel y la guindilla, y deja los filetes en este adobo.', 30], ['Escurre los filetes y dóralos en la sartén con el aceite a fuego fuerte, 1 minuto por lado.', 3], ['Vierte el adobo en la sartén y cuece a fuego suave hasta que la salsa se reduzca a la mitad.', 8], ['Abre los panecillos, mójalos un poco en la salsa y rellénalos con los filetes.']],
  tip: 'En Portugal se comen con mostaza. Cuanto más tiempo de adobo, más sabor: puedes dejarlos desde la mañana.', tools: ['Sartén', 'Bol'] });

// ---------------------------------------------------------------- Grecia
r({ id: 'ensalada-griega', name: 'Ensalada griega', country: 'gr',
  desc: 'Tomate, pepino, pimiento, cebolla y aceitunas con un bloque de feta y orégano.',
  type: 'ensalada', meals: ['comida', 'cena'], time: [10, 0], diff: 1, serves: 2, tags: ['fria'],
  ings: [['tomate', 3, 'ud', { note: 'maduros' }], ['pepino', 1, 'ud'], ['pimiento', 1, 'ud', { note: 'verde' }], ['cebolla', 0.5, 'ud', { note: 'morada' }], ['aceitunas', 60, 'g', { note: 'negras, tipo kalamata' }], ['queso-feta', 150, 'g'], ['oregano', 1, 'cdta'], ['aceite', 4, 'cda'], ['vinagre', 1, 'cdta', { opt: true }], ['sal']],
  steps: [['Corta los tomates en gajos, el pepino en rodajas gruesas, el pimiento en aros y la cebolla en pluma fina.'], ['Ponlo todo en una fuente con las aceitunas y una pizca de sal.'], ['Coloca el feta encima en un solo bloque, espolvorea orégano y riega con aceite.']],
  tip: 'La auténtica (horiatiki) no lleva lechuga y el feta va entero. Moja pan en el jugo que queda en la fuente.', tools: ['Fuente'] });

r({ id: 'souvlaki', name: 'Souvlaki de pollo con tzatziki', short: 'Souvlaki de pollo', country: 'gr',
  desc: 'Brochetas de pollo al limón y orégano en pan de pita, con salsa de yogur y pepino.',
  type: 'carne', meals: ['comida', 'cena'], time: [20, 40], diff: 1, serves: 4, tags: [],
  ings: [['pechuga-pollo', 500, 'g', { alt: ['lomo-cerdo'] }], ['limon', 1, 'ud'], ['ajo', 3, 'diente'], ['oregano', 2, 'cdta'], ['aceite', 3, 'cda'], ['yogur', 2, 'ud', { note: 'griego' }], ['pepino', 0.5, 'ud'], ['hierbabuena', 5, 'g', { opt: true, note: 'o eneldo' }], ['pan-pita', 4, 'ud'], ['tomate', 1, 'ud'], ['cebolla', 0.5, 'ud', { note: 'morada' }], ['sal'], ['pimienta']],
  steps: [['Corta el pollo en dados y adóbalo con el zumo de medio limón, 2 dientes de ajo machacados, el orégano, 2 cucharadas de aceite, sal y pimienta.', 30], ['Tzatziki: ralla el pepino, escúrrelo bien apretando con las manos y mézclalo con el yogur, el otro ajo rallado, la hierbabuena picada, 1 cucharada de aceite y sal.'], ['Ensarta el pollo en brochetas y ásalo en una plancha bien caliente, girándolo, hasta que esté dorado.', 10], ['Calienta las pitas y rellénalas con tzatziki, el pollo, tomate y cebolla.']],
  tip: 'Si usas brochetas de madera, déjalas en agua 20 minutos antes para que no se quemen.', tools: ['Plancha o sartén', 'Rallador', 'Brochetas'] });

r({ id: 'moussaka', name: 'Musaka griega', short: 'Musaka', country: 'gr',
  desc: 'Capas de berenjena asada y carne con canela, cubiertas de bechamel gratinada.',
  type: 'carne', meals: ['comida'], time: [30, 75], diff: 3, serves: 6, tags: ['horno', 'tupper'],
  ings: [['berenjena', 3, 'ud'], ['carne-picada', 500, 'g'], ['cebolla', 1, 'ud'], ['ajo', 2, 'diente'], ['tomate-triturado', 400, 'g'], ['vino-blanco', 100, 'ml', { opt: true }], ['canela', 1, 'cdta'], ['leche', 600, 'ml'], ['harina', 50, 'g'], ['mantequilla', 50, 'g'], ['huevo', 1, 'ud', { note: 'solo la yema' }], ['queso-rallado', 60, 'g'], ['aceite', 4, 'cda'], ['sal'], ['pimienta']],
  steps: [['Corta las berenjenas en rodajas de 1 cm, úntalas con aceite y sal y ásalas en el horno a 200 °C hasta que estén tiernas.', 25], ['Mientras, sofríe la cebolla y el ajo, añade la carne y dórala. Agrega el vino, el tomate, la canela, sal y pimienta, y cuece a fuego suave.', 20], ['Bechamel: derrite la mantequilla, tuesta la harina 1 minuto y añade la leche caliente poco a poco, sin dejar de remover, hasta que espese. Fuera del fuego añade la yema y la mitad del queso.', 10], ['En una fuente alterna berenjena, carne y berenjena; cubre con la bechamel y el resto del queso.'], ['Hornea a 180 °C hasta que se dore y deja reposar 15 minutos antes de cortar.', 40]],
  tip: 'Asar la berenjena en lugar de freírla la hace más ligera. Como la lasaña, se corta mejor al día siguiente.', tools: ['Horno', 'Fuente de horno', 'Sartén', 'Cazo'] });

// ---------------------------------------------------------------- Marruecos
r({ id: 'harira', name: 'Harira', country: 'ma',
  desc: 'Sopa espesa de tomate, lentejas y garbanzos con hierbas, especias y un toque de limón.',
  type: 'sopa', meals: ['comida', 'cena'], time: [15, 50], diff: 1, serves: 6, tags: ['cuchara', 'tupper'],
  ings: [['lentejas', 250, 'g'], ['garbanzos', 250, 'g'], ['ternera', 200, 'g', { opt: true, note: 'o cordero, en dados pequeños' }], ['tomate-triturado', 400, 'g'], ['cebolla', 1, 'ud'], ['perejil', 25, 'g'], ['cilantro', null, null, { note: 'fresco' }], ['jengibre', 5, 'g', { note: 'o 1 cdta molido' }], ['curcuma', 1, 'cdta'], ['canela', 0.5, 'cdta'], ['pimienta'], ['harina', 2, 'cda'], ['pasta-corta', 50, 'g', { note: 'fideos finos', alt: ['arroz'] }], ['limon', 1, 'ud'], ['caldo', 1, 'pastilla'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['En una olla grande sofríe en el aceite la cebolla picada y la carne. Añade las especias y la mitad del perejil y el cilantro picados.', 8], ['Añade el tomate, la pastilla de caldo y 1,5 litros de agua, y cuece a fuego suave.', 30], ['Incorpora las lentejas y los garbanzos escurridos y los fideos.', 8], ['Disuelve la harina en un vaso de agua fría y añádela poco a poco, removiendo, hasta que la sopa espese como una crema ligera.', 5], ['Añade el resto de las hierbas y sirve con gajos de limón.']],
  tip: 'Es la sopa con la que se rompe el ayuno en Ramadán, acompañada de dátiles. Se congela muy bien.', tools: ['Olla grande'] });

r({ id: 'tajin-pollo', name: 'Tajín de pollo con limón y aceitunas', short: 'Tajín de pollo', country: 'ma',
  desc: 'Pollo guisado lentamente con cebolla, jengibre y cúrcuma, limón y aceitunas verdes.',
  type: 'carne', meals: ['comida', 'cena'], time: [15, 55], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['pollo-cuartos', 1000, 'g'], ['cebolla', 2, 'ud'], ['ajo', 3, 'diente'], ['jengibre', 10, 'g'], ['curcuma', 1, 'cdta'], ['comino', 1, 'cdta'], ['colorante', 1, 'pizca', { opt: true, note: 'o unas hebras de azafrán' }], ['limon', 1, 'ud', { note: 'mejor en conserva' }], ['aceitunas', 100, 'g', { note: 'verdes' }], ['cilantro', null, null, { note: 'fresco' }], ['perejil', null, null, { opt: true }], ['aceite', 3, 'cda'], ['pimienta'], ['sal']],
  steps: [['Mezcla el ajo y el jengibre rallados con la cúrcuma, el comino, la pimienta, el colorante, el aceite y sal, y unta bien el pollo.'], ['En un tajín o una cazuela de fondo grueso pon la cebolla en rodajas finas y el pollo encima. Añade un vaso de agua y la mitad de las hierbas.'], ['Tapa y cocina a fuego suave, dando la vuelta al pollo de vez en cuando, hasta que esté tierno y la cebolla se haya convertido en salsa.', 45], ['Añade las aceitunas y el limón en cuartos y cocina destapado para que la salsa reduzca.', 10], ['Termina con el resto de las hierbas y sirve con pan.']],
  tip: 'El limón en conserva, encurtido en sal, le da el sabor auténtico: se vende en tiendas marroquíes y dura meses.', tools: ['Tajín o cazuela con tapa'] });

r({ id: 'cuscus-verduras', name: 'Cuscús de verduras', country: 'ma',
  desc: 'Sémola suelta con un caldo especiado de zanahoria, calabaza, calabacín y garbanzos.',
  type: 'verdura', meals: ['comida'], time: [20, 40], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['cuscus', 300, 'g'], ['zanahoria', 2, 'ud'], ['calabacin', 1, 'ud'], ['calabaza', 300, 'g'], ['col', 200, 'g', { opt: true }], ['cebolla', 1, 'ud'], ['tomate', 2, 'ud'], ['garbanzos', 250, 'g'], ['jengibre', 5, 'g'], ['curcuma', 1, 'cdta'], ['canela', 0.5, 'cdta'], ['pimienta'], ['cilantro', null, null, { note: 'fresco' }], ['caldo', 1, 'pastilla'], ['mantequilla', 20, 'g'], ['pasas', 30, 'g', { opt: true }], ['aceite', 3, 'cda'], ['sal']],
  steps: [['En una olla sofríe la cebolla y el tomate picados con el aceite y las especias.', 5], ['Añade 1,5 litros de agua, la pastilla, la zanahoria, la col y el cilantro atado, y cuece.', 15], ['Añade la calabaza y el calabacín en trozos grandes y los garbanzos.', 15], ['Pon el cuscús en una fuente, riégalo con 300 ml del caldo hirviendo y la mantequilla, tapa y suéltalo después con un tenedor.', 5], ['Sirve el cuscús con las verduras encima, las pasas y caldo aparte para regar.']],
  tip: 'En Marruecos es el plato del viernes y se cuece al vapor sobre el caldo en una cuscusera; hidratado con el propio caldo queda muy bien en casa.', tools: ['Olla', 'Fuente'] });

// ---------------------------------------------------------------- India
r({ id: 'dal', name: 'Dal de lentejas rojas', short: 'Dal', country: 'in',
  desc: 'Lentejas rojas que se deshacen solas, con un sofrito de comino, ajo, jengibre y tomate.',
  type: 'legumbres', meals: ['comida', 'cena'], time: [10, 30], diff: 1, serves: 4, tags: ['cuchara', 'tupper'],
  ings: [['lentejas-rojas', 250, 'g'], ['cebolla', 1, 'ud'], ['tomate', 2, 'ud'], ['ajo', 3, 'diente'], ['jengibre', 10, 'g'], ['curcuma', 1, 'cdta'], ['comino', 1, 'cdta', { note: 'mejor en grano' }], ['guindilla', null, null, { opt: true }], ['curry', 1, 'cdta', { note: 'o garam masala' }], ['mantequilla', 20, 'g', { alt: ['aceite'], note: 'o ghee' }], ['cilantro', null, null, { opt: true, note: 'fresco' }], ['limon', 0.5, 'ud', { opt: true }], ['arroz', 250, 'g', { note: 'basmati' }], ['sal']],
  steps: [['Lava las lentejas hasta que el agua salga clara y cuécelas en 900 ml de agua con la cúrcuma hasta que se deshagan, quitando la espuma.', 20], ['Mientras, cuece el arroz.', 15], ['Calienta la mantequilla, fríe el comino unos segundos, añade la cebolla picada y dórala; luego el ajo, el jengibre y la guindilla.', 8], ['Añade el tomate picado y el curry y cocina hasta que se deshaga.', 5], ['Vierte el sofrito sobre las lentejas, sala, deja hervir 2 minutos y termina con cilantro y unas gotas de limón.', 2]],
  tip: 'La lenteja roja no necesita remojo y se deshace sola: es la legumbre más rápida de la despensa.', tools: ['Cazuela', 'Sartén pequeña', 'Cazo'] });

r({ id: 'pollo-curry', name: 'Pollo al curry con yogur', short: 'Pollo al curry', country: 'in',
  desc: 'Pollo marinado en yogur y guisado en una salsa de cebolla dorada, tomate y especias.',
  type: 'carne', meals: ['comida', 'cena'], time: [15, 45], diff: 2, serves: 4, tags: ['tupper'],
  ings: [['pollo-cuartos', 800, 'g', { note: 'muslos sin piel', alt: ['pechuga-pollo'] }], ['yogur', 1, 'ud', { note: 'natural' }], ['cebolla', 2, 'ud'], ['tomate', 2, 'ud', { alt: ['tomate-triturado'] }], ['ajo', 4, 'diente'], ['jengibre', 15, 'g'], ['curry', 2, 'cdta', { note: 'o garam masala' }], ['curcuma', 1, 'cdta'], ['comino', 1, 'cdta'], ['guindilla', null, null, { opt: true }], ['cilantro', null, null, { note: 'fresco' }], ['aceite', 3, 'cda'], ['arroz', 300, 'g', { note: 'basmati' }], ['sal']],
  steps: [['Mezcla el pollo troceado con el yogur, la cúrcuma y sal y deja reposar.', 20], ['Dora bien la cebolla picada en el aceite a fuego medio: debe quedar marrón, es la base del sabor.', 12], ['Añade el ajo y el jengibre machacados, el comino, el curry y la guindilla, sofríe 1 minuto y añade el tomate picado hasta que se deshaga.', 6], ['Incorpora el pollo con su adobo y un vaso pequeño de agua; tapa y cuece a fuego suave.', 25], ['Mientras, cuece el arroz. Sirve con cilantro picado.']],
  tip: 'Que no hierva fuerte después de añadir el yogur, o se cortará: a fuego suave queda una salsa fina.', tools: ['Cazuela', 'Cazo'] });

r({ id: 'aloo-gobi', name: 'Aloo gobi', country: 'in',
  desc: 'Curry seco de patata y coliflor con comino, cúrcuma y jengibre.',
  type: 'verdura', meals: ['comida', 'cena'], time: [10, 30], diff: 1, serves: 3, tags: ['tupper'],
  ings: [['coliflor', 0.5, 'ud'], ['patata', 2, 'ud'], ['cebolla', 1, 'ud'], ['tomate', 1, 'ud'], ['ajo', 2, 'diente'], ['jengibre', 10, 'g'], ['comino', 1, 'cdta'], ['curcuma', 1, 'cdta'], ['curry', 1, 'cdta', { note: 'o garam masala' }], ['guindilla', null, null, { opt: true }], ['cilantro', null, null, { note: 'fresco' }], ['aceite', 3, 'cda'], ['sal']],
  steps: [['Corta la coliflor en ramilletes pequeños y la patata en dados de 2 cm.'], ['Calienta el aceite, fríe el comino unos segundos, añade la cebolla picada y sofríela hasta dorar.', 6], ['Añade el ajo, el jengibre, la cúrcuma y la guindilla, y después la patata y la coliflor. Remueve para que se impregnen.', 2], ['Añade el tomate picado y sal, tapa y cocina a fuego suave, removiendo de vez en cuando y con un chorrito de agua si se pega, hasta que la patata esté tierna.', 20], ['Espolvorea el curry y el cilantro picado y sirve.']],
  tip: 'Es un curry seco, sin salsa: se come con arroz, con pan naan o como guarnición.', tools: ['Sartén grande con tapa'] });

// ---------------------------------------------------------------- Tailandia
r({ id: 'pad-thai', name: 'Pad thai de gambas', short: 'Pad thai', country: 'th',
  desc: 'Fideos de arroz salteados con gambas, huevo, cacahuetes y lima.',
  type: 'pasta', meals: ['comida', 'cena'], time: [15, 10], diff: 2, serves: 2, tags: [],
  ings: [['fideos-arroz', 200, 'g'], ['gambas', 200, 'g', { alt: ['pechuga-pollo'] }], ['huevo', 2, 'ud'], ['cebolleta', 2, 'ud'], ['ajo', 2, 'diente'], ['cacahuetes', 40, 'g', { note: 'tostados' }], ['lima', 2, 'ud'], ['salsa-soja', 2, 'cda', { note: 'o salsa de pescado' }], ['azucar', 2, 'cda', { note: 'mejor moreno' }], ['vinagre', 1, 'cda', { note: 'o pasta de tamarindo' }], ['guindilla', null, null, { opt: true }], ['aceite', 2, 'cda']],
  steps: [['Remoja los fideos en agua caliente, sin hervir, hasta que estén flexibles pero firmes. Escurre.', 8], ['Salsa: mezcla la soja, el azúcar, el zumo de una lima y el vinagre.'], ['Saltea el ajo y lo blanco de la cebolleta en el aceite; añade las gambas y saltea hasta que cambien de color.', 2], ['Apártalo a un lado, rompe los huevos en el hueco y revuélvelos.', 1], ['Añade los fideos y la salsa y saltea a fuego fuerte hasta que la absorban.', 3], ['Sirve con los cacahuetes picados, lo verde de la cebolleta, gajos de lima y guindilla.']],
  tip: 'El original lleva pasta de tamarindo y salsa de pescado (nam pla): si los encuentras en un súper asiático, úsalos en lugar del vinagre y la soja.', tools: ['Wok o sartén grande', 'Bol'] });

r({ id: 'curry-tailandes', name: 'Curry tailandés de pollo con coco', short: 'Curry tailandés', country: 'th',
  desc: 'Pollo y verduras en leche de coco con pasta de curry y albahaca, sobre arroz.',
  type: 'carne', meals: ['comida', 'cena'], time: [10, 20], diff: 1, serves: 3, tags: [],
  ings: [['pasta-curry', 2, 'cda', { note: 'verde o roja' }], ['leche-coco', 1, 'lata'], ['pechuga-pollo', 400, 'g'], ['berenjena', 0.5, 'ud', { alt: ['calabacin'] }], ['pimiento', 1, 'ud', { note: 'rojo' }], ['salsa-soja', 1, 'cda', { note: 'o salsa de pescado' }], ['azucar', 1, 'cdta'], ['albahaca', 10, 'g'], ['lima', 1, 'ud'], ['arroz', 300, 'g', { note: 'jazmín' }], ['aceite', 1, 'cda']],
  steps: [['Pon a cocer el arroz.', 15], ['Calienta en una cazuela 4 cucharadas de la parte espesa de la leche de coco con el aceite y fríe la pasta de curry hasta que huela.', 2], ['Añade el pollo en tiras y remueve hasta que se cubra de la pasta.', 3], ['Vierte el resto de la leche de coco y un poco de agua, añade la berenjena y el pimiento y cuece a fuego suave.', 10], ['Sazona con la soja, el azúcar y unas gotas de lima. Apaga y añade las hojas de albahaca.']],
  tip: 'Las pastas de curry pican mucho y no todas igual: empieza con menos y añade al probar.', tools: ['Cazuela', 'Cazo'] });

r({ id: 'pad-kra-pao', name: 'Pad kra pao', country: 'th',
  desc: 'Carne picada salteada con ajo, guindilla y albahaca, con arroz y huevo frito crujiente.',
  type: 'carne', meals: ['comida', 'cena'], time: [10, 15], diff: 1, serves: 2, tags: [],
  ings: [['carne-picada', 300, 'g', { note: 'de cerdo o de pollo' }], ['ajo', 4, 'diente'], ['guindilla', null, null, { note: '2 a 4, frescas o secas' }], ['albahaca', 20, 'g', { note: 'mejor tailandesa' }], ['salsa-soja', 2, 'cda'], ['azucar', 1, 'cdta'], ['huevo', 2, 'ud'], ['arroz', 200, 'g'], ['aceite', 3, 'cda']],
  steps: [['Pon a cocer el arroz.', 15], ['Machaca el ajo y la guindilla en un mortero, o pícalos muy finos.'], ['Fríe los huevos en aceite bien caliente hasta que los bordes estén crujientes y resérvalos.', 3], ['En el wok, con 1 cucharada de aceite, saltea el majado unos segundos, añade la carne y saltea a fuego fuerte hasta dorarla.', 4], ['Añade la soja, el azúcar y un chorrito de agua; apaga y mezcla las hojas de albahaca hasta que se ablanden.', 1], ['Sirve con el arroz y el huevo frito encima.']],
  tip: 'Es la comida callejera más pedida de Tailandia. La albahaca sagrada (kra pao) pica más que la nuestra, pero con albahaca común también queda muy rico.', tools: ['Wok o sartén', 'Mortero', 'Cazo'] });

// ---------------------------------------------------------------- Corea del Sur
r({ id: 'bibimbap', name: 'Bibimbap', country: 'kr',
  desc: 'Cuenco de arroz con verduras salteadas, carne, huevo y salsa picante, que se mezcla al comer.',
  type: 'arroz', meals: ['comida', 'cena'], time: [20, 25], diff: 2, serves: 3, tags: ['aprovechamiento'],
  ings: [['arroz', 300, 'g', { note: 'redondo' }], ['carne-picada', 200, 'g', { alt: ['ternera'] }], ['espinacas', 150, 'g'], ['zanahoria', 1, 'ud'], ['calabacin', 0.5, 'ud'], ['champinon', 150, 'g'], ['huevo', 3, 'ud'], ['salsa-soja', 3, 'cda'], ['ajo', 2, 'diente'], ['sesamo', 1, 'cda'], ['azucar', 1, 'cdta'], ['pimenton', 1, 'cdta', { note: 'picante, o 2 cda de gochujang' }], ['miel', 1, 'cda'], ['vinagre', 1, 'cdta'], ['aceite', 3, 'cda']],
  steps: [['Pon a cocer el arroz.', 18], ['Salsa: mezcla el pimentón con la miel, 1 cucharada de soja, el vinagre, 1 cucharadita de sésamo y unas gotas de agua (o usa gochujang).'], ['Escalda las espinacas 30 segundos, escúrrelas y alíñalas con un ajo picado, soja y sésamo.', 1], ['Saltea por separado, con poco aceite y sal, la zanahoria y el calabacín en bastones y los champiñones laminados.', 8], ['Saltea la carne con 1 cucharada de soja, el azúcar y el otro ajo hasta dorarla.', 5], ['Fríe los huevos. Sirve el arroz en cuencos con cada ingrediente en su montoncito, el huevo en el centro y la salsa.', 3]],
  tip: 'Bibimbap quiere decir «arroz mezclado»: es la receta perfecta para usar las verduras sueltas de la nevera.', tools: ['Sartén', 'Cazo'] });

r({ id: 'bulgogi', name: 'Bulgogi de ternera', short: 'Bulgogi', country: 'kr',
  desc: 'Ternera en tiras finas marinada en soja, ajo y manzana, caramelizada en la sartén.',
  type: 'carne', meals: ['comida', 'cena'], time: [15, 40], diff: 1, serves: 4, tags: [],
  ings: [['ternera', 500, 'g', { note: 'en filetes muy finos' }], ['salsa-soja', 4, 'cda'], ['azucar', 1, 'cda', { alt: ['miel'] }], ['manzana', 0.5, 'ud', { note: 'o pera' }], ['ajo', 3, 'diente'], ['cebolleta', 2, 'ud'], ['cebolla', 0.5, 'ud'], ['sesamo', 1, 'cda'], ['aceite', 1, 'cda'], ['arroz', 300, 'g'], ['lechuga', 0.5, 'ud', { opt: true, note: 'para envolver' }], ['pimienta']],
  steps: [['Corta la carne en tiras muy finas; es más fácil si la congelas media hora antes.'], ['Mezcla la soja, el azúcar, la manzana rallada, el ajo machacado, la cebolleta picada, el sésamo y pimienta, y marina la carne con la cebolla en tiras.', 30], ['Cuece el arroz.', 18], ['Saltea la carne en una sartén muy caliente con poco aceite, en tandas, hasta que se caramelice.', 6], ['Sirve con arroz y hojas de lechuga para envolver.']],
  tip: 'La manzana o la pera rallada no solo endulza: sus enzimas ablandan la carne.', tools: ['Sartén', 'Cazo', 'Bol'] });

r({ id: 'pajeon', name: 'Pajeon de cebolleta', short: 'Pajeon', country: 'kr',
  desc: 'Torta crujiente de cebolletas enteras, con salsa de soja y vinagre para mojar.',
  type: 'cena-rapida', meals: ['cena', 'merienda'], time: [10, 10], diff: 1, serves: 2, tags: [],
  ings: [['harina', 150, 'g'], ['huevo', 1, 'ud'], ['cebolleta', 4, 'ud'], ['gambas', 100, 'g', { opt: true }], ['salsa-soja', 2, 'cda'], ['vinagre', 1, 'cda'], ['sesamo', 1, 'cdta', { opt: true }], ['guindilla', null, null, { opt: true }], ['aceite', 3, 'cda'], ['sal', 1, 'pizca']],
  steps: [['Mezcla la harina con el huevo, la sal y 200 ml de agua muy fría hasta tener una masa fluida.'], ['Corta las cebolletas en trozos de 6 cm; las gruesas, también a lo largo.'], ['Calienta bien el aceite en una sartén grande, coloca las cebolletas y las gambas y vierte la masa por encima para cubrirlas.'], ['Cocina a fuego medio hasta que la base esté dorada y crujiente; dale la vuelta y aplasta con la espátula.', 8], ['Corta en porciones y sirve con la soja mezclada con el vinagre, el sésamo y la guindilla.']],
  tip: 'El agua muy fría, incluso con un cubito, la hace más crujiente. En Corea es costumbre comerla los días de lluvia.', tools: ['Sartén grande', 'Bol'] });

// ---------------------------------------------------------------- Brasil
r({ id: 'feijoada', name: 'Feijoada', country: 'br',
  desc: 'Guiso de frijoles negros con cerdo, chorizo y bacon, con arroz, berza y naranja.',
  type: 'legumbres', meals: ['comida'], time: [15, 60], diff: 2, serves: 6, tags: ['cuchara', 'tupper'],
  ings: [['alubias-negras', 800, 'g'], ['cerdo-tacos', 300, 'g', { note: 'mejor costilla o panceta' }], ['chorizo', 150, 'g', { note: 'o linguiça' }], ['bacon', 100, 'g'], ['cebolla', 1, 'ud'], ['ajo', 4, 'diente'], ['laurel', 2, 'hoja'], ['naranja', 2, 'ud', { note: 'en gajos, para servir' }], ['arroz', 300, 'g'], ['col', 200, 'g', { opt: true, note: 'berza, salteada con ajo' }], ['aceite', 2, 'cda'], ['sal'], ['pimienta']],
  steps: [['Dora en la olla el bacon, el cerdo y el chorizo en trozos con el aceite, y resérvalos.', 10], ['En la misma grasa sofríe la cebolla y el ajo picados.', 6], ['Añade los frijoles con su caldo, las carnes, el laurel y 500 ml de agua, y cuece a fuego suave hasta que el cerdo esté tierno; aplasta un cazo de frijoles para espesar.', 45], ['Mientras, cuece el arroz y saltea la berza en tiras con ajo.', 18], ['Sirve con el arroz, la berza y gajos de naranja.']],
  tip: 'La naranja no es decoración: su acidez aligera un plato tan contundente. En Brasil se acompaña con farofa, harina de mandioca tostada.', tools: ['Olla', 'Cazo', 'Sartén'] });

r({ id: 'moqueca', name: 'Moqueca de pescado', short: 'Moqueca', country: 'br',
  desc: 'Pescado guisado en leche de coco con tomate, pimientos, lima y cilantro.',
  type: 'pescado', meals: ['comida', 'cena'], time: [20, 20], diff: 1, serves: 4, tags: [],
  ings: [['pescado-blanco', 600, 'g', { note: 'firme, en rodajas' }], ['lima', 2, 'ud', { alt: ['limon'] }], ['ajo', 3, 'diente'], ['cebolla', 1, 'ud'], ['tomate', 3, 'ud'], ['pimiento', 2, 'ud', { note: 'rojo y verde' }], ['leche-coco', 1, 'lata'], ['cilantro', null, null, { note: 'fresco' }], ['pimenton', 1, 'cdta', { note: 'para dar color' }], ['guindilla', null, null, { opt: true }], ['aceite', 2, 'cda'], ['arroz', 300, 'g'], ['sal']],
  steps: [['Marina el pescado con el zumo de las limas, el ajo machacado y sal mientras preparas lo demás.', 15], ['Pon a cocer el arroz.', 18], ['En una cazuela ancha pon el aceite con el pimentón y haz capas: la mitad de la cebolla, el tomate y el pimiento en rodajas, el pescado y el resto de las verduras.'], ['Vierte la leche de coco, añade la mitad del cilantro, tapa y cuece a fuego medio sin remover, moviendo la cazuela.', 15], ['Termina con el resto del cilantro y sirve con el arroz.']],
  tip: 'La moqueca bahiana lleva aceite de dendê, de palma roja, que le da color y sabor; la capixaba, de Espírito Santo, se hace sin él y sin leche de coco.', tools: ['Cazuela ancha con tapa', 'Cazo'] });

r({ id: 'brigadeiros', name: 'Brigadeiros', country: 'br',
  desc: 'Bombones de leche condensada y cacao rebozados en chocolate, el dulce de los cumpleaños brasileños.',
  type: 'postre', meals: ['merienda'], time: [20, 70], diff: 1, serves: 6, tags: [],
  ings: [['leche-condensada', 395, 'g', { note: 'una lata' }], ['chocolate', 60, 'g', { note: 'cacao puro en polvo y chocolate rallado para rebozar' }], ['mantequilla', 15, 'g']],
  steps: [['Pon en un cazo la leche condensada, 2 cucharadas de cacao y la mantequilla, y cocina a fuego medio-bajo sin dejar de remover.'], ['Está lista cuando, al inclinar el cazo, la masa se despega del fondo en bloque.', 10], ['Pásala a un plato untado con mantequilla y deja que se enfríe del todo.', 60], ['Con las manos untadas de mantequilla forma bolitas y rebózalas en chocolate rallado.']],
  tip: 'Si no cueces lo suficiente no se pueden bolear; si te pasas, quedan duros. Salen unas 20 bolitas.', tools: ['Cazo antiadherente', 'Espátula'] });

// ---------------------------------------------------------------- Chile
r({ id: 'pastel-choclo', name: 'Pastel de choclo', country: 'cl',
  desc: 'Pino de carne con huevo, aceitunas y pasas bajo una capa de maíz con albahaca, gratinada con azúcar.',
  type: 'carne', meals: ['comida'], time: [25, 55], diff: 2, serves: 4, tags: ['horno', 'tupper'],
  ings: [['maiz', 4, 'lata', { note: 'o 6 choclos desgranados' }], ['leche', 150, 'ml'], ['albahaca', 10, 'g'], ['mantequilla', 20, 'g'], ['carne-picada', 400, 'g'], ['cebolla', 2, 'ud'], ['comino', 1, 'cdta'], ['pimenton', 1, 'cdta'], ['pechuga-pollo', 200, 'g', { opt: true, note: 'cocida' }], ['huevo', 2, 'ud', { note: 'duros' }], ['aceitunas', 40, 'g', { note: 'negras' }], ['pasas', 30, 'g'], ['azucar', 1, 'cda'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Pino: sofríe la cebolla picada en el aceite, añade la carne, el comino, el pimentón y sal, y cocina hasta que se seque. Cuece también los huevos.', 15], ['Tritura el maíz con la leche y la albahaca y cuécelo en un cazo con la mantequilla y sal, removiendo, hasta que espese como un puré.', 10], ['En una fuente de horno reparte el pino, el pollo en trozos, el huevo en rodajas, las aceitunas y las pasas.'], ['Cubre con la pasta de maíz, espolvorea el azúcar y hornea a 200 °C hasta que esté dorado.', 30]],
  tip: 'El azúcar por encima se carameliza en el horno: ese contraste dulce y salado es lo típico. En Chile se hace en fuentes de barro.', tools: ['Horno', 'Sartén', 'Cazo', 'Batidora'] });

r({ id: 'porotos-granados', name: 'Porotos granados', country: 'cl',
  desc: 'Guiso de alubias con calabaza y maíz que se deshacen y lo espesan, con albahaca.',
  type: 'legumbres', meals: ['comida'], time: [10, 35], diff: 1, serves: 4, tags: ['cuchara', 'tupper'],
  ings: [['alubias', 500, 'g', { note: 'blancas cocidas o porotos frescos' }], ['calabaza', 400, 'g'], ['maiz', 2, 'lata'], ['cebolla', 1, 'ud'], ['ajo', 2, 'diente'], ['pimenton', 1, 'cdta'], ['albahaca', 15, 'g'], ['caldo', 1, 'pastilla'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Sofríe la cebolla y el ajo picados en el aceite y añade el pimentón.', 6], ['Añade la calabaza en dados, la pastilla y 600 ml de agua, y cuece hasta que la calabaza empiece a deshacerse.', 15], ['Tritura la mitad del maíz con un poco de caldo y añádelo con el resto del maíz y las alubias.'], ['Cuece removiendo hasta que espese y termina con albahaca picada.', 10]],
  tip: 'Es el guiso del verano chileno: la calabaza deshecha y el maíz molido lo espesan sin harina.', tools: ['Cazuela', 'Batidora'] });

r({ id: 'cazuela-ave', name: 'Cazuela de ave', country: 'cl',
  desc: 'Caldo con una presa de pollo, patata, calabaza y maíz en cada plato: sopa y segundo a la vez.',
  type: 'sopa', meals: ['comida'], time: [15, 60], diff: 1, serves: 4, tags: ['cuchara'],
  ings: [['pollo-cuartos', 800, 'g'], ['patata', 4, 'ud', { note: 'pequeñas' }], ['calabaza', 400, 'g'], ['maiz', 1, 'lata', { note: 'o 2 mazorcas en rodajas' }], ['arroz', 60, 'g'], ['zanahoria', 1, 'ud'], ['cebolla', 1, 'ud'], ['ajo', 2, 'diente'], ['pimiento', 0.5, 'ud', { opt: true }], ['oregano', 1, 'cdta'], ['cilantro', null, null, { alt: ['perejil'], note: 'fresco' }], ['caldo', 1, 'pastilla'], ['sal']],
  steps: [['Pon el pollo en una olla con 2 litros de agua, la cebolla, el ajo, la zanahoria, el pimiento, el orégano y la pastilla, y cuece quitando la espuma.', 30], ['Añade las patatas peladas enteras y la calabaza en trozos grandes.', 15], ['Añade el arroz y el maíz y cuece hasta que el arroz esté hecho.', 15], ['Sirve en platos hondos con una pieza de cada cosa y caldo, con cilantro picado por encima.']],
  tip: 'Cada plato lleva su presa de pollo, su patata y su trozo de calabaza: por eso se sirve en platos hondos y grandes.', tools: ['Olla grande'] });

// ---------------------------------------------------------------- Ecuador
r({ id: 'locro-papa', name: 'Locro de papa', country: 'ec',
  desc: 'Sopa cremosa de patata con queso fundido, comino y aguacate.',
  type: 'sopa', meals: ['comida', 'cena'], time: [10, 35], diff: 1, serves: 4, tags: ['cuchara'],
  ings: [['patata', 1000, 'g', { note: 'mejor la mitad harinosa' }], ['cebolla', 1, 'ud'], ['ajo', 2, 'diente'], ['comino', 1, 'cdta'], ['colorante', 1, 'pizca', { note: 'o achiote' }], ['leche', 250, 'ml'], ['queso-tierno', 150, 'g', { note: 'o queso fresco' }], ['aguacate', 1, 'ud'], ['cilantro', null, null, { note: 'fresco' }], ['mantequilla', 20, 'g', { alt: ['aceite'] }], ['sal']],
  steps: [['Sofríe en la mantequilla la cebolla y el ajo picados con el comino y el colorante.', 6], ['Añade las patatas peladas en trozos irregulares y 1,2 litros de agua con sal, y cuece hasta que estén muy tiernas.', 25], ['Aplasta parte de las patatas con un tenedor para espesar.'], ['Baja el fuego, añade la leche y el queso en dados y deja que se ablande sin que hierva.', 5], ['Sirve con aguacate en láminas y cilantro picado.']],
  tip: 'Los trozos irregulares no son un descuido: los pequeños se deshacen y espesan, y los grandes quedan enteros.', tools: ['Olla'] });

r({ id: 'seco-pollo', name: 'Seco de pollo', country: 'ec',
  desc: 'Pollo guisado en una salsa de tomate, pimiento, naranja y cilantro, con arroz y maduro frito.',
  type: 'carne', meals: ['comida'], time: [15, 50], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['pollo-cuartos', 1000, 'g'], ['cebolla', 1, 'ud', { note: 'morada' }], ['pimiento', 1, 'ud'], ['tomate', 3, 'ud'], ['ajo', 4, 'diente'], ['naranja', 2, 'ud', { note: 'el zumo' }], ['cilantro', null, null, { note: 'fresco' }], ['comino', 1, 'cdta'], ['colorante', 1, 'pizca', { note: 'o achiote' }], ['caldo', 1, 'pastilla'], ['aceite', 2, 'cda'], ['arroz', 300, 'g'], ['platano-macho', 1, 'ud', { opt: true, note: 'maduro, frito' }], ['sal'], ['pimienta']],
  steps: [['Adoba el pollo con el ajo machacado, el comino, sal y pimienta.'], ['Tritura la cebolla, el pimiento, los tomates y la mitad del cilantro hasta tener una salsa.'], ['Dora el pollo en el aceite con el colorante. Añade la salsa, el zumo de naranja, la pastilla y un vaso de agua.', 8], ['Cuece tapado a fuego suave hasta que el pollo esté tierno y la salsa espesa.', 40], ['Termina con cilantro y sirve con arroz y plátano maduro frito.']],
  tip: 'En Ecuador se le da acidez con naranjilla y muchas familias lo cuecen con cerveza en lugar de agua.', tools: ['Cazuela', 'Batidora'] });

r({ id: 'ceviche-camaron', name: 'Ceviche de camarón ecuatoriano', short: 'Ceviche de camarón', country: 'ec',
  desc: 'Gambas cocidas en un caldo frío de lima, naranja, tomate, cebolla morada y cilantro.',
  type: 'pescado', meals: ['comida', 'cena'], time: [15, 16], diff: 1, serves: 4, tags: ['fria'],
  ings: [['gambas', 400, 'g', { note: 'peladas' }], ['lima', 4, 'ud', { alt: ['limon'] }], ['naranja', 2, 'ud'], ['tomate', 2, 'ud'], ['cebolla', 1, 'ud', { note: 'morada' }], ['cilantro', null, null, { note: 'fresco' }], ['tomate-frito', 2, 'cda', { opt: true, note: 'o kétchup' }], ['aceite', 1, 'cda'], ['platano-macho', 1, 'ud', { opt: true, note: 'en chips fritos' }], ['sal']],
  steps: [['Corta la cebolla en pluma fina, sálala y lávala con agua para quitarle el picor.'], ['Cuece las gambas en agua hirviendo con sal y pásalas a agua con hielo. Guarda un poco del agua de cocción.', 1], ['Mezcla el zumo de las limas y las naranjas con el tomate frito, el aceite, sal y un chorrito del agua de cocción ya fría.'], ['Añade las gambas, la cebolla, el tomate picado y el cilantro, y deja en la nevera.', 15], ['Sirve frío en cuencos, con su caldo y chips de plátano o palomitas.']],
  tip: 'A diferencia del peruano, el ceviche ecuatoriano se hace con marisco cocido y lleva mucho caldo: se come con cuchara.', tools: ['Cazo', 'Bol'] });

// ---------------------------------------------------------------- República Dominicana
r({ id: 'habichuelas-guisadas', name: 'Habichuelas guisadas', country: 'do',
  desc: 'Alubias rojas guisadas con calabaza, sofrito y cilantro, para comer con arroz blanco.',
  type: 'legumbres', meals: ['comida'], time: [10, 35], diff: 1, serves: 4, tags: ['cuchara', 'tupper'],
  ings: [['alubias-rojas', 800, 'g'], ['calabaza', 250, 'g'], ['cebolla', 1, 'ud'], ['pimiento', 1, 'ud'], ['ajo', 3, 'diente'], ['cilantro', null, null, { note: 'fresco' }], ['oregano', 1, 'cdta'], ['tomate-frito', 2, 'cda', { note: 'o pasta de tomate' }], ['caldo', 1, 'pastilla'], ['aceite', 2, 'cda'], ['arroz', 300, 'g', { opt: true, note: 'blanco, para acompañar' }], ['sal']],
  steps: [['Sofríe la cebolla, el pimiento, el ajo y la mitad del cilantro picados en el aceite, con el orégano.', 6], ['Añade el tomate y la calabaza en dados pequeños y rehoga.', 2], ['Incorpora las habichuelas con su caldo, la pastilla y 400 ml de agua, y cuece hasta que la calabaza se deshaga y espese.', 25], ['Termina con el resto del cilantro y sirve con arroz blanco.']],
  tip: 'Arroz, habichuelas y carne forman «la bandera», el almuerzo de cada día en la República Dominicana.', tools: ['Cazuela'] });

r({ id: 'pollo-guisado', name: 'Pollo guisado dominicano', short: 'Pollo guisado', country: 'do',
  desc: 'Pollo adobado con lima y orégano, dorado en azúcar caramelizada y guisado con sofrito.',
  type: 'carne', meals: ['comida'], time: [15, 80], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['pollo-cuartos', 1000, 'g'], ['lima', 1, 'ud', { alt: ['limon', 'naranja'] }], ['ajo', 4, 'diente'], ['oregano', 1, 'cdta'], ['azucar', 1, 'cda'], ['cebolla', 1, 'ud'], ['pimiento', 1, 'ud'], ['tomate-frito', 3, 'cda'], ['aceitunas', 50, 'g', { opt: true }], ['cilantro', null, null, { note: 'fresco' }], ['aceite', 2, 'cda'], ['arroz', 300, 'g', { opt: true, note: 'blanco, para acompañar' }], ['sal'], ['pimienta']],
  steps: [['Lava el pollo con el zumo de lima y adóbalo con el ajo machacado, el orégano, sal, pimienta y la mitad del cilantro.', 30], ['Calienta el aceite con el azúcar hasta que tome color de caramelo oscuro, sin quemarse, y dora el pollo dándole vueltas.', 8], ['Añade la cebolla y el pimiento en tiras, el tomate y medio vaso de agua; tapa y cuece a fuego suave.', 35], ['Añade las aceitunas y el resto del cilantro y deja reducir la salsa.', 5]],
  tip: 'Dorar el pollo en azúcar caramelizada es el truco dominicano: le da color y un fondo tostado sin dejarlo dulce.', tools: ['Cazuela con tapa'] });

r({ id: 'mangu', name: 'Mangú con los tres golpes', short: 'Mangú', country: 'do',
  desc: 'Puré de plátano verde con cebolla encurtida, acompañado de huevo, queso y chorizo fritos.',
  type: 'desayuno', meals: ['desayuno', 'comida', 'cena'], time: [10, 25], diff: 1, serves: 3, tags: [],
  ings: [['platano-macho', 3, 'ud', { note: 'verdes' }], ['mantequilla', 30, 'g'], ['cebolla', 1, 'ud', { note: 'morada' }], ['vinagre', 2, 'cda'], ['aceite', 3, 'cda'], ['huevo', 3, 'ud', { opt: true }], ['queso-tierno', 150, 'g', { opt: true, note: 'para freír' }], ['chorizo', 100, 'g', { opt: true, note: 'o salami' }], ['sal']],
  steps: [['Pela los plátanos, córtalos en trozos y cuécelos en agua con sal hasta que estén muy tiernos.', 20], ['Mientras, saltea la cebolla en aros con 1 cucharada de aceite, añade el vinagre y una pizca de sal y deja que se ablande.', 5], ['Escurre los plátanos y aplástalos con la mantequilla y un chorrito de agua fría hasta tener un puré suave.'], ['Para los tres golpes, fríe en el resto del aceite el chorizo en rodajas, el queso en lonchas gruesas y los huevos.', 8], ['Sirve el mangú con la cebolla por encima y los tres golpes al lado.']],
  tip: 'El agua fría al machacar lo deja más suave y cremoso. Es el desayuno dominicano por excelencia.', tools: ['Cazuela', 'Sartén', 'Pasapurés o tenedor'] });

// ---------------------------------------------------------------- Turquía
r({ id: 'menemen', name: 'Menemen', country: 'tr',
  desc: 'Huevos cremosos con tomate y pimiento verde, servidos en la sartén con pan para mojar.',
  type: 'huevos', meals: ['desayuno', 'cena'], time: [5, 13], diff: 1, serves: 2, tags: [],
  ings: [['huevo', 4, 'ud'], ['tomate', 3, 'ud', { note: 'maduros' }], ['pimiento', 2, 'ud', { note: 'verde italiano' }], ['cebolla', 0.5, 'ud', { opt: true }], ['mantequilla', 15, 'g', { alt: ['aceite'] }], ['pimenton', 1, 'cdta', { note: 'o escamas de guindilla' }], ['pan', 4, 'rebanada', { opt: true }], ['sal'], ['pimienta']],
  steps: [['Sofríe en la mantequilla el pimiento picado (y la cebolla, si la usas) hasta que esté tierno.', 5], ['Añade el tomate pelado y picado y cuece hasta que se evapore casi todo su jugo.', 6], ['Echa los huevos, sal y pimienta y remueve con suavidad, solo unas vueltas: deben quedar cremosos.', 2], ['Espolvorea el pimentón y sirve en la misma sartén con pan.']],
  tip: 'Con cebolla o sin cebolla es un debate nacional en Turquía. Se moja el pan directamente en la sartén.', tools: ['Sartén'] });

r({ id: 'sopa-lentejas-rojas', name: 'Sopa turca de lentejas rojas', short: 'Sopa de lentejas rojas', country: 'tr',
  desc: 'Crema de lentejas rojas, zanahoria y patata con mantequilla al pimentón y limón.',
  type: 'sopa', meals: ['comida', 'cena'], time: [10, 30], diff: 1, serves: 4, tags: ['cuchara', 'tupper'],
  ings: [['lentejas-rojas', 200, 'g'], ['cebolla', 1, 'ud'], ['zanahoria', 1, 'ud'], ['patata', 1, 'ud'], ['tomate-frito', 1, 'cda', { note: 'o pasta de tomate' }], ['mantequilla', 30, 'g'], ['comino', 1, 'cdta'], ['pimenton', 1, 'cdta'], ['hierbabuena', null, null, { opt: true, note: 'seca' }], ['caldo', 1, 'pastilla'], ['limon', 1, 'ud'], ['sal']],
  steps: [['Sofríe en la mitad de la mantequilla la cebolla picada; luego la zanahoria y la patata en dados y el tomate.', 6], ['Añade las lentejas lavadas, el comino, la pastilla y 1,2 litros de agua, y cuece hasta que todo se deshaga.', 25], ['Tritura hasta que quede muy fina; si está espesa, añade agua.'], ['Derrite el resto de la mantequilla con el pimentón y la hierbabuena y viértela por encima al servir, con gajos de limón.', 1]],
  tip: 'En Turquía es la sopa de cada día, hasta en el desayuno. El limón exprimido al final es imprescindible.', tools: ['Olla', 'Batidora'] });

r({ id: 'kofte', name: 'Köfte a la plancha', short: 'Köfte', country: 'tr',
  desc: 'Rulos de carne picada con cebolla, perejil y comino, con yogur, tomate y pan de pita.',
  type: 'carne', meals: ['comida', 'cena'], time: [20, 28], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['carne-picada', 500, 'g'], ['cebolla', 1, 'ud'], ['ajo', 2, 'diente'], ['perejil', 15, 'g'], ['comino', 1, 'cdta'], ['pimenton', 1, 'cdta'], ['pan-rallado', 40, 'g'], ['huevo', 1, 'ud', { opt: true }], ['yogur', 2, 'ud', { note: 'griego, para acompañar' }], ['tomate', 2, 'ud', { opt: true }], ['pan-pita', 4, 'ud', { opt: true }], ['aceite', 1, 'cda'], ['sal'], ['pimienta']],
  steps: [['Ralla la cebolla y escúrrela bien apretando con las manos.'], ['Amasa la carne con la cebolla, el ajo y el perejil picados, el comino, el pimentón, el pan rallado, el huevo, sal y pimienta hasta que quede pegajosa, y deja reposar en la nevera.', 20], ['Forma rulos alargados de 1,5 cm de grosor.'], ['Ásalos en una plancha muy caliente untada de aceite, 3 o 4 minutos por lado.', 8], ['Sirve con yogur con un poco de ajo, tomate y pan de pita.']],
  tip: 'Amasar bien es lo que hace que no se rompan en la plancha: la carne tiene que quedar pegajosa.', tools: ['Plancha o sartén', 'Rallador', 'Bol'] });

// ---------------------------------------------------------------- Líbano
r({ id: 'tabule', name: 'Tabulé libanés', short: 'Tabulé', country: 'lb',
  desc: 'Ensalada de perejil y hierbabuena muy picados con tomate, cebolleta, limón y un poco de cereal.',
  type: 'ensalada', meals: ['comida', 'cena'], time: [25, 0], diff: 1, serves: 4, tags: ['fria'],
  ings: [['perejil', 2, 'ud', { note: 'dos manojos grandes' }], ['hierbabuena', 15, 'g'], ['tomate', 3, 'ud'], ['cebolleta', 2, 'ud'], ['cuscus', 40, 'g', { note: 'o bulgur fino' }], ['limon', 2, 'ud'], ['aceite', 4, 'cda'], ['lechuga', 0.5, 'ud', { opt: true, note: 'hojas para servir' }], ['sal'], ['pimienta']],
  steps: [['Hidrata el cuscús con el zumo de un limón y 2 cucharadas de agua.', 10], ['Lava y seca muy bien el perejil y la hierbabuena, quita los tallos gruesos y pícalos muy finos con un cuchillo afilado, no con picadora.'], ['Pica el tomate en dados pequeños y la cebolleta muy fina.'], ['Mezcla todo con el resto del limón, el aceite, sal y pimienta justo antes de servir.']],
  tip: 'El tabulé libanés es una ensalada de perejil con un poco de cereal, no al revés. Se come recogido con hojas de lechuga.', tools: ['Cuchillo afilado', 'Bol'] });

r({ id: 'fattoush', name: 'Fattoush', country: 'lb',
  desc: 'Ensalada de verduras y hierbas con pan de pita tostado y aliño de limón.',
  type: 'ensalada', meals: ['comida', 'cena'], time: [15, 8], diff: 1, serves: 3, tags: ['aprovechamiento', 'fria'],
  ings: [['lechuga', 1, 'ud'], ['tomate', 2, 'ud'], ['pepino', 1, 'ud'], ['cebolleta', 2, 'ud'], ['pimiento', 0.5, 'ud', { opt: true, note: 'verde' }], ['perejil', 15, 'g'], ['hierbabuena', 10, 'g'], ['pan-pita', 2, 'ud'], ['limon', 1, 'ud'], ['ajo', 1, 'diente'], ['aceite', 5, 'cda'], ['sal']],
  steps: [['Corta el pan de pita en trozos, úntalo con 1 cucharada de aceite y tuéstalo en el horno a 200 °C o en la sartén hasta que esté crujiente.', 8], ['Trocea la lechuga, el tomate, el pepino, la cebolleta y el pimiento, y pica las hierbas.'], ['Aliño: mezcla el zumo de limón con el ajo machacado, el resto del aceite y sal.'], ['Justo antes de servir, mezcla las verduras con el aliño y el pan tostado.']],
  tip: 'Nació para aprovechar el pan de pita del día anterior. Si encuentras zumaque, espolvoréalo: es el toque ácido y rojizo original.', tools: ['Horno o sartén', 'Bol grande'] });

r({ id: 'baba-ganoush', name: 'Baba ganoush', country: 'lb',
  desc: 'Crema ahumada de berenjena asada con tahini, limón y ajo, para mojar pan de pita.',
  type: 'snack', meals: ['comida', 'cena'], time: [10, 35], diff: 1, serves: 4, tags: [],
  ings: [['berenjena', 2, 'ud'], ['tahini', 2, 'cda'], ['limon', 1, 'ud'], ['ajo', 1, 'diente'], ['comino', 1, 'pizca', { opt: true }], ['aceite', 2, 'cda'], ['perejil', null, null, { opt: true }], ['pan-pita', 3, 'ud', { opt: true, note: 'para mojar' }], ['sal']],
  steps: [['Asa las berenjenas enteras sobre la llama del fuego o bajo el gratinador, girándolas, hasta que la piel esté negra y la carne muy blanda.', 25], ['Déjalas templar en un colador, pélalas y deja que escurra el líquido amargo.', 10], ['Machaca la pulpa con un tenedor, sin batidora para que tenga textura, y mézclala con el tahini, el zumo de limón, el ajo machacado y sal.'], ['Sirve con un hilo de aceite, perejil y pan de pita.']],
  tip: 'El sabor ahumado viene de quemar la piel: asada en el horno queda más suave, pero también está rica.', tools: ['Fuego de gas o grill', 'Colador', 'Bol'] });

// ---------------------------------------------------------------- México
r({ id: 'tinga-pollo', name: 'Tinga de pollo', country: 'mx',
  desc: 'Pollo desmenuzado en salsa de tomate ahumada con cebolla, sobre tortillas tostadas.',
  type: 'carne', meals: ['comida', 'cena'], time: [15, 40], diff: 1, serves: 4, tags: ['tupper'],
  ings: [['pechuga-pollo', 500, 'g'], ['cebolla', 2, 'ud'], ['tomate', 4, 'ud', { alt: ['tomate-triturado'] }], ['ajo', 2, 'diente'], ['pimenton', 2, 'cdta', { note: 'ahumado, o 2 chiles chipotles en adobo' }], ['guindilla', null, null, { opt: true }], ['oregano', 1, 'cdta'], ['laurel', 1, 'hoja'], ['tortillas', 8, 'ud', { note: 'mejor de maíz' }], ['aguacate', 1, 'ud', { opt: true }], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Cuece la pechuga con media cebolla, un ajo, el laurel y sal. Desmenúzala y guarda un vaso del caldo.', 20], ['Tritura los tomates con el otro ajo, el pimentón, la guindilla y un poco de caldo.'], ['Sofríe el resto de la cebolla en tiras finas en el aceite hasta que esté transparente.', 6], ['Añade la salsa y el orégano, cuece 5 minutos, incorpora el pollo y deja que se impregne.', 10], ['Sirve sobre tortillas tostadas o en tacos, con aguacate.']],
  tip: 'Es típica de Puebla. El ahumado auténtico lo dan los chiles chipotles en adobo: vienen en lata y, pasados a un tarro, duran semanas en la nevera.', tools: ['Cazuela', 'Batidora', 'Sartén'] });

r({ id: 'guacamole', name: 'Guacamole', country: 'mx',
  desc: 'Aguacate machacado con lima, cebolla, cilantro y guindilla, con tortillas tostadas.',
  type: 'snack', meals: ['comida', 'cena', 'merienda'], time: [10, 0], diff: 1, serves: 4, tags: [],
  ings: [['aguacate', 2, 'ud', { note: 'maduros' }], ['lima', 1, 'ud', { alt: ['limon'] }], ['cebolla', 0.25, 'ud', { note: 'blanca' }], ['cilantro', null, null, { note: 'fresco' }], ['guindilla', null, null, { note: 'o un chile serrano' }], ['tomate', 1, 'ud', { opt: true }], ['tortillas', 4, 'ud', { opt: true, note: 'tostadas en triángulos' }], ['sal']],
  steps: [['Machaca en un mortero la cebolla, el cilantro y la guindilla picados con una pizca de sal hasta formar una pasta.'], ['Añade la pulpa de los aguacates y aplasta con un tenedor, dejando tropezones.'], ['Añade el zumo de lima, el tomate picado sin semillas y sal al gusto.'], ['Sirve enseguida con tortillas tostadas.']],
  tip: 'Cubre con film pegado a la superficie para que no se oscurezca. En México se machaca en molcajete, un mortero de piedra volcánica.', tools: ['Mortero o bol', 'Tenedor'] });

r({ id: 'huevos-rancheros', name: 'Huevos rancheros', country: 'mx',
  desc: 'Huevos fritos sobre tortillas, bañados en salsa de tomate asado y guindilla.',
  type: 'huevos', meals: ['desayuno', 'comida', 'cena'], time: [10, 19], diff: 1, serves: 2, tags: [],
  ings: [['huevo', 4, 'ud'], ['tortillas', 4, 'ud', { note: 'mejor de maíz' }], ['tomate', 3, 'ud'], ['cebolla', 0.5, 'ud'], ['ajo', 1, 'diente'], ['guindilla', null, null, { note: 'o chile serrano' }], ['alubias-negras', 200, 'g', { opt: true, note: 'refritas, para acompañar' }], ['aguacate', 1, 'ud', { opt: true }], ['cilantro', null, null, { opt: true }], ['aceite', 3, 'cda'], ['sal']],
  steps: [['Salsa ranchera: asa los tomates, el ajo y la guindilla en una sartén sin aceite hasta que se tuesten, y tritúralos con la cebolla y sal.', 8], ['Fríe la salsa en 1 cucharada de aceite hasta que cambie de color.', 5], ['Pasa las tortillas unos segundos por aceite caliente para ablandarlas y ponlas en los platos.', 2], ['Fríe los huevos y colócalos sobre las tortillas.', 4], ['Cubre con la salsa caliente y acompaña con frijoles, aguacate y cilantro.']],
  tip: 'Si los sirves con una salsa roja y otra verde, separadas por los frijoles, se llaman huevos divorciados.', tools: ['Sartén', 'Batidora'] });

export const WORLD = W;

// Contenido maestro oficial de los 7 períodos del Ciclo Anual (spec §3, íntegro)
// + asociación de cada período con su planeta y su día de la semana.

export const PLANETS = [
  { number: 1, planet: 'Sol', symbol: '☉', weekday: 'Domingo' },
  { number: 2, planet: 'Luna', symbol: '☽', weekday: 'Lunes' },
  { number: 3, planet: 'Marte', symbol: '♂', weekday: 'Martes' },
  { number: 4, planet: 'Mercurio', symbol: '☿', weekday: 'Miércoles' },
  { number: 5, planet: 'Júpiter', symbol: '♃', weekday: 'Jueves' },
  { number: 6, planet: 'Venus', symbol: '♀', weekday: 'Viernes' },
  { number: 7, planet: 'Saturno', symbol: '♄', weekday: 'Sábado' },
];

export const BOOK_AFFILIATE_URL =
  'https://www.buscalibre.com.co/libro-el-dominio-del-destino-con-los-ciclos-de-la-vida/9788476270950/p/3008827?afiliado=5e80abc308849daa8b29';

export const ANNUAL_PERIODS_CONTENT = {
  1: {
    periodNumber: 1,
    title: 'Primer Período: Expansión, Prestigio y Nuevos Impulsos',
    subtitle: 'Momento de proyección personal, alianzas estratégicas y vitalidad física.',
    keywords: ['Éxito', 'Prosperidad', 'Influencia', 'Crédito', 'Vitalidad'],
    summary:
      'En este período de 52 días debes emplear todo tu poder y habilidad personal para hacer progresar tus intereses apoyándote en personas influyentes. Las vibraciones cósmicas alientan tu fama, reputación, honra e integridad. Es un tiempo para avanzar con precaución, discernimiento y resolución.',
    favorableFor: [
      'Solicitar favores, recomendaciones y apoyo de personas en altos cargos (directivos, jueces, funcionarios, financieros).',
      'Buscar empleo, ascensos o mejorar tu posición social y profesional.',
      'Constituir sociedades mercantiles, hacer inversiones de capital y solicitar préstamos o créditos.',
      'Ventilar pleitos legales y recuperar documentos importantes retenidos por terceros.',
      'Cimentar tu reputación, crédito y popularidad mediante difusión pública.',
    ],
    avoidOrCaution: [
      'No actuar con arrogancia ni descuidar la prudencia al tratar con personas de autoridad.',
      'Evitar decisiones críticas durante los 2 primeros y 2 últimos días del período (días de transición).',
    ],
    healthGuidance:
      'La salud y la vitalidad orgánica están en su mejor momento del año. Si tu energía estaba baja, se restablecerá rápidamente llevando una vida sana, sin excesos, caminando al aire libre, bebiendo agua pura y evitando alimentos muy calientes, crudos o con exceso de féculas. Es el período más propicio del año para iniciar tratamientos médicos o someterse a una intervención quirúrgica.',
    transitionNote:
      'Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes.',
  },
  2: {
    periodNumber: 2,
    title: 'Segundo Período: Cambios Rápidos, Movilidad y Proyectos Cortos',
    subtitle: 'Tiempo ideal para viajes cortos, traslados y actividades dinámicas de ciclo breve.',
    keywords: ['Movilidad', 'Cambios', 'Viajes Cortos', 'Flexibilidad', 'Comercio'],
    summary:
      'Muy diferente al período anterior, estos 52 días favorecen los movimientos rápidos, viajes cortos de importancia inmediata y cambios temporales. Todo lo que emprendas en esta etapa debe ser de naturaleza transitoria: debe empezar y terminar dentro de este mismo período, sin esperar que sea permanente.',
    favorableFor: [
      'Realizar viajes cortos por tierra o mar de importancia inmediata.',
      'Mudanzas temporales de residencia, de puesto de trabajo o pequeñas reformas en el hogar.',
      'Negocios relacionados con transporte, automóviles, fletes, cines, teatros, conferencias y espectáculos.',
      'Actividades comerciales vinculadas a líquidos (agua, leche, aceites, combustibles, químicos, vinos).',
      'Hotelería, restaurantes, cafés, contratación de nuevos empleados/auxiliares y proyectos agrícolas o de siembra.',
    ],
    avoidOrCaution: [
      'NO comprar casa o inmuebles con intención de habitarlos de forma permanente.',
      'NO firmar contratos, pólizas o escrituras que estipulen obligaciones a largo plazo o por varios años.',
      'NO prestar ni pedir dinero prestado, ni iniciar sociedades duraderas.',
      'Evitar especulaciones financieras en bolsa y juegos de azar.',
    ],
    healthGuidance:
      'El organismo puede verse afectado por dolencias leves y pasajeras (dolores de cabeza, trastornos digestivos, afecciones de vista u oídos, catarros o gripes) y estados emocionales pasajeros. Atiende cualquier síntoma de inmediato sin permitir que la mente cavile o se angustie por ellos; mantén una actitud alegre.',
    transitionNote:
      'Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes.',
  },
  3: {
    periodNumber: 3,
    title: 'Tercer Período: Energía Ardiente, Acción y Superación de Obstáculos',
    subtitle: 'Máximo impulso físico, determinación y combatividad que exige prudencia y sensatez.',
    keywords: ['Energía', 'Determinación', 'Ventas', 'Superación', 'Prudencia'],
    summary:
      'Circula por tu organismo una energía ardiente que impulsa a realizar cosas grandes e importantes. Si diriges esta fuerza con prudencia y sensatez, puede ser uno de los mejores períodos del año para vencer obstáculos y lanzar proyectos que exijan gran resistencia y vitalidad. Si malgastas la energía sin juicio, las tareas quedarán inconclusas.',
    favorableFor: [
      'Superar obstáculos que en períodos anteriores bloqueaban tu progreso.',
      'Iniciar negocios o tareas de inmediato que requieran gran energía física, resistencia y perseverancia.',
      'Actividades de ventas, oratoria, conferencias y negociación persuasiva.',
      'Industrias relacionadas con metalurgia, hierro, maquinaria eléctrica y mecánica, ingeniería y construcción.',
      'Enfrentar con firmeza a competidores y rivales comerciales.',
      'Para las mujeres: excelente período para solicitar favores o ayuda comercial a los hombres.',
    ],
    avoidOrCaution: [
      'NO firmar documentos ni contratos legales durante este período.',
      'Evitar conflictos, discusiones y pleitos: no terminarán bien para ninguna de las partes.',
      'Para los hombres: período desfavorable para tratar asuntos delicados o negocios con mujeres.',
    ],
    healthGuidance:
      'Mayor exposición a accidentes repentinos (quemaduras, heridas, caídas, golpes) y cirugías inesperadas. Vigila tu presión arterial (tiende a subir), evita comidas copiosas o excesos en la mesa, mantén la sangre limpia y evita el agotamiento físico desmedido.',
    transitionNote:
      'Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes.',
  },
  4: {
    periodNumber: 4,
    title: 'Cuarto Período: Claridad Mental, Intuición y Cautela ante Engaños',
    subtitle: 'Auge intelectual, creatividad y corazonadas acertadas, bajo alerta de fraudes.',
    keywords: ['Intelecto', 'Intuición', 'Creatividad', 'Análisis', 'Prevención'],
    summary:
      'A diferencia del período físico anterior, ahora las fuerzas cósmicas vigorizan el lado mental, nervioso y psíquico. La mente está fértil, el pensamiento es rápido y las ideas fluyen con facilidad. Es el momento de actuar siguiendo impulsos intuitivos y corazonadas, pero examinando con lupa todo lo que venga del exterior.',
    favorableFor: [
      'Escribir libros, artículos, guiones, informes, planes y proyectos estratégicos.',
      'Estudiar, investigar, adquirir nuevos conocimientos y estimular la agilidad mental.',
      'Poner en práctica de inmediato las ideas e impulsos intuitivos antes de que se disipen.',
      'Tratar con escritores, periodistas, artistas, diseñadores y profesionales de la comunicación.',
    ],
    avoidOrCaution: [
      'ALERTA CRÍTICA: Alto riesgo de engaños, estafas, robos, desfalcos y falsificación de documentos o dinero. Revisa minuciosamente todo lo que leas o escuches.',
      'Desfavorable para contraer matrimonio o contratar personal y auxiliares.',
      'Evitar comprar bienes inmuebles, tierras o empresas comerciales, y evitar regresar de viajes largos.',
    ],
    healthGuidance:
      'El sistema nervioso alcanza su máxima actividad, generando tendencia al nerviosismo, inquietud, desasosiego o trastornos digestivos/cardíacos de origen nervioso. Es indispensable dormir y descansar más horas que en los demás períodos.',
    transitionNote:
      'Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes.',
  },
  5: {
    periodNumber: 5,
    title: 'Quinto Período: Máximo Éxito, Prosperidad y Cosecha Personal',
    subtitle: 'El período más afortunado del año para consolidar el éxito financiero y personal.',
    keywords: ['Abundancia', 'Dinero', 'Éxito', 'Prosperidad', 'Cosecha'],
    summary:
      'Es el mejor período de cada año en lo referente a tus asuntos personales y prosperidad. Los impulsos cósmicos tienden a dar un final feliz y fructífero a todo lo que has venido trabajando. Predomina la benevolencia, sociabilidad, honradez, simpatía y elevación mental.',
    favorableFor: [
      'Cerrar negocios prósperos, realizar ventas importantes y operaciones de compra-venta con lícita especulación.',
      'Realizar cobranzas de deudas pendientes y solicitar préstamos o financiamiento.',
      'Tratar asuntos legales con jueces, abogados y funcionarios, así como relacionarse con comerciantes y personas solventes.',
      'Emprender viajes largos (en contraposición a los viajes cortos del segundo período).',
      'Iniciar o profundizar estudios filosóficos, metafísicos y de desarrollo personal.',
    ],
    avoidOrCaution: [
      'Desfavorable para negocios relacionados con ganadería, productos cárnicos a gran escala y actividades marítimas.',
      'Evitar negocios turbios o poco éticos.',
    ],
    healthGuidance:
      'Período muy favorable para la salud y especialmente propicio para recuperarse de enfermedades crónicas. Los pensamientos positivos y la sugestión mental surten gran efecto. Solo debes evitar excesos en dulces, comidas muy condimentadas y bebidas estimulantes.',
    transitionNote:
      'Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes.',
  },
  6: {
    periodNumber: 6,
    title: 'Sexto Período: Armonía, Recreación, Arte y Cooperación',
    subtitle: 'El período festivo del año: descanso, relaciones sociales e inversiones.',
    keywords: ['Armonía', 'Inversiones', 'Alianzas', 'Bienestar', 'Relaciones'],
    summary:
      'Conocido como el período festivo del año, es excelente para el descanso, las diversiones sanas y el cultivo de las relaciones humanas. Todos los asuntos legítimos continúan prosperando con el impulso del período anterior, favoreciendo especialmente el arte, la estética y las alianzas comerciales.',
    favorableFor: [
      'Tomar vacaciones, descansar, asistir a reuniones sociales y renovar amistades.',
      'Realizar viajes cortos de placer o negocios.',
      'Para los hombres: período muy afortunado para buscar favores, acuerdos comerciales y cooperación de las mujeres.',
      'Realizar transacciones comerciales, inversiones y compra de acciones u obligaciones financieras.',
      'Contratar empleados y auxiliares, y tratar asuntos relacionados con arte, música, moda, joyería y decoración.',
    ],
    avoidOrCaution: [
      'Evitar viajes excesivamente largos (son mejores los cortos).',
      'No caer en excesos de trabajo físico o mental ni en placeres desmedidos.',
    ],
    healthGuidance:
      'Evita los excesos en la alimentación y el desgaste físico. En este período son más sensibles la garganta, la piel, los riñones y los órganos sexuales. Bebe abundante agua, mantén una buena digestión, pasea al aire libre y duerme bien.',
    transitionNote:
      'Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes.',
  },
  7: {
    periodNumber: 7,
    title: 'Séptimo Período: Cierre de Ciclo, Depuración y Reconstrucción',
    subtitle: 'Etapa crítica de evaluación y cautela previa al renacimiento de tu próximo cumpleaños.',
    keywords: ['Control', 'Prudencia', 'Cierre', 'Reconstrucción', 'Reflexión'],
    summary:
      'Es el período crítico y depurativo de cada año, donde lo que estaba débil o mal cimentado tiende a terminar para dar paso a una nueva construcción tras tu cumpleaños. La mente puede inclinarse al pesimismo o al desánimo; por ello, el control emocional y la prudencia son tus mejores aliados. Posterga los grandes lanzamientos para el Período 1.',
    favorableFor: [
      'Consultar con personas mayores, sabias y experimentadas, así como con jueces, árbitros y peritos.',
      'Analizar asuntos legales que requieran deliberación profunda y paciencia.',
      'Trámites de patentes, marcas de fábrica, documentos gubernamentales sobre tierras, minería y agricultura.',
    ],
    avoidOrCaution: [
      'NO empezar negocios nuevos, ni lanzar proyectos, ni realizar inversiones o gastos que no sean estrictamente indispensables.',
      'NO actuar por impulsividad ni dejarse dominar por el pesimismo o la melancolía.',
      'Evitar viajes largos o cortos a menos que sus resultados se materialicen en el siguiente ciclo anual.',
    ],
    healthGuidance:
      'La vitalidad sanguínea tiende a bajar y existe mayor propensión a resfriados, infecciones o afecciones crónicas si hay desánimo. Evita operaciones quirúrgicas y tratamientos médicos nuevos o agresivos, salvo casos de emergencia o terapias continuas cuyos efectos se busquen para el Período 1.',
    transitionNote:
      'Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes.',
  },
};

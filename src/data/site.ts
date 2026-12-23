// Datos centrales del estudio Soluweb. Editables también en vivo desde /panel.
export const SITE = {
  name: 'Soluweb',
  url: 'https://soluweb.com.ar',
  title: 'Soluweb | Diseño Web Personalizado, Soluciones de IA y Automatización para Empresas y Medios',
  description:
    'Estudio de desarrollo web de autor e inteligencia artificial aplicada. Creamos páginas web a medida (cero plantillas), agentes IA, clipeadores y noticias automáticas para medios y streamers, y paneles CRM integrados.',
  email: 'soluweb@gmail.com',
  whatsapp: '543855861884',
  whatsappDisplay: '+54 9 385 586-1884',
  location: 'Tucumán, Argentina · Proyectos en toda Argentina y LATAM',
  social: {
    instagram: 'https://instagram.com/soluweb.ia',
    youtube: 'https://youtube.com/@soluwebia',
    linkedin: 'https://linkedin.com/company/soluweb',
    tiktok: '',
  },
};

export const waLink = (
  text = 'Hola Soluweb! Quiero cotizar un diseño web a medida o solución con IA.',
  phone = SITE.whatsapp
) => `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export const NAV = [
  { label: 'Servicios', href: '/#servicios' },
  { label: 'Cómo funciona', href: '/#demo' },
  { label: 'Resultados', href: '/#casos' },
  { label: 'Proceso', href: '/#proceso' },
  { label: 'FAQ', href: '/#faq' },
];

export type Service = {
  id: string;
  indexCode: string;
  bentoSpan: string;
  title: string;
  short: string;
  needTag: string;
  impactMetric: string;
  description: string;
  bullets: string[];
  image: string;
  featured?: boolean;
};

export const SERVICES: Service[] = [
  {
    id: 'web',
    indexCode: '01 // WEB DE AUTOR',
    bentoSpan: 'lg:col-span-7',
    title: 'Diseño y Desarrollo Web Personalizado',
    short: 'UI/UX de autor · Cero plantillas genéricas · SEO Técnico',
    needTag: 'Diferenciate de los sitios clones hechos con IA',
    impactMetric: 'Carga < 0.6s · Panel CMS + CRM propio',
    description:
      'Diseñamos y programamos sitios web corporativos, landings de alta conversión y plataformas interactivas con dirección de arte única, arquitectura Astro/Next de velocidad extrema y su propio panel de gestión integrado.',
    bullets: [
      'Dirección de arte y UX/UI a medida: nunca usamos plantillas repetidas',
      'Panel propio de edición de contenidos y gestión de leads integrado',
      'SEO técnico avanzado (@graph JSON-LD, Core Web Vitals y llms.txt para buscadores IA)',
      'Microinteracciones e interfaces animadas que elevan el valor percibido de tu marca',
    ],
    image: 'svc-web',
    featured: true,
  },
  {
    id: 'ia',
    indexCode: '02 // IA APLICADA',
    bentoSpan: 'lg:col-span-5',
    title: 'Agentes y Soluciones de IA',
    short: 'Asistentes RAG · Calificación de leads · Atención 24/7',
    needTag: 'Inteligencia artificial entrenada con tu negocio real',
    impactMetric: 'Respuesta en < 2 seg · Multi-canal',
    description:
      'Implementamos agentes conversacionales inteligentes en tu web, WhatsApp e Instagram que entienden audios, consultan tus documentos o catálogo mediante RAG, califican oportunidades y agendan reuniones sin sonar robóticos.',
    bullets: [
      'Asistentes multicanal en Web, WhatsApp Cloud API e Instagram DM',
      'Base de conocimiento RAG con tus servicios, precios y PDFs actualizados',
      'Calificación automática de prospectos y envío directo a tu panel CRM',
      'Copilotos internos para redactar propuestas, resumir reuniones y asistir al equipo',
    ],
    image: 'svc-ia',
    featured: true,
  },
  {
    id: 'crm',
    indexCode: '03 // PANELES & CRM',
    bentoSpan: 'lg:col-span-5',
    title: 'Paneles CRM y Sistemas Web a Medida',
    short: 'Kanban comercial · Gestión web · Sin licencias en USD',
    needTag: 'Todo tu embudo y tu web bajo tu propio control',
    impactMetric: '+42% cierre con seguimiento activo',
    description:
      'Construimos el software interno exacto que tu operación requiere: paneles CRM con pipeline visual, gestores de contenido, tiqueteras, turneros inteligentes y portales privados integrados directamente dentro de tu sitio web.',
    bullets: [
      'CRM propio dentro de tu dominio, sin licencias por usuario',
      'Historial de leads, alertas de seguimiento, notas y plantillas de WhatsApp en 1 clic',
      'Sistemas de reservas, acreditaciones, stock o portales para clientes y socios',
      'Infraestructura propia en la nube sin pagar licencias mensuales por usuario',
    ],
    image: 'svc-crm',
  },
  {
    id: 'medios',
    indexCode: '04 // MEDIA & STREAM TECH',
    bentoSpan: 'lg:col-span-7',
    title: 'Clipeadores y Noticias Automáticas con IA',
    short: 'Para Streamers · Radios en Vivo · Podcasters · Portales',
    needTag: 'Escalá contenido diario en minutos sin saturar edición',
    impactMetric: 'Clips 9:16 + Redacción SEO en piloto automático',
    description:
      'Creamos ecosistemas de IA para medios digitales, radios, canales de streaming y creadores: desde clipeadores automáticos que detectan momentos virales y exportan en 9:16 con subtítulos dinámicos, hasta motores de noticias automáticas con estilo editorial propio.',
    bullets: [
      'Clipeador Automático IA: detecta picos virales del vivo, encuadra al hablante en 9:16 y subtitula',
      'Motor de Noticias Automáticas: transforma cables, RSS o audios de radio en notas SEO completas',
      'Generación automática de placas gráficas y portadas de noticias con tu branding',
      'Publicación multiplataforma programada hacia YouTube Shorts, Reels, TikTok y tu portal',
    ],
    image: 'svc-gestion',
    featured: true,
  },
  {
    id: 'automatizacion',
    indexCode: '05 // FLUJOS & APIS',
    bentoSpan: 'lg:col-span-6',
    title: 'Automatización de Procesos e Integraciones',
    short: 'n8n · Make · Webhooks · Orquestación de sistemas',
    needTag: 'Conectá tus plataformas sin fricción manual',
    impactMetric: '-20 hs/semana en tareas operativas',
    description:
      'Orquestamos tus herramientas con flujos automáticos en n8n, webhooks y APIs privadas para que cada formulario, pago, publicación o mensaje dispare acciones sincronizadas en tiempo real.',
    bullets: [
      'Flujos n8n y Make de alta disponibilidad con manejo de errores',
      'Integración con pasarelas de pago (Mercado Pago, Stripe), Google Workspace y Meta API',
      'Sincronización bidireccional entre web, CRM, formularios y canales de comunicación',
      'Alertas instantáneas y reportes ejecutivos diarios en WhatsApp o Telegram',
    ],
    image: 'svc-automatizacion',
  },
  {
    id: 'identidad',
    indexCode: '06 // BRAND & MOTION UI',
    bentoSpan: 'lg:col-span-6',
    title: 'Diseño UI, Branding Digital & Motion Graphics',
    short: 'Sistemas visuales · Animación Rive · Kits para Canales',
    needTag: 'Estética memorable que impone autoridad desde el primer clic',
    impactMetric: 'Identidad única · Piezas listas para escalar',
    description:
      'Diseñamos la identidad visual y el sistema de movimiento de tu proyecto digital: branding de alto contraste, interfaces interactivas tipo Rive, overlays para streaming y kits gráficos listos para YouTube y redes.',
    bullets: [
      'Sistemas de diseño UI/UX con tipografía editorial y componentes propios',
      'Motion UI interactivo estilo Rive para destacar productos y explicar tecnología',
      'Kits de identidad completos para canales de YouTube, streams, radios y lanzamientos',
      'Creatividades y videos programáticos de respuesta directa para campañas digitales',
    ],
    image: 'svc-integraciones',
  },
];

export const TOOLS = [
  'Astro',
  'Next.js',
  'TypeScript',
  'OpenAI',
  'Claude',
  'Gemini',
  'FFmpeg · Whisper IA',
  'n8n',
  'Firebase',
  'Supabase',
  'Rive Motion',
  'WhatsApp Cloud API',
  'Tailwind CSS',
  'HubSpot · Kommo',
  'Mercado Pago',
];

export const PAINS = [
  {
    beforeBadge: 'Web genérica',
    title: 'Tu sitio web parece una plantilla genérica hecha con IA igual a la de tu competencia',
    fix: 'Diseñamos una web de autor con arquitectura visual propia, carga menor a 0.6s y panel CRM/CMS integrado para editar todo y captar leads sin intermediarios.',
  },
  {
    beforeBadge: 'Medios & Streams',
    title: 'Transmitís horas de vivo o generás noticias todos los días pero perdés horas recortando clips y subiendo notas',
    fix: 'Nuestro Clipeador IA recorta los mejores momentos en 9:16 con subtítulos y el motor de Noticias Automáticas redacta, grafica y publica en tu portal.',
  },
  {
    beforeBadge: 'Leads sueltos',
    title: 'Las consultas llegan por formularios, Instagram o WhatsApp y terminan olvidadas sin seguimiento',
    fix: 'Centralizamos cada lead en un CRM visual dentro de tu web, calificado por IA, con recordatorios y mensajes de WhatsApp en 1 clic.',
  },
  {
    beforeBadge: 'Procesos desconectados',
    title: 'Usás 5 herramientas que no se hablan entre sí y tu equipo pierde tiempo pasando datos a mano',
    fix: 'Conectamos tu web, agentes IA, APIs y flujos en n8n para que la operación corra sola y escalable las 24 horas.',
  },
];

export const INDUSTRIES = [
  {
    name: 'Medios Digitales y Portales de Noticias',
    items: [
      'Redacción automática con línea editorial propia y SEO estructurado',
      'Generación instantánea de placas y banners de portada con tu marca',
      'Curación de fuentes RSS, audios de radio y publicación multiplataforma',
    ],
  },
  {
    name: 'Streamers, Radios en Vivo y Creadores',
    items: [
      'Clipeador automático IA con detección de momentos virales y recorte 9:16',
      'Subtítulos dinámicos, reencuadre inteligente y exportación a Shorts/Reels/TikTok',
      'Kits visuales para YouTube, overlays, sitios web propios y tienda de comunidad',
    ],
  },
  {
    name: 'Empresas y Servicios Profesionales',
    items: [
      'Páginas web personalizadas de alto impacto (cero plantillas repetidas)',
      'Agentes IA entrenados con tus servicios que califican prospectos 24/7',
      'Panel CRM integrado para controlar cotizaciones, notas y cierres',
    ],
  },
  {
    name: 'Productoras, Eventos y Entretenimiento',
    items: [
      'Plataformas web de venta de entradas, acreditaciones QR y control en vivo',
      'Asistente IA en WhatsApp e Instagram para responder dudas del evento',
      'Automatización de post-venta, recordatorios y base de asistentes en CRM',
    ],
  },
  {
    name: 'Salud, Clínicas y Centros Especializados',
    items: [
      'Web de autor con reserva de turnos online y recordatorios automáticos',
      'Asistente IA que responde audios, informa coberturas y agenda por profesional',
      'Panel interno de seguimiento de pacientes y derivaciones',
    ],
  },
  {
    name: 'E-Commerce, Marcas y Proyectos Digitales',
    items: [
      'Tiendas y landings diseñadas a medida orientadas a conversión real',
      'Asesor de compras IA conectado en vivo a tu catálogo y variantes',
      'Automatizaciones de carritos, post-compra y reactivación en CRM',
    ],
  },
];

export const PROCESS = [
  {
    step: '01',
    title: 'Auditoría & Briefing',
    text: 'Analizamos tu web, tus canales o tu flujo de contenido actual y definimos objetivos claros en 20 minutos.',
  },
  {
    step: '02',
    title: 'Dirección de Arte & Arquitectura',
    text: 'Diseñamos la estética exacta (cero genérica) y la arquitectura técnica de IA, CRM o automatización.',
  },
  {
    step: '03',
    title: 'Desarrollo & Entrenamiento IA',
    text: 'Programamos tu plataforma, entrenamos los agentes o clipeadores con tus reglas reales y conectamos APIs.',
  },
  {
    step: '04',
    title: 'Panel de Control Propio',
    text: 'Te entregamos tu web con panel CMS y CRM integrado para que edites textos, veas leads y midas todo.',
  },
  {
    step: '05',
    title: 'Lanzamiento & Evolución',
    text: 'Medimos rendimiento SEO, velocidad y conversión real para seguir escalando automatizaciones.',
  },
];

export const BENEFITS = [
  { value: '< 0.6s', label: 'Velocidad de carga real en nuestras webs de autor' },
  { value: '10x', label: 'Más clips y notas publicadas en medios y streams con IA' },
  { value: '100%', label: 'Diseño y código propios, sin plantillas clonadas' },
  { value: '24/7', label: 'Captura, calificación IA y panel CRM activo en tu web' },
];

export const FAQS = [
  {
    q: '¿Cuánto cuesta?',
    a: 'Cada proyecto es a medida. Después de una charla de 15 minutos te enviamos una propuesta con precio cerrado y plazos, sin compromiso.',
  },
  {
    q: '¿En cuánto tiempo está listo?',
    a: 'Una web o un asistente de IA suele estar listo en 1 a 3 semanas. Los sistemas más grandes se entregan por etapas.',
  },
  {
    q: '¿Necesito saber de tecnología?',
    a: 'No. Nos encargamos de todo y te dejamos herramientas simples para ver tus consultas y editar tu web.',
  },
  {
    q: '¿La IA suena robótica?',
    a: 'No. La entrenamos con tus precios, tus respuestas y tu forma de hablar. Cuando hace falta, deriva la charla a una persona.',
  },
  {
    q: '¿El código y los datos son míos?',
    a: 'Sí. Todo queda en tus propias cuentas, sin ataduras ni licencias mensuales por usuario.',
  },
  {
    q: '¿Trabajan con medios y streamers?',
    a: 'Sí. Tenemos clipeadores IA que convierten tus vivos en clips 9:16 y motores de noticias automáticas. Mirá /medios.',
  },
];

export const PILLARS = [
  {
    id: 'web',
    vertical: 'web-autor',
    serviceTitle: 'Diseño y Desarrollo Web Personalizado',
    title: 'Webs que venden',
    outcome: 'Diseño a medida, rápido y pensado para que te escriban.',
    bullets: ['Diseño propio, sin plantillas', 'Carga en menos de 1 segundo', 'SEO para Google y buscadores IA'],
    image: 'svc-web',
    waText: 'Hola Soluweb! Quiero una web nueva para mi negocio.',
  },
  {
    id: 'ia',
    vertical: 'ia-automatizacion',
    serviceTitle: 'Agentes y Soluciones de IA',
    title: 'WhatsApp e Instagram con IA',
    outcome: 'Un asistente que responde, califica y agenda las 24 hs.',
    bullets: ['Entiende audios y texto', 'Responde con tus precios y stock', 'Agenda reuniones solo'],
    image: 'svc-ia',
    waText: 'Hola Soluweb! Quiero automatizar mi WhatsApp con IA.',
  },
  {
    id: 'crm',
    vertical: 'crm-sistemas',
    serviceTitle: 'Paneles CRM y Sistemas Web a Medida',
    title: 'CRM y sistemas a medida',
    outcome: 'Todas tus consultas ordenadas. Ningún presupuesto olvidado.',
    bullets: ['Embudo visual de ventas', 'Seguimiento automático por WhatsApp', 'Sin licencias por usuario'],
    image: 'svc-crm',
    waText: 'Hola Soluweb! Quiero un CRM o sistema a medida.',
  },
];

export const EXTRA_SERVICES: Array<{ label: string; href?: string; waText?: string }> = [
  { label: 'Clipeador IA 9:16 para streamers y radios', href: '/medios' },
  { label: 'Noticias automáticas para medios', href: '/medios' },
  { label: 'Automatizaciones e integraciones (n8n, APIs)', waText: 'Hola Soluweb! Quiero automatizar procesos de mi negocio.' },
  { label: 'Branding y motion graphics', waText: 'Hola Soluweb! Quiero trabajar la identidad visual de mi marca.' },
];

export const DEMOS = [
  {
    id: 'crm',
    video: '/media/demo-crm.mp4',
    poster: '/media/demo-crm.webp',
    title: 'Seguimiento automático',
    caption: 'El CRM le escribe al cliente en el momento justo.',
  },
  {
    id: 'instagram',
    video: '/media/demo-instagram.mp4',
    poster: '/media/demo-instagram.webp',
    title: 'Comentario → DM → venta',
    caption: 'Cada comentario en Instagram se convierte en una conversación.',
  },
  {
    id: 'automatizacion',
    video: '/media/demo-automatizacion.mp4',
    poster: '/media/demo-automatizacion.webp',
    title: 'Adiós al trabajo manual',
    caption: 'Planillas, facturas y avisos funcionando solos.',
  },
];

export const BEFORE_AFTER = [
  { before: 'Consultas sin responder de noche y los fines de semana', after: 'IA que responde en 2 segundos, 24/7' },
  { before: 'Presupuestos olvidados en el chat o en un Excel', after: 'Un CRM que hace el seguimiento por vos' },
  { before: 'Una web linda que nadie usa para escribirte', after: 'Una web pensada para generar consultas' },
  { before: 'Horas pasando datos de una app a otra', after: 'Procesos conectados que corren solos' },
];

export const STEPS = [
  {
    step: '01',
    title: 'Charla de 15 min',
    text: 'Gratis y sin compromiso. Entendemos tu negocio y dónde se pierden ventas.',
  },
  {
    step: '02',
    title: 'Propuesta clara',
    text: 'Qué hacemos, cuánto cuesta y en cuánto tiempo. Sin letra chica.',
  },
  {
    step: '03',
    title: 'Lanzamiento en 1–3 semanas',
    text: 'Te entregamos todo funcionando y te acompañamos después.',
  },
];

export type PortfolioCase = {
  id: string;
  tag: string;
  title: string;
  vertical: string;
  summary: string;
  metric: string;
  url?: string;
  visible: boolean;
};

export const PORTFOLIO_CASES: PortfolioCase[] = [
  {
    id: 'case-media-stream',
    tag: 'MEDIA & STREAM TECH',
    title: 'Clipeador IA 9:16 para Streaming & Radio en Vivo',
    vertical: 'Streamers y Radios',
    summary:
      'Pipeline automatizado que ingesta transmisiones largas, puntúa momentos virales con transcripción inteligente, reencuadra en vertical 9:16 y renderiza subtítulos dinámicos con branding del canal.',
    metric: 'De 3 hs de edición a 8 minutos en automático',
    url: '#contacto',
    visible: true,
  },
  {
    id: 'case-news-engine',
    tag: 'NOTICIAS AUTOMÁTICAS',
    title: 'Redacción Digital & Generador de Placas Editoriales',
    vertical: 'Portales de Noticias',
    summary:
      'Orquestación editorial en n8n + LLM entrenado en tono periodístico local: transforma cables y audios en notas con SEO Schema, bajada, tags y placas sociales 327x256 / 1080x1350 listas.',
    metric: '+10x velocidad de publicación diaria',
    url: '#contacto',
    visible: true,
  },
  {
    id: 'case-web-crm',
    tag: 'WEB DE AUTOR + CRM',
    title: 'Plataforma Web Personalizada con Panel CRM Integrado',
    vertical: 'Empresas y Estudios',
    summary:
      'Sitio editorial ultra rápido en Astro + Tailwind conectado en tiempo real a Cloud Firestore: captura briefs calificados, los organiza en un tablero Kanban privado y permite editar la web en vivo.',
    metric: 'Carga < 0.6s · 100% control propio',
    url: '#contacto',
    visible: true,
  },
  {
    id: 'case-ticketing',
    tag: 'PLATAFORMA A MEDIDA',
    title: 'Web Apps de Eventos, Ticketing QR y Agentes IA',
    vertical: 'Productoras y Eventos',
    summary:
      'Arquitecturas web a medida para venta de accesos, acreditación instantánea por WhatsApp y asistentes conversacionales que responden dudas 24/7 sin colapsar soporte.',
    metric: 'Acreditación instantánea 24/7',
    url: '#contacto',
    visible: true,
  },
];

export const DEFAULT_WA_TEMPLATES = [
  {
    id: 'tpl-bienvenida',
    name: 'Bienvenida & Diagnóstico',
    stage: 'nuevo',
    body: 'Hola {nombre}! Cómo estás? Soy Cristian de Soluweb. Recibimos tu consulta sobre {servicios}. Contame brevemente qué objetivo querés priorizar esta semana así coordinamos una llamada de 15 min.',
  },
  {
    id: 'tpl-web-autor',
    name: 'Propuesta Web de Autor + CRM',
    stage: 'diagnostico',
    body: 'Hola {nombre}! Ya revisé lo que necesitás para {empresa}. Te preparé un enfoque de diseño web a medida (cero plantillas) con su propio panel CRM integrado. ¿Te queda bien que lo veamos hoy o mañana por Meet?',
  },
  {
    id: 'tpl-medios-stream',
    name: 'Demo Clipeador IA & Noticias Automáticas',
    stage: 'diagnostico',
    body: 'Hola {nombre}! Qué bueno lo de {empresa}. Podemos mostrarte en vivo cómo funciona nuestro Clipeador Automático 9:16 y el motor de Noticias Automáticas adaptado al estilo de tu canal/medio. ¿Cuándo tenés 15 min?',
  },
  {
    id: 'tpl-seguimiento',
    name: 'Seguimiento Amable 48hs',
    stage: 'propuesta',
    body: 'Hola {nombre}! Pasaba a ver si pudiste revisar la propuesta para {empresa}. Si querés ajustar algún módulo de IA o diseño para arrancar por etapas, avisame y lo vemos juntos.',
  },
];

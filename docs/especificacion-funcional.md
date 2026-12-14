# Especificación de Producto y Lógica de Negocio: Ciclos del Período Anual (`ciclos.rosales.top`)

**Rol:** Product Owner & Arquitecto de Lógica de Negocio  
**Alcance MVP:** Cálculo, visualización, persistencia en Cloudflare D1 y exportación en PDF de los **7 Períodos del Ciclo Anual** (basado en la obra *"El Dominio del Destino con los Ciclos de la Vida"* de H. Spencer Lewis).  
**Dominio de Despliegue:** `https://ciclos.rosales.top`  
**Stack Tecnológico:** Cloudflare Pages / Workers (Fullstack), Cloudflare D1 (SQLite), GitHub (CI/CD).

---

## 1. Visión del Producto y Arquitectura Técnica

Aplicación web donde cualquier usuario ingresa su **día y mes de nacimiento** (y opcionalmente su nombre) para obtener el mapa completo de su **Ciclo Anual de 365 días**, dividido en **7 períodos de 52 días** cada uno.

### 1.1. Stack Recomendado para el Implementador
* **Frontend & Backend:** Next.js (`@cloudflare/next-on-pages`), Astro SSR, o React (Vite) + Hono en Cloudflare Workers.
* **Base de Datos:** Cloudflare D1 (SQLite en el borde).
* **Autenticación:** Registro e inicio de sesión con Email y Password. Hashing con Web Crypto API (`PBKDF2` + salt) y sesiones vía cookies `HttpOnly, Secure` (JWT con `jose`).
* **Generación de PDF:** Librería client-side (`@react-pdf/renderer` o `jspdf`) para generar reportes descargables sin consumir límites de CPU en Workers.
* **Despliegue:** Repositorio en GitHub conectado a Cloudflare Pages bajo el dominio `ciclos.rosales.top`.

---

## 2. Lógica de Negocio: Algoritmo de Fechas del Ciclo Anual

El ciclo anual personal dura 365 días (de cumpleaños a cumpleaños) y se divide en **7 períodos sucesivos de 52 días** ($7 \times 52 = 364$ días + 1 día de cierre). El año de nacimiento original del usuario es indiferente para el cálculo de los rangos de fechas.

### 2.1. Determinación del Ciclo Anual Vigente
Dado el `dia_nacimiento` ($D$) y `mes_nacimiento` ($M$) ingresados por el usuario, y la fecha actual del sistema (`HOY` = Año $Y_{actual}$, Mes $M_{actual}$, Día $D_{actual}$):
1. Construir la fecha de cumpleaños del año calendario en curso: $C_{actual} = \text{Fecha}(Y_{actual}, M, D)$. *(Nota: Si $M=2$ y $D=29$ y $Y_{actual}$ no es bisiesto, ajustar $C_{actual}$ al 1 de marzo).*
2. **Si `HOY` $\ge C_{actual}$:** El ciclo activo del usuario comenzó en $F_{inicio} = C_{actual}$ y terminará el día anterior a su cumpleaños en $Y_{actual} + 1$.
3. **Si `HOY` $< C_{actual}$:** El usuario aún está transitando el ciclo que inició el año pasado, por lo tanto $F_{inicio} = \text{Fecha}(Y_{actual} - 1, M, D)$ y terminará el día anterior a $C_{actual}$.

### 2.2. Cálculo Exacto de los 7 Períodos de 52 Días
A partir de $F_{inicio}$ (contando el día de cumpleaños como el **Día 1 inclusive**), se calculan los 7 bloques sumando exactamente **51 días calendario** para obtener la fecha de fin de cada período:

* **Período 1:** Inicio $F_1 = F_{inicio}$ $\rightarrow$ Fin $F_{1\_fin} = F_1 + 51\text{ días}$ (Total: 52 días).
* **Período 2:** Inicio $F_2 = F_{1\_fin} + 1\text{ día}$ $\rightarrow$ Fin $F_{2\_fin} = F_2 + 51\text{ días}$ (Total: 52 días).
* **Período 3:** Inicio $F_3 = F_{2\_fin} + 1\text{ día}$ $\rightarrow$ Fin $F_{3\_fin} = F_3 + 51\text{ días}$ (Total: 52 días).
* **Período 4:** Inicio $F_4 = F_{3\_fin} + 1\text{ día}$ $\rightarrow$ Fin $F_{4\_fin} = F_4 + 51\text{ días}$ (Total: 52 días).
* **Período 5:** Inicio $F_5 = F_{4\_fin} + 1\text{ día}$ $\rightarrow$ Fin $F_{5\_fin} = F_5 + 51\text{ días}$ (Total: 52 días).
* **Período 6:** Inicio $F_6 = F_{5\_fin} + 1\text{ día}$ $\rightarrow$ Fin $F_{6\_fin} = F_6 + 51\text{ días}$ (Total: 52 días).
* **Período 7:** Inicio $F_7 = F_{6\_fin} + 1\text{ día}$ $\rightarrow$ Fin $F_{7\_fin} = \text{Día anterior al próximo cumpleaños}$ (52 días en año normal, 53 días si atraviesa un 29 de febrero).

#### Caso de Prueba de Validación (Ejemplo del Libro: 25 de Noviembre):
* **Período 1:** 25 de noviembre al 16 de enero *(6 días nov + 31 dic + 15 ene = 52 días)*
* **Período 2:** 17 de enero al 8 de marzo
* **Período 3:** 9 de marzo al 30 de abril
* **Período 4:** 1 de mayo al 21 de junio
* **Período 5:** 22 de junio al 12 de agosto
* **Período 6:** 13 de agosto al 3 de octubre
* **Período 7:** 4 de octubre al 24 de noviembre

### 2.3. Reglas de Estado Actual y Días de Transición
Para cada uno de los 7 períodos calculados, el motor debe devolver en el JSON de respuesta:
1. `is_current` (boolean): `true` si `HOY` está entre `start_date` y `end_date` (inclusive).
2. `days_elapsed` y `days_remaining`: Días transcurridos y restantes dentro del período activo.
3. `transition_warning_dates`: Según el libro, las influencias comienzan 1 o 2 días antes y terminan 1 o 2 días después. El sistema debe marcar los **2 primeros días** (`start_date` y `start_date + 1`) y los **2 últimos días** (`end_date - 1` y `end_date`) de cada período como **"Días de Transición / Precaución"**, advirtiendo al usuario evitar decisiones críticas en esas fechas.

---

## 3. Contenido Descriptivo Oficial de los 7 Períodos (Reporte Web y PDF)

Este es el contenido maestro que el backend/frontend debe asociar a cada período calculado y renderizar íntegramente tanto en la vista del reporte web como en el archivo PDF descargable.

```typescript
export interface PeriodContent {
  periodNumber: number;
  title: string;
  subtitle: string;
  keywords: string[];
  summary: string;
  favorableFor: string[];
  avoidOrCaution: string[];
  healthGuidance: string;
  transitionNote: string;
}

export const ANNUAL_PERIODS_CONTENT: Record<number, PeriodContent> = {
  1: {
    periodNumber: 1,
    title: "Primer Período: Expansión, Prestigio y Nuevos Impulsos",
    subtitle: "Momento de proyección personal, alianzas estratégicas y vitalidad física.",
    keywords: ["Éxito", "Prosperidad", "Influencia", "Crédito", "Vitalidad"],
    summary:
      "En este período de 52 días debes emplear todo tu poder y habilidad personal para hacer progresar tus intereses apoyándote en personas influyentes. Las vibraciones cósmicas alientan tu fama, reputación, honra e integridad. Es un tiempo para avanzar con precaución, discernimiento y resolución.",
    favorableFor: [
      "Solicitar favores, recomendaciones y apoyo de personas en altos cargos (directivos, jueces, funcionarios, financieros).",
      "Buscar empleo, ascensos o mejorar tu posición social y profesional.",
      "Constituir sociedades mercantiles, hacer inversiones de capital y solicitar préstamos o créditos.",
      "Ventilar pleitos legales y recuperar documentos importantes retenidos por terceros.",
      "Cimentar tu reputación, crédito y popularidad mediante difusión pública."
    ],
    avoidOrCaution: [
      "No actuar con arrogancia ni descuidar la prudencia al tratar con personas de autoridad.",
      "Evitar decisiones críticas durante los 2 primeros y 2 últimos días del período (días de transición)."
    ],
    healthGuidance:
      "La salud y la vitalidad orgánica están en su mejor momento del año. Si tu energía estaba baja, se restablecerá rápidamente llevando una vida sana, sin excesos, caminando al aire libre, bebiendo agua pura y evitando alimentos muy calientes, crudos o con exceso de féculas. Es el período más propicio del año para iniciar tratamientos médicos o someterse a una intervención quirúrgica.",
    transitionNote:
      "Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes."
  },
  2: {
    periodNumber: 2,
    title: "Segundo Período: Cambios Rápidos, Movilidad y Proyectos Cortos",
    subtitle: "Tiempo ideal para viajes cortos, traslados y actividades dinámicas de ciclo breve.",
    keywords: ["Movilidad", "Cambios", "Viajes Cortos", "Flexibilidad", "Comercio"],
    summary:
      "Muy diferente al período anterior, estos 52 días favorecen los movimientos rápidos, viajes cortos de importancia inmediata y cambios temporales. Todo lo que emprendas en esta etapa debe ser de naturaleza transitoria: debe empezar y terminar dentro de este mismo período, sin esperar que sea permanente.",
    favorableFor: [
      "Realizar viajes cortos por tierra o mar de importancia inmediata.",
      "Mudanzas temporales de residencia, de puesto de trabajo o pequeñas reformas en el hogar.",
      "Negocios relacionados con transporte, automóviles, fletes, cines, teatros, conferencias y espectáculos.",
      "Actividades comerciales vinculadas a líquidos (agua, leche, aceites, combustibles, químicos, vinos).",
      "Hotelería, restaurantes, cafés, contratación de nuevos empleados/auxiliares y proyectos agrícolas o de siembra."
    ],
    avoidOrCaution: [
      "NO comprar casa o inmuebles con intención de habitarlos de forma permanente.",
      "NO firmar contratos, pólizas o escrituras que estipulen obligaciones a largo plazo o por varios años.",
      "NO prestar ni pedir dinero prestado, ni iniciar sociedades duraderas.",
      "Evitar especulaciones financieras en bolsa y juegos de azar."
    ],
    healthGuidance:
      "El organismo puede verse afectado por dolencias leves y pasajeras (dolores de cabeza, trastornos digestivos, afecciones de vista u oídos, catarros o gripes) y estados emocionales pasajeros. Atiende cualquier síntoma de inmediato sin permitir que la mente cavile o se angustie por ellos; mantén una actitud alegre.",
    transitionNote:
      "Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes."
  },
  3: {
    periodNumber: 3,
    title: "Tercer Período: Energía Ardiente, Acción y Superación de Obstáculos",
    subtitle: "Máximo impulso físico, determinación y combatividad que exige prudencia y sensatez.",
    keywords: ["Energía", "Determinación", "Ventas", "Superación", "Prudencia"],
    summary:
      "Circula por tu organismo una energía ardiente que impulsa a realizar cosas grandes e importantes. Si diriges esta fuerza con prudencia y sensatez, puede ser uno de los mejores períodos del año para vencer obstáculos y lanzar proyectos que exijan gran resistencia y vitalidad. Si malgastas la energía sin juicio, las tareas quedarán inconclusas.",
    favorableFor: [
      "Superar obstáculos que en períodos anteriores bloqueaban tu progreso.",
      "Iniciar negocios o tareas de inmediato que requieran gran energía física, resistencia y perseverancia.",
      "Actividades de ventas, oratoria, conferencias y negociación persuasiva.",
      "Industrias relacionadas con metalurgia, hierro, maquinaria eléctrica y mecánica, ingeniería y construcción.",
      "Enfrentar con firmeza a competidores y rivales comerciales.",
      "Para las mujeres: excelente período para solicitar favores o ayuda comercial a los hombres."
    ],
    avoidOrCaution: [
      "NO firmar documentos ni contratos legales durante este período.",
      "Evitar conflictos, discusiones y pleitos: no terminarán bien para ninguna de las partes.",
      "Para los hombres: período desfavorable para tratar asuntos delicados o negocios con mujeres."
    ],
    healthGuidance:
      "Mayor exposición a accidentes repentinos (quemaduras, heridas, caídas, golpes) y cirugías inesperadas. Vigila tu presión arterial (tiende a subir), evita comidas copiosas o excesos en la mesa, mantén la sangre limpia y evita el agotamiento físico desmedido.",
    transitionNote:
      "Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes."
  },
  4: {
    periodNumber: 4,
    title: "Cuarto Período: Claridad Mental, Intuición y Cautela ante Engaños",
    subtitle: "Auge intelectual, creatividad y corazonadas acertadas, bajo alerta de fraudes.",
    keywords: ["Intelecto", "Intuición", "Creatividad", "Análisis", "Prevención"],
    summary:
      "A diferencia del período físico anterior, ahora las fuerzas cósmicas vigorizan el lado mental, nervioso y psíquico. La mente está fértil, el pensamiento es rápido y las ideas fluyen con facilidad. Es el momento de actuar siguiendo impulsos intuitivos y corazonadas, pero examinando con lupa todo lo que venga del exterior.",
    favorableFor: [
      "Escribir libros, artículos, guiones, informes, planes y proyectos estratégicos.",
      "Estudiar, investigar, adquirir nuevos conocimientos y estimular la agilidad mental.",
      "Poner en práctica de inmediato las ideas e impulsos intuitivos antes de que se disipen.",
      "Tratar con escritores, periodistas, artistas, diseñadores y profesionales de la comunicación."
    ],
    avoidOrCaution: [
      "ALERTA CRÍTICA: Alto riesgo de engaños, estafas, robos, desfalcos y falsificación de documentos o dinero. Revisa minuciosamente todo lo que leas o escuches.",
      "Desfavorable para contraer matrimonio o contratar personal y auxiliares.",
      "Evitar comprar bienes inmuebles, tierras o empresas comerciales, y evitar regresar de viajes largos."
    ],
    healthGuidance:
      "El sistema nervioso alcanza su máxima actividad, generando tendencia al nerviosismo, inquietud, desasosiego o trastornos digestivos/cardíacos de origen nervioso. Es indispensable dormir y descansar más horas que en los demás períodos.",
    transitionNote:
      "Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes."
  },
  5: {
    periodNumber: 5,
    title: "Quinto Período: Máximo Éxito, Prosperidad y Cosecha Personal",
    subtitle: "El período más afortunado del año para consolidar el éxito financiero y personal.",
    keywords: ["Abundancia", "Dinero", "Éxito", "Prosperidad", "Cosecha"],
    summary:
      "Es el mejor período de cada año en lo referente a tus asuntos personales y prosperidad. Los impulsos cósmicos tienden a dar un final feliz y fructífero a todo lo que has venido trabajando. Predomina la benevolencia, sociabilidad, honradez, simpatía y elevación mental.",
    favorableFor: [
      "Cerrar negocios prósperos, realizar ventas importantes y operaciones de compra-venta con lícita especulación.",
      "Realizar cobranzas de deudas pendientes y solicitar préstamos o financiamiento.",
      "Tratar asuntos legales con jueces, abogados y funcionarios, así como relacionarse con comerciantes y personas solventes.",
      "Emprender viajes largos (en contraposición a los viajes cortos del segundo período).",
      "Iniciar o profundizar estudios filosóficos, metafísicos y de desarrollo personal."
    ],
    avoidOrCaution: [
      "Desfavorable para negocios relacionados con ganadería, productos cárnicos a gran escala y actividades marítimas.",
      "Evitar negocios turbios o poco éticos."
    ],
    healthGuidance:
      "Período muy favorable para la salud y especialmente propicio para recuperarse de enfermedades crónicas. Los pensamientos positivos y la sugestión mental surten gran efecto. Solo debes evitar excesos en dulces, comidas muy condimentadas y bebidas estimulantes.",
    transitionNote:
      "Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes."
  },
  6: {
    periodNumber: 6,
    title: "Sexto Período: Armonía, Recreación, Arte y Cooperación",
    subtitle: "El período festivo del año: descanso, relaciones sociales e inversiones.",
    keywords: ["Armonía", "Inversiones", "Alianzas", "Bienestar", "Relaciones"],
    summary:
      "Conocido como el período festivo del año, es excelente para el descanso, las diversiones sanas y el cultivo de las relaciones humanas. Todos los asuntos legítimos continúan prosperando con el impulso del período anterior, favoreciendo especialmente el arte, la estética y las alianzas comerciales.",
    favorableFor: [
      "Tomar vacaciones, descansar, asistir a reuniones sociales y renovar amistades.",
      "Realizar viajes cortos de placer o negocios.",
      "Para los hombres: período muy afortunado para buscar favores, acuerdos comerciales y cooperación de las mujeres.",
      "Realizar transacciones comerciales, inversiones y compra de acciones u obligaciones financieras.",
      "Contratar empleados y auxiliares, y tratar asuntos relacionados con arte, música, moda, joyería y decoración."
    ],
    avoidOrCaution: [
      "Evitar viajes excesivamente largos (son mejores los cortos).",
      "No caer en excesos de trabajo físico o mental ni en placeres desmedidos."
    ],
    healthGuidance:
      "Evita los excesos en la alimentación y el desgaste físico. En este período son más sensibles la garganta, la piel, los riñones y los órganos sexuales. Bebe abundante agua, mantén una buena digestión, pasea al aire libre y duerme bien.",
    transitionNote:
      "Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes."
  },
  7: {
    periodNumber: 7,
    title: "Séptimo Período: Cierre de Ciclo, Depuración y Reconstrucción",
    subtitle: "Etapa crítica de evaluación y cautela previa al renacimiento de tu próximo cumpleaños.",
    keywords: ["Control", "Prudencia", "Cierre", "Reconstrucción", "Reflexión"],
    summary:
      "Es el período crítico y depurativo de cada año, donde lo que estaba débil o mal cimentado tiende a terminar para dar paso a una nueva construcción tras tu cumpleaños. La mente puede inclinarse al pesimismo o al desánimo; por ello, el control emocional y la prudencia son tus mejores aliados. Posterga los grandes lanzamientos para el Período 1.",
    favorableFor: [
      "Consultar con personas mayores, sabias y experimentadas, así como con jueces, árbitros y peritos.",
      "Analizar asuntos legales que requieran deliberación profunda y paciencia.",
      "Trámites de patentes, marcas de fábrica, documentos gubernamentales sobre tierras, minería y agricultura."
    ],
    avoidOrCaution: [
      "NO empezar negocios nuevos, ni lanzar proyectos, ni realizar inversiones o gastos que no sean estrictamente indispensables.",
      "NO actuar por impulsividad ni dejarse dominar por el pesimismo o la melancolía.",
      "Evitar viajes largos o cortos a menos que sus resultados se materialicen en el siguiente ciclo anual."
    ],
    healthGuidance:
      "La vitalidad sanguínea tiende a bajar y existe mayor propensión a resfriados, infecciones o afecciones crónicas si hay desánimo. Evita operaciones quirúrgicas y tratamientos médicos nuevos o agresivos, salvo casos de emergencia o terapias continuas cuyos efectos se busquen para el Período 1.",
    transitionNote:
      "Abstente de iniciar acciones definitivas los 2 primeros y 2 últimos días de este rango, pues subsisten influencias de los períodos adyacentes."
  }
};
```

---

## 4. Diseño de Base de Datos (Cloudflare D1 - SQLite)

Todos los cálculos, tanto de usuarios registrados como de usuarios anónimos, **deben quedar registrados en Cloudflare D1**.

```sql
-- Tabla de Usuarios Registrados
CREATE TABLE users (
    id TEXT PRIMARY KEY, -- UUID v4
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    full_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Sesiones Activas
CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Tabla de Reportes del Ciclo Anual (Persistente para Anónimos y Registrados)
CREATE TABLE annual_cycle_reports (
    id TEXT PRIMARY KEY, -- UUID v4
    user_id TEXT NULL, -- NULL si es cálculo anónimo
    anonymous_session_id TEXT NOT NULL, -- Cookie UUID persistente del navegador
    subject_name TEXT, -- Nombre opcional ingresado por el usuario
    birth_day INTEGER NOT NULL CHECK(birth_day BETWEEN 1 AND 31),
    birth_month INTEGER NOT NULL CHECK(birth_month BETWEEN 1 AND 12),
    cycle_start_date TEXT NOT NULL, -- YYYY-MM-DD
    cycle_end_date TEXT NOT NULL,   -- YYYY-MM-DD
    periods_json TEXT NOT NULL,     -- Array JSON con los 7 períodos (número, fecha inicio, fecha fin, días transición)
    client_ip_hash TEXT,
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_reports_user_id ON annual_cycle_reports(user_id);
CREATE INDEX idx_reports_anon_id ON annual_cycle_reports(anonymous_session_id);
CREATE INDEX idx_reports_created_at ON annual_cycle_reports(created_at);
```

### Regla de Vinculación de Historial Anónimo:
Cuando un visitante anónimo crea uno o varios reportes (identificados por su cookie `anon_session_id`) y luego se registra o inicia sesión, el backend ejecuta:
```sql
UPDATE annual_cycle_reports 
SET user_id = ? 
WHERE anonymous_session_id = ? AND user_id IS NULL;
```

---

## 5. Historias de Usuario (User Stories)

### HU-01: Cálculo Instantáneo del Ciclo Anual (Anónimo y Registrado)
* **Como** usuario, **quiero** ingresar mi día y mes de cumpleaños (y opcionalmente mi nombre) en un formulario sencillo, **para** calcular mis 7 períodos anuales de 52 días, ver en cuál me encuentro hoy y leer toda su guía detallada.
* **Criterios de Aceptación:**
  1. Validación estricta de fecha (ej. bloquear 30 de febrero o 31 de abril; permitir 29 de febrero).
  2. Persistencia inmediata en D1 (`annual_cycle_reports`) antes de mostrar el resultado, sin importar si el usuario está logueado o es anónimo.
  3. Vista de reporte (`/reporte/[id]`) que muestra:
     * Tarjeta destacada del **Período Actual** con días transcurridos, días restantes y alerta si está en días de transición.
     * Línea de tiempo o acordeón/tarjetas con los **7 Períodos**, mostrando para cada uno: Fechas exactas (Inicio y Fin), Resumen, Qué es Favorable, Qué Evitar, Guía de Salud y Nota de Transición.

### HU-02: Registro, Inicio de Sesión y Panel de Reportes Guardados
* **Como** usuario, **quiero** crear una cuenta con email y contraseña, **para** guardar y consultar todos los reportes que he calculado (míos, de familiares o amigos).
* **Criterios de Aceptación:**
  1. Registro e inicio de sesión funcionales con validación de email y contraseña ($\ge 8$ caracteres).
  2. Vinculación automática de los reportes anónimos previos al `user_id` recién autenticado.
  3. Vista `/mis-reportes` donde el usuario puede abrir cualquiera de sus reportes previos o eliminarlos.

### HU-03: Exportación del Reporte en PDF Descargable
* **Como** usuario, **quiero** descargar mi reporte anual completo en formato PDF, **para** tenerlo guardado o impreso como guía durante todo el año.
* **Criterios de Aceptación:**
  1. Botón **"Descargar Reporte en PDF"** visible en la parte superior e inferior del reporte.
  2. El PDF debe contener:
     * Encabezado con el título *"Mi Ciclo Anual de la Vida"*, nombre del usuario (si lo ingresó) y fecha de cumpleaños.
     * Tabla resumen con las fechas exactas de los 7 períodos.
     * El contenido descriptivo completo de cada uno de los 7 períodos (Descripción, Favorable para, Evitar/Precaución y Salud).
     * **Pie de página / Bloque final obligatorio en el PDF:** Invitación y enlace clicable para adquirir el libro original (`https://www.buscalibre.com.co/libro-el-dominio-del-destino-con-los-ciclos-de-la-vida/9788476270950/p/3008827?afiliado=5e80abc308849daa8b29`).

### HU-04: Botón de Afiliado al Libro Original (Web y PDF)
* **Como** Product Owner, **quiero** que al final de cada reporte web y en el PDF descargable aparezca un botón destacado para comprar el libro original, **para** monetizar la plataforma mediante afiliación.
* **Criterios de Aceptación:**
  1. Al final de los 7 períodos en la vista de reporte web, renderizar un bloque destacado con el título *"Profundiza en el Dominio de tu Destino"* y el botón **"Adquirir el Libro Original"**.
  2. El botón debe redirigir exactamente a:
     `https://www.buscalibre.com.co/libro-el-dominio-del-destino-con-los-ciclos-de-la-vida/9788476270950/p/3008827?afiliado=5e80abc308849daa8b29`
  3. Atributos HTML obligatorios: `target="_blank" rel="noopener noreferrer sponsored"`.

---

## 6. Estrategia SEO y Páginas Secundarias (`ciclos.rosales.top`)

Para posicionar `https://ciclos.rosales.top` en Google con las palabras clave **`dinero`**, **`prosperidad`**, **`abundancia`**, **`éxito`**, **`ciclos`**, **`control`**, **`vida`**, la aplicación debe renderizar HTML indexable (SSR/SSG) con las siguientes rutas públicas:

1. **`/` (Inicio - Calculadora del Ciclo Anual):**
   * **Title:** `Ciclos de la Vida | Calcula tus 7 Períodos Anuales de Éxito y Prosperidad`
   * **Meta Description:** `Ingresa tu fecha de cumpleaños y descubre los 7 ciclos de 52 días de tu vida. Toma el control de tu destino, atrae dinero, abundancia y éxito en cada etapa del año.`
   * **H1:** `Calcula los 7 Períodos de tu Ciclo Anual de la Vida`
   * Contiene la calculadora interactiva en la parte superior y contenido educativo SEO debajo explicando cómo funcionan los ciclos de 52 días.

2. **`/ciclos-dinero-prosperidad-abundancia` (Página Secundaria SEO 1):**
   * **Title:** `Ciclos del Dinero, Prosperidad y Abundancia | Cómo Aprovechar tus 52 Días`
   * **Keywords objetivo:** `dinero`, `prosperidad`, `abundancia`, `éxito`, `ciclos`.
   * **Contenido:** Artículo guía enfocado en cómo identificar los mejores momentos del año para inversiones, préstamos, ventas y negocios (destacando el Período 1 y el Período 5), con botón CTA hacia la calculadora y hacia el libro original.

3. **`/control-vida-exito-ciclos` (Página Secundaria SEO 2):**
   * **Title:** `Toma el Control de tu Vida y Éxito con los Ciclos de 52 Días`
   * **Keywords objetivo:** `control`, `vida`, `éxito`, `ciclos`.
   * **Contenido:** Guía práctica sobre cómo anticiparse a los períodos de precaución (Período 4 ante engaños y Período 7 de cierre/reconstrucción) para mantener el control de las decisiones personales, laborales y de salud.

4. **`/periodos-ciclo-anual` (Página Secundaria SEO 3 - Guía de los 7 Períodos):**
   * **Title:** `Los 7 Períodos del Ciclo Anual de la Vida: Significado Completo`
   * **Keywords objetivo:** `ciclos`, `vida`, `éxito`, `prosperidad`, `control`.
   * **Contenido:** Índice detallado y indexable de los 7 períodos de 52 días con enlaces internos hacia la calculadora principal y el enlace de afiliado del libro.

5. **Requisitos Técnicos SEO:**
   * Archivos `/sitemap.xml` y `/robots.txt` configurados para `https://ciclos.rosales.top`.
   * Datos estructurados JSON-LD (`WebApplication` y `Book` apuntando a la edición de Buscalibre).
   * Etiquetas `canonical` y OpenGraph (`og:title`, `og:description`, `og:url`) en todas las vistas públicas.

---

## 7. Checklist de Configuración en Cloudflare y GitHub

1. **GitHub:** Crear repositorio y subir el código fuente.
2. **Cloudflare D1:** Crear base de datos `ciclos-vida-db` y vincularla en `wrangler.toml` bajo el nombre `DB`. Aplicar el esquema SQL de la Sección 4.
3. **Cloudflare Pages:** Conectar el repositorio de GitHub y configurar las variables de entorno:
   * `JWT_SECRET` (Secret para firma de sesiones)
   * `PUBLIC_SITE_URL` = `https://ciclos.rosales.top`
   * `PUBLIC_BOOK_AFFILIATE_URL` = `https://www.buscalibre.com.co/libro-el-dominio-del-destino-con-los-ciclos-de-la-vida/9788476270950/p/3008827?afiliado=5e80abc308849daa8b29`
4. **Dominio Personalizado:** En Cloudflare Pages -> Custom Domains, vincular `ciclos.rosales.top`.
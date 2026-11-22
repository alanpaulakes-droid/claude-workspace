/* ============================================================
   CONTENIDOS: teoría, instalación práctica, proceso del proyecto,
   pruebas y mediciones, casos prácticos, recursos.
   ============================================================ */
const IZ={/* «RIC N°04, Tabla 4.4» cobre 70 °C / 90 °C, 30 °C, ≤3 conductores con carga */
  secc:[1.5,2.5,4,6,10,16,25,35,50,70,95,120],
  "70":{A1:[14,18,24,31,42,56,73,89,108,136,164,188],B1:[16,21,28,36,50,68,89,110,134,171,207,239],E:[19,24,31,43,60,80,101,126,153,196,238,276]},
  "90":{A1:[17,23,31,40,54,73,95,117,141,179,216,249],B1:[18,24,37,48,66,88,117,144,175,222,269,312],E:[19,32,42,54,75,100,127,158,192,246,298,346]},
  ft:{t:[10,15,20,25,30,35,40,45,50,55,60],"70":[1.22,1.17,1.12,1.06,1,.94,.87,.79,.71,.61,.5],"90":[1.15,1.12,1.08,1.04,1,.96,.91,.87,.82,.76,.71]},
  fn:{hasta:[3,6,24,42,1e9],f:[1,.8,.7,.6,.5]},
  prot:[6,10,16,20,25,32,40,50,63,80,100,125]
};

const TEORIA=[
{id:"ohm",t:"Ley de Ohm y potencia",html:`<div class="formula">V = I × R   ·   P = V × I × cos φ (monofásico)   ·   P = √3 × V<sub>L</sub> × I × cos φ (trifásico)</div>
<p>En la red domiciliaria chilena: 220 V entre fase y neutro y 380 V entre fases, 50 Hz.</p>
<div class="tw"><table><caption>Ejemplos rápidos</caption><thead><tr><th>Caso</th><th>Cálculo</th><th>Resultado</th></tr></thead><tbody>
<tr><td>Hervidor 2.200 W, 220 V</td><td>2.200 ÷ 220</td><td>10 A</td></tr>
<tr><td>Motor trifásico 380 V, 10 A, cos φ 0,85</td><td>√3 × 380 × 10 × 0,85</td><td>5.594 W</td></tr>
<tr><td>Carga 1.760 W, cos φ 0,8, 220 V</td><td>1.760 ÷ (220 × 0,8)</td><td>10 A</td></tr></tbody></table></div>`},
{id:"fp",t:"Factor de potencia",html:`<p>cos φ = P ÷ S. Potencia activa P (W), reactiva Q (VAr), aparente S (VA): S² = P² + Q². Con cos φ bajo, para la misma potencia útil circula más corriente: más pérdidas, más caída de tensión y conductores mayores. Se corrige con condensadores en instalaciones con motores.</p>`},
{id:"caida",t:"Caída de tensión",html:`<div class="formula">Monofásico: ΔV = 2 × ρ × L × I ÷ S    ·    Trifásico: ΔV = √3 × ρ × L × I ÷ S    ·    ΔV% = ΔV ÷ V × 100</div>
<p>ρ cobre ≈ 0,018 Ω·mm²/m (valor de cálculo usado en este curso; a temperatura de servicio es mayor). L en metros (solo ida), S en mm². Límites: 3 % por tramo y 5 % total «RIC N°03, 5.1.3».</p><div id="calcCaida"></div>`},
{id:"secc",t:"Dimensionamiento de conductores",html:`<ol class="steps"><li><b>Corriente de proyecto Ib</b>: P ÷ (V × cos φ).</li><li><b>Protección In</b>: In ≥ 1,1 × Ib (alumbrado «RIC N°10, 5.1.4.1») y Σ P ≤ 0,9 × V × In «RIC N°10, 5.1.4.4».</li><li><b>Capacidad corregida</b>: Iz' = Iz(tabla) × ft × fn «RIC N°04, Tablas 4.4, 4.6 y 4.7». Condición: Ib ≤ In ≤ Iz'.</li><li><b>Sección mínima por uso</b>: 1,5 / 2,5 / 4 mm² «RIC N°04, 5.4».</li><li><b>Caída de tensión</b>: ≤ 3 % el tramo y ≤ 5 % total. Si no cumple, subir sección.</li></ol><div id="calcSecc"></div>`},
{id:"selec",t:"Selectividad y curvas B / C / D",html:`<p>La <b>selectividad</b> consigue que ante una falla dispare solo la protección inmediatamente aguas arriba. Se logra escalonando calibres (y curvas) entre general y circuitos, y entre diferenciales (p. ej., 300 mA selectivo «S» aguas arriba de 30 mA instantáneos).</p>
<div class="tw"><table><thead><tr><th>Curva</th><th>Disparo magnético</th><th>Uso de referencia «RIC N°10, 5.1.4.2»</th></tr></thead><tbody><tr><td>B</td><td>3 a 5 × In</td><td>Iluminación, cargas resistivas, circuitos largos</td></tr><tr><td>C</td><td>5 a 10 × In</td><td>Enchufes, cargas mixtas</td></tr><tr><td>D</td><td>10 a 20 × In</td><td>Generales, motores, transformadores</td></tr></tbody></table></div>`,dg:["curvas"]},
{id:"dif",t:"Diferencial de 30 mA",html:`<p>Mide la diferencia entre corriente de ida (fase) y de retorno (neutro). Con IΔn = 30 mA protege a las personas como medida complementaria. En la verificación, el diferencial debe abrir con una corriente de fuga menor que IΔn «RIC N°19, Anexo 19.3». Tipos: AC (alterna senoidal), A (+ pulsante continua), B (+ continua lisa; cargadores VE, variadores).</p>`,dg:["diferencial"]},
{id:"circ",t:"Circuitos serie, paralelo y mixto · Kirchhoff",html:`<div class="formula">Serie: Req = R1 + R2 + …   ·   Paralelo: 1/Req = 1/R1 + 1/R2 + …   ·   Dos en paralelo: Req = R1·R2 ÷ (R1 + R2)</div>
<ul><li><b>Serie</b>: la corriente es la misma; las tensiones se suman. Si se corta un elemento, se apaga todo.</li><li><b>Paralelo</b>: la tensión es la misma (así se conectan los consumos de una vivienda); las corrientes se suman.</li><li><b>Mixto</b>: se resuelve por partes (primero los paralelos, luego la serie).</li><li><b>1.ª ley de Kirchhoff (nodos)</b>: Σ corrientes que entran = Σ corrientes que salen.</li><li><b>2.ª ley de Kirchhoff (mallas)</b>: la suma algebraica de tensiones en una malla cerrada es 0.</li></ul>
<p>Ejemplo: 6 Ω ‖ 3 Ω = 2 Ω; en serie con 4 Ω → Req = 6 Ω. Con 12 V: I = 2 A.</p>`},
{id:"pot",t:"Potencia activa, reactiva y aparente · impedancia",html:`<div class="formula">S = V × I (VA)   ·   P = S × cos φ (W)   ·   Q = S × sen φ (VAr)   ·   S² = P² + Q²   ·   Z = √(R² + X²)</div>
<div class="tw"><table><thead><tr><th>Magnitud</th><th>Símbolo</th><th>Unidad</th><th>Qué representa</th></tr></thead><tbody><tr><td>Activa</td><td>P</td><td>W</td><td>Trabajo útil (calor, luz, movimiento)</td></tr><tr><td>Reactiva</td><td>Q</td><td>VAr</td><td>Energía que va y vuelve (campos magnéticos de motores)</td></tr><tr><td>Aparente</td><td>S</td><td>VA</td><td>Lo que «carga» al conductor y a la red</td></tr></tbody></table></div>
<p>Ejemplo: 220 V, 10 A, cos φ 0,8 → S = 2.200 VA, P = 1.760 W, Q = 1.320 VAr.</p>`},
{id:"awg",t:"Secciones mm² y AWG",html:`<div class="tw"><table><thead><tr><th>AWG</th><th>mm² aprox.</th><th>Uso típico</th></tr></thead><tbody><tr><td>14</td><td>2,08</td><td>Equivalente cercano a 1,5–2,5 mm²</td></tr><tr><td>12</td><td>3,31</td><td>—</td></tr><tr><td>10</td><td>5,26</td><td>RV-K 10 AWG del perfil (motores)</td></tr><tr><td>8</td><td>8,37</td><td>—</td></tr><tr><td>6</td><td>13,3</td><td>—</td></tr></tbody></table></div><p>En AWG, a mayor número, menor sección. Para cálculos usa siempre la sección real en mm² y la Tabla 4.4 «RIC N°04».</p>`},
{id:"tri",t:"Sistemas trifásicos: estrella y triángulo",html:`<div class="formula">Estrella: V<sub>L</sub> = √3 × V<sub>F</sub> ; I<sub>L</sub> = I<sub>F</sub>    ·    Triángulo: V<sub>L</sub> = V<sub>F</sub> ; I<sub>L</sub> = √3 × I<sub>F</sub></div><p>Red chilena BT: 380 V entre fases y 220 V fase–neutro (380 = √3 × 220).</p>`},
{id:"mot",t:"Motores: protección y maniobra (RIC N°07)",html:`<ul><li><b>Guardamotor</b>: protección magnetotérmica ajustable a la In del motor.</li><li><b>Contactor AC-3</b>: maniobra de motores de jaula (arranque y parada en marcha).</li><li><b>Relé térmico</b>: protege contra sobrecarga sostenida; se ajusta a la In de placa.</li><li><b>Curva MA</b>: automático solo magnético; la sobrecarga la cubre el relé térmico.</li><li>La corriente de partida es varias veces la nominal: la protección de cortocircuito debe permitir la partida.</li></ul>`},
{id:"esq",t:"Sistemas TT / TN / IT",html:`<p>Primera letra: relación de la fuente con tierra (T = a tierra, I = aislada). Segunda: relación de las masas (T = tierra local, N = unidas al neutro de la fuente). En TN, S = N y PE separados, C = combinados (PEN). La vivienda en Chile debe ser <b>TN-S</b> «RIC N°10, 5.2 f)».</p>`,dg:["esquemas"]}
];

const PRACTICA={
 secuencia:[["Replanteo","Marcar en obra centros, enchufes, interruptores, tablero y recorridos según plano; verificar alturas y distancias a cielos y pisos (0,30 / 0,20 m) «RIC N°04, 7.16.1.16»."],["Canalización","Instalar ductos y cajas: recorridos verticales u horizontales, llenado ≤ 33 %, cajas registrables «RIC N°04, Tabla 4.21»."],["Cableado","Pasar conductores con colores normativos «RIC N°04, 5.32» y secciones mínimas «RIC N°04, 5.4»; sin uniones dentro de ductos."],["Conexionado","Uniones en cajas con conectores o técnicas correctas y aisladas; enchufes, interruptores (en fase) y portalámparas (fase al centro)."],["Tablero","Montar gabinete con IP adecuado, IG, diferenciales (máx. 3 circuitos), peines, barras N y PE separadas, rótulos y reserva 25 % «RIC N°02»."],["Puesta a tierra","Hincar electrodo, cámara registrable, conductor a barra PE; medir con telurómetro «RIC N°06»."],["Verificación","Inspección visual y ensayos en el orden del «RIC N°19, 7.1.3»; protocolo firmado."]],
 herramientas:["Alicates universal, de corte y pelacables","Destornilladores aislados 1.000 V","Huincha de medir y nivel","Taladro y brocas, sonda pasacables","Multímetro y detector de tensión (CAT III/IV)","Megóhmetro, telurómetro y comprobador de diferenciales","Candados y tarjetas LOTO"],
 epp:["Casco con barbiquejo (dieléctrico)","Lentes de seguridad","Guantes dieléctricos de clase acorde a la tensión, con guantes de cuero de protección","Calzado dieléctrico","Ropa ignífuga según el riesgo de arco","Arnés para trabajos en altura"],
 loto:["Identificar todas las fuentes de energía (red, generador, FV).","Avisar a los afectados.","Cortar con el dispositivo de seccionamiento.","Bloquear con candado personal y etiquetar (nombre, fecha, motivo).","Verificar ausencia de tensión (ver procedimiento).","Poner a tierra y en cortocircuito cuando corresponda.","Señalizar y delimitar la zona.","Al terminar: retirar herramientas y personas, retirar tierras, retirar el bloqueo (solo quien lo puso) y reenergizar."],
 ausencia:["Probar el detector en una fuente conocida.","Medir entre todas las combinaciones: F–N, F–PE, N–PE (y F–F en trifásico).","Volver a probar el detector en la fuente conocida.","Recién entonces considerar el circuito sin tensión."]
};

const PROYECTO=[
{t:"Levantamiento",r:"Instalador / cliente",d:"Plano de arquitectura, lista de artefactos",x:"Recorrer la vivienda: superficie y perímetro de cada recinto, cargas especiales (horno, termo, clima). Ver si cabe en el alcance de la licencia (clase D: alumbrado ≤ 10 kW)."},
{t:"Factibilidad de suministro",r:"Proyectista → distribuidora",d:"Informe de condiciones previas / factibilidad técnica",x:"Se pide a la distribuidora ANTES de elaborar el proyecto. Indica si la red puede entregar la potencia y en qué condiciones. «RIC N°19, 9.2.1»"},
{t:"Demanda y empalme",r:"Instalador",d:"Cálculo de demanda",x:"Potencia instalada de alumbrado → Tabla 3.1 (3 kW al 100 % + resto al 35 %) «RIC N°03, 6.3». Con la corriente se elige el empalme (25 A = 5 kW; 32 A = 6,5 kW; 40 A = 8 kW) «RIC N°01, Anexo 1.3»."},
{t:"Cuadro de cargas",r:"Instalador",d:"Cuadro de cargas",x:"Por circuito: centros (100 W), enchufes (250 W), potencia, corriente, automático, curva, sección, caída de tensión y diferencial."},
{t:"Planos",r:"Instalador",d:"Planta, unilineal, cuadro de cargas, simbología",x:"Formato serie A, escala preferente 1:50, ubicación con coordenadas y croquis, cuadro de simbología y diagrama unilineal. «RIC N°18, 6.3»"},
{t:"Memoria y especificaciones",r:"Instalador",d:"Memoria explicativa (si corresponde)",x:"Obligatoria sobre 10 kW, en edificios, conjuntos habitacionales y locales de reunión de personas. «RIC N°18, 6.2.1»"},
{t:"Ejecución",r:"Instalador",d:"—",x:"Construir según el proyecto, con materiales certificados."},
{t:"Verificación inicial",r:"Instalador autorizado",d:"Informe de verificación inicial",x:"Inspección sin tensión y ensayos en orden: continuidad, aislación, desconexión automática, diferenciales, polaridad, caída de tensión, funcionalidad. «RIC N°19, 7 y 8.1»"},
{t:"Declaración TE1 (e-declarador)",r:"Instalador autorizado",d:"Planos as-built, memoria, declaración, informe de verificación",x:"Con la instalación terminada y 15 días hábiles antes de la puesta en servicio, en línea con la clave del instalador. Si hay observaciones, se corrige la misma declaración. «RIC N°19, 9.1 y 9.2»"},
{t:"Inscripción y suministro",r:"SEC → cliente → distribuidora",d:"Documento de inscripción",x:"La SEC entrega un documento que sirve para pedir el suministro a la distribuidora y para trámites municipales. «RIC N°19, 9.2.11»"}
];

const PRUEBAS=[
{t:"Continuidad del conductor de protección y equipotenciales",inst:"Medidor de continuidad (IEC 61557)",met:"Fuente de 4 a 24 V en vacío (CC o CA) con al menos 0,2 A, entre la barra de tierra y cada enchufe, centro y masa.",ac:"Continuidad en todos los puntos",ref:"«RIC N°19, 7.2»"},
{t:"Resistencia de aislación",inst:"Megóhmetro (IEC 61557-2)",met:"Sin tensión y con los aparatos desconectados, 500 V CC durante 1 minuto, entre fases, fase–neutro, fase–protección y neutro–protección. Con equipos electrónicos, fase y neutro unidos.",ac:"≥ 0,5 MΩ (circuitos hasta 500 V) · MBTS: 250 V → ≥ 0,25 MΩ · sobre 500 V: 1.000 V → ≥ 1,0 MΩ",ref:"«RIC N°19, 7.3 y Tabla 19.1»"},
{t:"Resistencia de puesta a tierra",inst:"Telurómetro",met:"Método de caída de potencial: electrodo desconectado, pica de potencial al 62 % de la distancia a la de corriente; repetir en otra dirección. La pinza solo sirve para inspeccionar sistemas existentes.",ac:"≤ 20 Ω (hasta 80 Ω solo con las condiciones del punto 6.2)",ref:"«RIC N°06, 6.1 y Anexo 6.3»"},
{t:"Protección diferencial",inst:"Comprobador de diferenciales (IEC 61557-6)",met:"Se aumenta una corriente de fuga entre un conductor activo y la masa (o entre dos activos) hasta que el diferencial abra. El botón «T» no reemplaza esta prueba.",ac:"Debe abrir con una corriente menor que IΔn (30 mA)",ref:"«RIC N°19, 7.7 y Anexo 19.3»"},
{t:"Polaridad",inst:"Multímetro / probador",met:"Comprobar que todos los interruptores de un polo estén conectados solo a la fase.",ac:"Sin interruptores en el neutro",ref:"«RIC N°19, 7.8»"}
];

/* Casos prácticos resueltos (cálculos generados por código para que coincidan) */
const CASOS=[
{id:"c60",t:"Vivienda 60 m² (monofásica)",desc:"2 dormitorios (11 y 9 m²), living-comedor 20 m² (perímetro 18 m), cocina, baño, lavadero.",
 tipo:"mono",Lal:12,cos:1,
 circ:[{c:"C1",u:"Alumbrado (10 centros)",p:1000,tipo:"luz",dr:"DR1",L:18},{c:"C2",u:"Enchufes dormitorios y living (8)",p:2000,tipo:"enc",dr:"DR1",L:20},{c:"C3",u:"Cocina y lavadero (exclusivo)",p:2500,tipo:"coc",dr:"DR2",L:14}],
 especiales:[],met:"A1",notas:["3 circuitos: cumple el mínimo para ≥ 30 m² «RIC N°10, 5.2 b)».","Dormitorio de 11 m² → 2 centros «RIC N°10, 5.2 a)»; living 18 m de perímetro → 3 enchufes.","Cocina: 3 enchufes + lavadero 1 en circuito exclusivo de 16 A «RIC N°10, 5.2 c) y d)»."]},
{id:"c100",t:"Vivienda 100 m² con horno (9,7 kW, alcance clase D)",desc:"3 dormitorios, living-comedor, cocina con horno eléctrico, 2 baños y lavadero. Potencia instalada de 9,7 kW: está dentro del tipo F (≤ 10 kW) de la licencia clase D.",
 tipo:"mono",Lal:20,cos:1,
 circ:[{c:"C1",u:"Alumbrado sector 1",p:1000,tipo:"luz",dr:"DR1",L:20},{c:"C2",u:"Alumbrado sector 2",p:1000,tipo:"luz",dr:"DR1",L:24},{c:"C3",u:"Enchufes dormitorios",p:1500,tipo:"enc",dr:"DR1",L:22},{c:"C4",u:"Enchufes living-comedor",p:1500,tipo:"enc",dr:"DR2",L:18},{c:"C5",u:"Cocina y lavadero (exclusivo)",p:2500,tipo:"coc",dr:"DR2",L:15},{c:"C6",u:"Horno eléctrico (circuito adicional)",p:2200,tipo:"coc",dr:"DR2",L:12}],
 met:"A1",notas:["Cada diferencial con 3 circuitos como máximo «RIC N°10, 5.1.3.7».","El horno lleva circuito adicional independiente de 16 A como mínimo «RIC N°10, 5.2».","La memoria explicativa no es obligatoria porque no supera 10 kW «RIC N°18, 6.2.1»."]},
{id:"c200",t:"Vivienda 200 m² con inducción y cargador VE (trifásica) — ejercicio fuera del alcance clase D",desc:"Supera los 10 kW del tipo F: la debe declarar un instalador de clase superior y requiere memoria explicativa. Se incluye solo como ejercicio de cálculo. 4 dormitorios, cocina de inducción 7,4 kW, cargador de vehículo eléctrico 7,4 kW (modo 3), horno 3 kW. Se proyecta empalme trifásico 380/220 V para equilibrar cargas.",
 tipo:"tri",Lal:30,cos:1,
 circ:[{c:"C1",u:"Alumbrado 1",p:1100,tipo:"luz",dr:"DR1",L:22,f:"L3"},{c:"C2",u:"Alumbrado 2",p:1100,tipo:"luz",dr:"DR1",L:26,f:"L3"},{c:"C3",u:"Alumbrado 3",p:1100,tipo:"luz",dr:"DR1",L:28,f:"L3"},{c:"C4",u:"Enchufes 1",p:2000,tipo:"enc",dr:"DR2",L:20,f:"L3"},{c:"C5",u:"Enchufes 2",p:2000,tipo:"enc",dr:"DR2",L:24,f:"L3"},{c:"C6",u:"Enchufes 3",p:2000,tipo:"enc",dr:"DR2",L:26,f:"L3"},{c:"C7",u:"Enchufes 4",p:2000,tipo:"enc",dr:"DR3",L:18,f:"L3"},{c:"C8",u:"Cocina y lavadero",p:2500,tipo:"coc",dr:"DR3",L:15,f:"L3"},{c:"C9",u:"Horno 3 kW",p:3000,tipo:"esp",dr:"DR3",L:12,f:"L3"},{c:"C10",u:"Cocina de inducción 7,4 kW",p:7400,tipo:"esp100",dr:"DR4",L:14,f:"L2"},{c:"C11",u:"Cargador VE 7,4 kW (modo 3)",p:7400,tipo:"esp100",dr:"DR5",L:20,f:"L1"}],
 met:"A1",notas:["La Tabla 3.1 solo se aplica al alumbrado «RIC N°03, 6.3». La inducción y el cargador se toman al 100 % (criterio conservador); el cargador se rige por el «RIC N°15».","El resto de la carga se agrupa en L3 y se le aplica la Tabla 3.1. Reparto por fases: L1 VE, L2 inducción, L3 resto.","Cargador VE: circuito exclusivo según «RIC N°15» (pliego fuera del perfil Clase D).","Demanda del resto en una sola fase: se recomienda en obra repartir los circuitos de uso general entre fases para equilibrar mejor."]}
];

const CHECKLIST=[
["Empalme","Protección del empalme ≥ 25 A y acorde a la demanda «RIC N°10, 5.2»","Medidor en la fachada, visible desde la calle, ≤ 15 m de la puerta «RIC N°01, 7.2»"],
["Tablero","IP según ubicación «RIC N°02, 6.1.21»","Cuadro de circuitos y unilineal adheridos «RIC N°02, 5.3.6»","No está en dormitorio, baño, lavadero ni closet «RIC N°10, 5.1.3.2»","Comandos entre 0,45 y 2,0 m «RIC N°02, 6.1.22»","Barras N y PE separadas e identificadas","Peine sin recortes «RIC N°02, 6.2.4.3»","Rotulación de circuitos","Reserva 25 % «RIC N°02, 6.1.16.3»","Luz piloto (si > 3 circuitos) «RIC N°02, 6.2.14»"],
["Protecciones","Diferencial ≤ 30 mA en circuitos de alumbrado/enchufes «RIC N°10, 5.1.3.5»","Máx. 3 circuitos por diferencial «RIC N°10, 5.1.3.7»","In acorde a la sección (In ≤ Iz')","Curvas adecuadas «RIC N°10, 5.1.4.2»"],
["Conductores y canalización","Colores «RIC N°04, 5.32»","Secciones mínimas «RIC N°04, 5.4»","Llenado ≤ 33 % «RIC N°04, Tabla 4.21»","Recorridos horizontales a 0,30 / 0,20 m «RIC N°04, 7.16.1.16»","Uniones solo en cajas registrables"],
["Puntos","Enchufes de alvéolos protegidos y capacidad ≥ protección «RIC N°10, 5.1.2.8 y 5.1.2.9»","Centros con PE «RIC N°10, 5.1.2.12»","Interruptor en la fase; fase al centro del portalámpara","Cantidades mínimas por recinto «RIC N°10, 5.2»"],
["Tierra","Resistencia ≤ 20 Ω (80 Ω con 6.2) «RIC N°06»","Camarilla de registro Ø ≥ 160 mm o caja 30 × 30 cm «RIC N°06, 5.15»","Esquema TN-S «RIC N°10, 5.2 f)»"],
["Ensayos","Continuidad PE «RIC N°19, 7.2.1»","Aislación ≥ 0,5 MΩ a 500 V CC «RIC N°19, Tabla 19.1»","Diferenciales con comprobador: abren con menos de 30 mA «RIC N°19, Anexo 19.3»","Polaridad","Protocolo firmado"]
];

const ENLACES=[
["Superintendencia de Electricidad y Combustibles (SEC) — normativa y pliegos RIC vigentes","https://www.sec.cl"],
["Ley Chile (Biblioteca del Congreso Nacional) — buscar «Decreto 8 de 2019, Ministerio de Energía»","https://www.bcn.cl/leychile"],
["Diario Oficial — publicaciones de resoluciones SEC","https://www.diariooficial.interior.gob.cl"],
["Ministerio de Energía","https://energia.gob.cl"]
];

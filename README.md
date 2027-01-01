# Cancionero Bethel

Cancionero digital (PWA) para el equipo de música: acordes en formato ChordPro,
partituras de batería y de metales (texto, PDF o imágenes) y listas por evento compartidas.
Se instala como una app en iPhone, iPad y Android y funciona sin conexión.

**App:** https://musicos-bethel.github.io/cancionero/

**Titularidad:** la app y este repositorio pertenecen a la iglesia, en la organización de GitHub
[Musicos-Bethel](https://github.com/Musicos-Bethel). La mantiene Nathanael (`dnathanospina`) junto con el
líder de banda; ambos son propietarios de la organización.

## Qué hace

- **Tres secciones:** *Voces e instrumentos*, *Batería* y *Metales*. En Metales hay un segundo selector, *Saxofón* | *Trompeta*. Se cambia con el selector de arriba.
- **Cambios al día sin pulsar nada:** además de al abrirse, la app busca cambios en OneDrive al volver a ella (si ha pasado más de un minuto) y cada 5 minutos mientras está abierta. No interrumpe una canción abierta y solo avisa si algo cambió.
- **Listas por evento** («Culto dominical», «Pascua»…) con fecha. La del próximo evento aparece destacada al abrir la app. Cada lista muestra la parte de cada sección de las mismas canciones; si un instrumento no tiene partitura de una canción, se abre la de voces con un aviso.
- **Metales con transposición:** saxofón y trompeta leen en otro tono que el de concierto. La app pasa el tono de la lista al tono escrito del instrumento (ver «Metales»).
- **ChordPro:** acordes encima de la letra, coros destacados, comentarios, tablaturas o ritmos de batería, tempo y compás.
- **Archivos `.txt`** con acordes encima de la letra: se convierten automáticamente.
- **Transponer** ± semitonos y **capo** (muestra las formas que se tocan y el tono que suena), en notación **americana (C D E)** o **latina (Do Re Mi)**. Se recuerda por canción y por lista; si el líder cambia el tono de esa canción en la lista, el ajuste de cada dispositivo se descarta y manda el tono nuevo para todos (`src/lists/key-pref.js`).
- **Solo letra** para cantantes, **tamaño de letra**, **modo oscuro**.
- **PDF e imágenes página a página.** Deslizando a la izquierda pasas a la página siguiente; desde la última, a la siguiente canción de la lista (y al revés). Muestra la página (1/3) y avisa de cuál es la siguiente canción. El pellizco con dos dedos solo hace zoom. También hay vista *Continuo* con desplazamiento automático.
- **Batería y metales en tablet (iPad):** las partituras PDF o de imágenes se abren a pantalla completa, cada página entera en la pantalla y siempre página a página; cada pulsación del pedal (o cada deslizamiento) pasa a la página siguiente, sin bajar antes. En el móvil se ven como siempre.
- **Botón «atrás»:** el de la app y el de Android (o el gesto de iPhone) llevan al mismo sitio. Al guardar o cancelar en un editor se vuelve a la pantalla de antes sin dejar el editor en el historial, así que no hay bucles.
- **Deslizar entre canciones** de una lista también en las de texto: solo un gesto claramente horizontal, sin estorbar el desplazamiento ni la selección de texto.
- **Pantalla completa:** oculta las barras y un toque las muestra. Mientras dura, arriba a la derecha hay siempre un botón redondo («Salir de pantalla completa») que devuelve la canción a pantalla normal en la misma página, con las barras y el botón atrás. En el iPad, la siguiente partitura de batería o metales vuelve a abrirse a pantalla completa. En Android usa la pantalla completa del sistema; en iPhone, donde las PWA no pueden, se oculta la interfaz de la app.
- **Desplazamiento automático** con velocidad ajustable. Un toque en la partitura muestra u oculta los controles.
  - Si la canción tiene duración (`{time: 6:58}` de SongBook), empieza en **Auto**: la velocidad se calcula para recorrerla entera en ese tiempo. En «Más» se puede volver a Auto.
  - Cada canción recuerda su velocidad en el dispositivo, y la última elegida es la inicial de las demás (no vuelve a un valor fijo, como hace SongBook en el iPad).
- **Metrónomo** (botón junto a «Escuchar»): suena al tempo de la canción (`{metronome}` o `{tempo}`; en una partitura PDF, el de su canción de voces) y marca el primer tiempo del compás. Se ajusta con − y + y cada canción recuerda su tempo. Un punto dorado marca el pulso aunque se oculten los controles. Funciona sin conexión; en iPhone no suena con el interruptor de silencio puesto.
- **Pedal Bluetooth:** AvPág/↓ baja la pantalla (al final pasa a la siguiente canción de la lista), RePág/↑ sube, →/← cambian de canción, Espacio inicia o pausa el desplazamiento. En PDF/imágenes, el pedal pasa página y después canción. Las teclas se pueden cambiar en Ajustes.
- **Categorías** en Canciones, con su número de canciones (ver más abajo).
- **Tono de cada canción** a la derecha en la lista de Canciones, como en las listas de Inicio: el de `{key}` o, si falta (lo normal en SongBook), el del primer acorde; con `{capo}`, el que suena. Es el mismo que aparece al abrirla.
- **La lista de Canciones no pierde el sitio** al volver de una canción, aunque entretanto se haya editado o la página se haya recargado (actualización, permiso de Microsoft del modo líder): la posición se guarda en `sessionStorage`.
- **Escuchar:** cada canción puede tener su enlace, y cada lista tiene «Escuchar la lista» para preparar el ensayo. La app nunca navega al enlace: en Android se abre en Chrome (o en la app de YouTube); en iPhone/iPad, iOS lo abre en una ventana de Safari por encima de la app, y al cerrarla se sigue en la canción.
- **Vuelve donde estabas:** si el sistema cierra la app mientras se escucha un enlace o se usa otra app, al abrirla antes de 30 minutos vuelve a la canción o lista abierta, y «atrás» lleva a la lista de la que se venía (`src/features/resume.js`). Pasado ese tiempo empieza en Inicio.
- **La pantalla no se apaga** mientras hay una canción abierta.
- **Copia de seguridad** de los ajustes personales y de los archivos importados.
- **Modo líder con PIN** para crear, editar, duplicar y borrar las listas desde el móvil (ver más abajo).
- **Editor de canciones** (modo líder): crear y editar canciones de voces en ChordPro como en SongBook (botones de códigos, acordes de la canción a un toque, colores) o con los acordes encima de la letra, con vista previa.
- **Editor de hojas de batería** (modo líder): ritmos en cuadrícula que se rellenan tocando las casillas y hoja de ruta por secciones. Se guardan en ChordPro.
- **Importar canciones a un solo dispositivo** (también exportaciones de SongBook y carpetas en .zip), para probar con canciones reales sin subirlas a ningún sitio.
- **Actualizaciones automáticas:** una versión nueva se instala sola, salvo si hay una canción abierta o una lista a medio editar; en ese caso espera hasta que se cierre.

## Estructura de la carpeta compartida

```
Cancionero/
├── Voces/                    canciones de voces e instrumentos
│   ├── Castillo fuerte.cho
│   └── ...
├── Bateria/                  mismo nombre = versión de batería de esa canción
│   ├── Castillo fuerte.pdf
│   ├── Himno nuevo/          una subcarpeta con imágenes = una canción de varias páginas
│   │   ├── 1.jpg
│   │   └── 2.jpg
│   └── ...
├── Metales/
│   ├── Saxofon/              partituras de saxofón (mismo nombre que la canción de voces)
│   ├── Trompeta/             partituras de trompeta
│   └── Doxologia.pdf         fuera de Saxofon/Trompeta = «general», la ven los dos
└── Listas/
    ├── 2026-11-15 Domingo.txt
    └── 2027-03-28 Pascua.txt
```

También puede haber una carpeta `Enlaces/` (ver «Enlaces para escuchar»).

Formatos admitidos: `.cho`, `.pro`, `.chordpro`, `.chopro`, `.crd`, `.txt`, `.pdf`, `.jpg`, `.png`, `.webp`, `.gif`.
Dentro de `Voces/`, `Bateria/`, `Metales/Saxofon/` y `Metales/Trompeta/` puedes crear subcarpetas (por ejemplo `Himnos/`): cada subcarpeta es una categoría.
La carpeta de cada instrumento se reconoce aunque se llame «Saxofón», «Sax alto», «Trompetas»…

### Códigos de SongBook

La app lee las canciones de SongBook tal como están, sin tocar los archivos:

- `{c: Coro } {soh} 2x {eoh}`: el texto entre `{soh}` y `{eoh}` sale resaltado («2x») en una etiqueta roja, para que los cantantes la vean; también dentro de la letra.
- `{c: Coro }` justo antes de `{soc}` se usa como nombre del coro: «Coro» sale una sola vez.
- `{metronome: 136}` es el tempo y `{time: 6:58}` la duración (en SongBook, `{time}` con dos puntos no es el compás). `{musicpath}` se ignora.
- Los acordes no separan la letra: solo se aparta una palabra cuando dos acordes chocarían, y una línea solo de acordes (Intro, Solo) sale en una fila.

### Categorías

No están fijas en el código: se generan a partir de los archivos.

- **Etiquetas de SongBook:** `{tag: Himnos}`. Puede haber varias directivas `{tag}`, y una canción puede estar en varias categorías. También se entienden `{category}`, `{categories}`, `{keywords}`, `{x_tag}` y `{x_sbp_tags}`, con valores separados por comas o punto y coma.
- **Subcarpetas**, como organiza SongBook las suyas: `Voces/Navidad/Noche de paz.cho`.
- **«Todas» y «Sin categoría»** se añaden solas. Orden: «Todas», las categorías en el orden que elija el líder y al final «Sin categoría». Si el líder no lo ha cambiado: alfabético, con las de canciones que no se usan («No Usadas», «Sin usar»…) detrás.
- **Gestionarlas (modo líder):** *Canciones → Categorías*. Se ordenan arrastrando (vale sin conexión; se sube después), se crean, se les cambia el nombre, se les añaden canciones y se eliminan si están vacías.
  - Son **carpetas de verdad** en OneDrive, para que SongBook vea lo mismo. Al cambiar el nombre se renombran sus carpetas (voces, batería y metales) y se corrige la etiqueta en las canciones que la lleven.
  - Añadir una canción la **mueve**: sale de la categoría de su carpeta (o de su primera etiqueta, si está suelta). Las demás etiquetas se respetan; para tenerla en varias, se añaden en «Editar canción».
  - El orden se guarda en `Cancionero Bethel/categorias.json`, que también recuerda las categorías aún vacías (los músicos no las ven).
  - Nunca se sobrescribe otra canción ni se borra una carpeta con algo dentro. Código: `src/library/categories.js`, `category-order.js` y `category-actions.js`; pantallas en `src/views/categories.js`.
- **Batería y metales:** heredan las categorías de su canción de voces, porque un PDF no puede llevar etiquetas.

### Emparejar voces, batería y metales

1. **Mismo nombre de archivo** en `Voces/` y en `Bateria/` o `Metales/…`. La extensión puede ser distinta, y no importan tildes, mayúsculas ni espacios de más.
2. Solo para batería, si los nombres no coinciden, añade al archivo de voces:
   `{x_bateria: Nombre del archivo de batería}`
3. En metales, la partitura del instrumento gana a la «general» si las dos tienen el mismo nombre.

Desde una canción, el menú «Más» ofrece «Ver versión de…» para pasar a las demás partes.

En *Ajustes → Revisión de nombres* se ven las canciones sin pareja y las de las listas que no se encuentran.

### Formato de las listas

Un archivo de texto en `Listas/`. Se puede editar desde la app de OneDrive en el móvil:

```
nombre: Culto dominical
fecha: 2026-11-15
hora: 11:00
notas: Santa cena al final

Castillo fuerte | tono: D
Santo santo santo | tono: Eb | notas: estrofa 2 solo piano
Amazing Grace
```

- **Cabecera:** `nombre`, `fecha` (`AAAA-MM-DD` o `DD/MM/AAAA`), y de forma opcional `hora`, `lugar` y `notas`. Si falta el nombre o la fecha, se toman del nombre del archivo (`2026-11-15 Domingo.txt`).
- **Canciones:** una por línea, con el nombre del archivo o el título. Si pones `tono`, la app transpone para todos. Las líneas que empiezan por `#` son comentarios.

### Enlaces para escuchar

Se puede indicar el enlace de tres maneras; la app entiende todas:

1. **En la canción:** `{x_youtube: https://www.youtube.com/watch?v=…}`. También `{youtube}`, `{link}` y `{url}`.
2. **Un archivo con muchas canciones** en `Enlaces/` (`.txt`, `.csv` o `.md`), una por línea:
   ```
   Castillo fuerte | https://www.youtube.com/watch?v=…
   Santo santo santo; https://youtu.be/…
   ```
   También vale el nombre en una línea y el enlace en la siguiente.
3. **Un archivo por canción** en `Enlaces/` con el mismo nombre: `.url` (acceso directo de Windows), `.webloc` (Mac) o `.txt` con el enlace dentro.

«Escuchar la lista» reproduce seguidas todas las canciones de YouTube (hasta 50) o permite abrirlas una a una.
La batería y los metales usan el enlace de su canción de voces.

## Metales: saxofón y trompeta

Son instrumentos transpositores: la nota escrita no es la que suena. Los tonos de las listas y de las
canciones de voces son **de concierto**, así que la app los convierte:

| Instrumento | Afinación | El tono escrito es |
|---|---|---|
| Trompeta | Si♭ | 2 semitonos más agudo (lista en D → se lee en E) |
| Saxofón alto / barítono | Mi♭ | 9 semitonos más agudo (lista en D → se lee en B) |
| Saxofón tenor / soprano | Si♭ | como la trompeta |

- La afinación del saxofón se elige en *Ajustes → Saxofón* (por defecto Mi♭, alto).
- **Partituras de metales en ChordPro:** se escriben en el tono del instrumento (`{key: …}` es el tono escrito). Si la lista pide otro tono, la app transporta.
- **Sin partitura propia:** se muestra la canción de voces con los acordes ya transportados para el instrumento, con el aviso «Sin partitura de saxofón/trompeta».
- PDF e imágenes no se transportan.

## Modo líder y editor de listas

En *Listas → Editar listas* (o en Ajustes) se introduce el PIN de líder. El modo líder se mantiene en ese
dispositivo hasta que se cierra la app.

- **Nueva lista:** con la plantilla «Domingo» (próximo domingo a la hora configurada en Ajustes, por
  defecto las 11:00) o «Evento especial». Tiene nombre, fecha, hora y una nota.
- **Canciones:** se añaden desde el cancionero con el buscador, el selector «Voces | Batería» y las categorías de cada sección (una hoja de batería entra en la lista como su canción de voces si la tiene). Se reordenan arrastrando
  por el asa ⋮⋮. A cada una se le puede fijar el tono del evento y una nota. Se ve si tiene versión de
  batería y enlace para escuchar.
- **Transportar desde la canción (líder):** en modo líder, si la canción se abrió desde una lista, los botones de transportar de la barra de abajo cambian el tono de esa canción **en esa lista** para todos los dispositivos (se guarda como `tono:` en el `.lista`, igual que con el botón «Tono» del editor). La canción original no cambia. Tocar el tono vuelve al original de la canción. Fuera del modo líder, transportar solo afecta a ese dispositivo (`listKeyFor`/`listWithKey` en `src/lists/key-pref.js`).
- **Duplicar, editar y borrar** (con confirmación) desde la página de cada lista.
- **Guardar** escribe `Listas/AAAA-MM-DD Nombre.txt` en el formato de texto de arriba.
- **Sin conexión:** lo guardado queda «pendiente de subir» y se sube solo al recuperar la conexión. Si
  otra persona cambió la misma lista mientras tanto, aparece un conflicto con tres opciones: quedarse con
  su versión, sobrescribir con la mía o guardar la mía como copia.
- **Si se cierra la app a mitad de una edición,** al volver se ofrece recuperar los cambios.

### Editor de canciones (voces)

- **Crear:** *Canciones → Nueva canción* (solo en modo líder y en la sección Voces).
- **Editar:** en una canción de texto, menú «Más» → «Editar canción».
- **Campos:** título, autor, tono, tempo, compás, duración, categorías (con sugerencias de las existentes) y enlace para escuchar. Se respetan las directivas de SongBook: el autor en `{subtitle}`, el tempo en `{metronome}` y la duración en `{time: 6:58}`.
- **Tres vistas** (la app recuerda la última de este dispositivo):
  - **ChordPro** (por defecto), como el editor de SongBook: el acorde va entre corchetes justo antes de su sílaba (`[G]Castillo`). Colores: acordes en dorado, códigos en gris, repeticiones resaltadas. Barra fija encima del texto:
    - **Sección:** añade `{c: Coro}`, `{c: Intro}`… antes de la línea del cursor.
    - **Coro:** rodea las líneas seleccionadas con `{soc}` … `{eoc}`.
    - **2x:** añade `{soh}2x{eoh}` con «2x» seleccionado para cambiarlo.
    - **Más códigos:** comentario, estrofa, puente, tablatura o ritmo, cuadrícula.
    - **Acordes:** primero los que ya tiene la canción y después los de la tonalidad; al tocarlos se ponen donde está el cursor. «+ Acorde» para uno nuevo. El teclado del móvil no se cierra y «deshacer» funciona.
  - **Acordes encima:** como en papel (letra monoespaciada). «Estrofa 1», «Coro», «Puente»… en una línea sola son secciones. También se aceptan `[acordes]` dentro de la letra y directivas `{…}`.
  - **Vista previa:** con el lector real.
- **Formato:** se guarda siempre en ChordPro (`.cho`). Las líneas con acordes demasiado juntos para ponerlos encima se dejan en ChordPro para no moverlos de su sílaba.
- **Dónde se guarda** (tarjeta «Guardar en», encima de los botones):
  - **Canción nueva:** en **OneDrive** (por defecto) o **solo en este dispositivo**. En OneDrive se elige la
    carpeta (la del cancionero o una de sus categorías: Alabanzas, Himnos…; se propone la que coincida con
    sus categorías) y se guarda como `.pro`, como el resto de la biblioteca de SongBook. La categoría que ya
    da la carpeta no se repite como `{tag}`. No deja crear otra con el mismo título.
  - **Canción de OneDrive:** se guarda en su mismo archivo, solo si nadie la ha cambiado desde la última
    actualización (si no, avisa y no pisa nada; OneDrive guarda las versiones anteriores). Un `.txt` pasa a
    `.pro` en la misma carpeta y el `.txt` va a la papelera.
  - **Canción del dispositivo** (sale como «Local»): se guarda en el dispositivo y tiene **«Subir a
    OneDrive»** (pide la carpeta). Si era una copia de una canción de OneDrive, la sube en su lugar.
  - **Sin conexión:** ofrece guardarla en el dispositivo y subirla después.
  - En la demostración, «OneDrive» es la OneDrive simulada del dispositivo.
  - «Exportar .cho» descarga o comparte el archivo.
- **Canciones compartidas:** editar una crea una copia en el dispositivo con el mismo nombre de archivo, que la sustituye allí (las listas y la batería la siguen encontrando). «Volver a la versión compartida» la deshace.
- **Borrador** automático con recuperación, como en el editor de listas. «Borrar importadas» no borra las canciones creadas con el editor.

### Editor de hojas de batería

- **Crear:** *Canciones → Batería → Nueva hoja de batería*, o desde una canción de voces sin batería: menú «Más» → «Crear hoja de batería» (ya sale con su título y tempo, para que queden emparejadas).
- **Editar:** en una hoja de batería de texto, menú «Más» → «Editar hoja de batería».
- **Datos:** canción (con sugerencias de los títulos de voces; avisa de si quedará emparejada), descripción, tempo y compás.
- **Ritmos como cuadrícula:** una fila por instrumento y una casilla por paso. Al tocar una casilla se pone un golpe; otra vez, un acento; otra, se quita. Se elige el número de tiempos (1–8) y la subdivisión (negras, corcheas, tresillos, semicorcheas, sextillos); al cambiarla se conservan los golpes que caen en el mismo sitio. Instrumentos: plato, ride, charles, charles con el pie, toms, caja, aro, tom base y bombo. Cada ritmo se puede duplicar.
- **Hoja de ruta:** las partes de la canción en orden (sección, ritmo y compases, nota), reordenables arrastrando. Botones para añadir Intro, Estrofa, Coro, Puente… y para poner el nombre de un ritmo.
- **Vista previa y ChordPro**, como en el editor de canciones. Lo que el editor no entiende (un coro con texto, una tablatura que no es de batería) se conserva tal cual.
- **Formato** (ChordPro, se abre también en SongBook como tablatura):
  ```
  {title: Castillo fuerte}
  {tempo: 76}
  {time: 4/4}

  {start_of_tab: Ritmo A · estrofas}
         1 & 2 & 3 & 4 &
  Ch   | x x x x x x x x |
  Caja | . . o . . . o . |
  Bom  | o . . . o . . . |
  {end_of_tab}

  {c: Estrofa 1 · Ritmo A · 8 compases}
  {ci: Entrar suave}
  ```
  `x` platos, `o` tambores y bombo, en mayúscula con acento, `.` nada. También se leen cuadrículas sin espacios (`HH|x-x-x-x-|`).
- **En el lector** los ritmos se ven como cuadrícula (× platos, ● tambores, acentos en dorado) en lugar de texto monoespaciado.
- **Dónde se guarda:** igual que las canciones de voces (OneDrive o este dispositivo, «Subir a OneDrive»,
  borrador automático). En OneDrive va a la carpeta de batería (`Partituras batería`) como `.pro`.

### PIN

- **Dónde se guarda:** en `ajustes-lider.json`, junto a las listas. El archivo no contiene el PIN, sino
  una huella PBKDF2-SHA256 con sal y 310 000 iteraciones. El PIN nunca está en el repositorio.
- **Cómo se crea y cambia:** la primera vez, el líder lo crea desde la app; después se cambia en Ajustes.
- **Límites:** tiene un mínimo de 6 dígitos y, tras 5 intentos fallidos, hay que esperar 30 segundos.
- **Qué no protege:** el PIN evita cambios por error o sin permiso desde la app, pero no protege los
  archivos. Quien tenga permiso de edición en la carpeta compartida puede editarlos directamente en
  OneDrive, y quien tenga el archivo podría averiguar un PIN corto por fuerza bruta (lento, pero posible).

### Dónde se escribe

Desde el plan B (30/11/2026, cada músico con su propia cuenta; ver «Cuentas propias y carpeta
compartida»), listas y PIN van **dentro de la carpeta del cancionero**, en la subcarpeta
`Cancionero Bethel/` (`WRITE_TARGET.appDir` en `src/config.js`), para que todos los vean:

- `Cancionero Bethel/Listas/<nombre>.lista`: las listas. La extensión `.lista` (`WRITE_TARGET.listExt`)
  es para que SongBook no las tome por canciones; dentro son el mismo texto de siempre.
- `Cancionero Bethel/ajustes-lider.json`: el PIN.
- `Cancionero Bethel/categorias.json`: el orden de las categorías y las que aún están vacías.

La app usa rutas «lógicas» (`Listas/….txt`, `ajustes-lider.json`, `categorias.json`) y el origen de datos las traduce, así
que el editor no cambia. Antes estaban en `Aplicaciones/Cancionero Bethel/` de la cuenta de la iglesia:
la primera vez que esa cuenta actualiza con permiso de escritura y la subcarpeta está vacía, se copian
solas (sin borrar las antiguas). `songs: true` permite además crear, guardar y eliminar canciones y
gestionar las carpetas de categorías desde el modo líder.

### Estructura de carpetas configurable

En *Ajustes → Carpetas en OneDrive* se indica la carpeta del cancionero y dónde están las canciones de
voces, las partituras de batería y los enlaces. Si las canciones de voces se dejan vacías, toda la
carpeta cuenta como voces y sus subcarpetas son categorías, como las organiza SongBook. Así no hace falta
reorganizar la biblioteca. «Ver carpetas de OneDrive» enseña las carpetas de la raíz para elegir la del
cancionero con un toque; si la carpeta no existe, la app lo dice y propone las que hay.

**Por defecto** está puesta la biblioteca real de la iglesia (23/11/2026): carpeta `Cancionero` en la raíz
de OneDrive (antes «SongBook»), voces vacío (las subcarpetas Alabanzas, Himnos, Navidad, No Usadas… son
categorías y las canciones sueltas van a «Sin categoría») y batería en `Partituras batería`. En los
móviles que ya tenían carpetas guardadas se revisa campo a campo: el que siga con el valor por defecto
anterior (`Voces`, `Bateria`) pasa al nuevo, y el que alguien cambió a mano se respeta. Al cambiar las carpetas, lo
ya descargado se vuelve a clasificar (por ejemplo, «Partituras batería» pasa de categoría de voces a la
sección Batería) sin descargarlo otra vez. Los archivos de acordes de SongBook (`Guitar.chords.txt`)
y las listas de SongBook (`.lst`) no se muestran como canciones.

En *Ajustes → OneDrive* se ve cuántos archivos hay y cuántos usa la app, con ejemplos de los que no usa:
si no usa ninguno, las carpetas no encajan.

## Conexión con OneDrive

*Ajustes → Biblioteca → Origen → OneDrive*, o el enlace que manda el líder. Cada músico inicia sesión con
**su propia cuenta de Microsoft** (en la página de Microsoft: la contraseña nunca pasa por la app) y la
app descarga la biblioteca de la carpeta compartida. Después funciona sin conexión con lo descargado,
como con la demostración.

### Cuentas propias y carpeta compartida (plan B, 30/11/2026)

Antes todos entraban con la cuenta de la iglesia, y su verificación en dos pasos pedía el código a menudo.
Ahora:

- **La carpeta `Cancionero` sigue en la OneDrive de la iglesia.** El líder la comparte en OneDrive con
  personas concretas: «Puede ver» los músicos y «Puede editar» quien prepara listas o canciones. Cada
  músico necesita una cuenta de Microsoft (Outlook/Hotmail, o creada gratis con su Gmail en
  signup.live.com): compartir con un Gmail sin cuenta de Microsoft no sirve.
- **Cómo encuentra la app la carpeta** (`src/sources/onedrive.js`, `resolveRoot`), por este orden:
  1. La carpeta compartida guardada en Ajustes (`settings.sharedFolder`: unidad e Id. de la carpeta).
     Se guarda con el **enlace para los músicos**: en *Ajustes → OneDrive*, la cuenta dueña de la carpeta
     ve «Copiar enlace para los músicos» (`#/ajustes?unidad=…&carpeta=…&nombre=…`,
     `src/sources/shared-link.js`). Al abrirlo, la app ofrece conectar y pide entrar con la cuenta
     propia. También se puede pegar en *Ajustes* («Pegar enlace»), útil en iPhone, donde la app instalada
     no comparte datos con Safari; vale el enlace de la app o el de OneDrive (se resuelve con
     `/shares/{enlace}/driveItem`). Los Id. no dan acceso por sí solos y nunca están en el repositorio.
  2. Si no, la carpeta `layout.root` («Cancionero») de la propia OneDrive: es la de la cuenta de la
     iglesia, o un acceso directo «Añadir a Mis archivos» a la carpeta compartida (`remoteItem`).
  Todas las direcciones van por `/drives/{unidad}/items/{carpeta}:/ruta:`, igual para la propia y la
  compartida. No se usa `sharedWithMe` (Microsoft la ha retirado).
- **Permisos:** `Files.Read.All` para todos (leer lo compartido); al entrar en modo líder, si la sesión no
  puede escribir, la app explica que Microsoft tiene que dar permiso y pide `Files.ReadWrite.All` una
  vez (`grantWrite`). La sesión recuerda si puede escribir (`session.write`, según el `scope` que
  devuelve Microsoft). En *Ajustes → OneDrive* se ve «Solo lectura» o «Puede guardar», y en modo líder
  el botón «Permitir guardar». Si OneDrive no deja escribir (sesión de lectura o «Puede ver»), avisa con
  `PermissionError` y los cambios de listas quedan pendientes.
- **Si la carpeta no está compartida con la cuenta**, la actualización avisa: «No se puede abrir la
  carpeta compartida… Pide al líder que la comparta con el correo con el que has entrado»
  (`SharedFolderError`).
- **Pruebas:** `tests/helpers/fake-drive.js` simula la carpeta compartida (`/drives/…`), los accesos
  directos, los enlaces para compartir y una cuenta de solo lectura.

- **Registro en Microsoft Entra** (hecho por el líder de banda el 23/11/2026): solo cuentas personales de
  Microsoft, plataforma SPA, URI de redirección `https://musicos-bethel.github.io/cancionero/`, permisos
  delegados `Files.Read.All` y `Files.ReadWrite.All` (plan B, 30/11/2026: hay que añadirlos en *Permisos
  de API*), `offline_access` y `User.Read` (este lo añade Microsoft solo; sirve para iniciar sesión y
  mostrar la cuenta). Antes se usaban `Files.ReadWrite` y, al principio, `Files.Read` y
  `Files.ReadWrite.AppFolder`; al cambiar, cada móvil ve una vez la pantalla de Microsoft para aceptar el
  permiso nuevo. El Id. de aplicación está en
  `src/config.js` (`ONEDRIVE.clientId`); no es secreto.
- **Inicio de sesión:** OAuth 2.0 con PKCE y redirección a Microsoft (sin bibliotecas externas:
  `src/sources/onedrive-auth.js`). Al volver, la app termina el proceso y limpia la dirección.
- **La sesión dura 24 horas.** Es un límite de Microsoft para las apps web y no se puede alargar. Pasado
  ese tiempo la app sigue funcionando con todo lo descargado; al actualizar avisa («La sesión de OneDrive
  ha caducado») con un botón para volver a entrar. Al pulsar el botón de actualizar con la sesión
  caducada, la app vuelve a entrar sola: primero lo intenta sin enseñar nada (`prompt=none`) y, si
  Microsoft recuerda la cuenta, vuelve al instante; si no, abre la página de Microsoft con la cuenta ya
  puesta. Nunca con una canción abierta. Si Microsoft pide la verificación en dos pasos, conviene marcar
  «No volver a preguntar en este dispositivo» y «Mantener la sesión iniciada».
- **Lectura** (`src/sources/onedrive.js`, Microsoft Graph): recorre la carpeta del cancionero y sus
  subcarpetas, descarga los textos que cambian (por eTag) y los PDF e imágenes de las próximas listas. Los
  archivos se descargan de la dirección temporal que da OneDrive, sin enviar el token.
- **Listas y PIN del modo líder:** en `Cancionero Bethel/` dentro de la carpeta del cancionero (ver
  «Dónde se escribe»), con control de versiones y conflictos como en la demostración. En el resto de la
  carpeta la app solo escribe desde el modo líder: guardar con los editores, borrar canciones y gestionar
  categorías (ver «Categorías»). Una carpeta `Listas` suelta en la carpeta del cancionero no se usa.
- **Eliminar canciones** (modo líder, con OneDrive): en una canción, «Más» → «Eliminar canción». Pide
  confirmación, avisa si está en alguna lista próxima y la borra de OneDrive para todos (va a la papelera
  de OneDrive, que la guarda 30 días). Solo borra ese archivo: la batería o los metales de la misma
  canción no. Si alguien la cambió en OneDrive desde la última actualización, no se borra. Hace falta
  conexión. Si la sesión no puede escribir, avisa y ofrece dar el permiso.
- **Canciones y hojas de los editores** (fase 2c, 26/11/2026): se crean y guardan en la carpeta del
  cancionero (`writeSong`), con If-Match al editar y sin sobrescribir al crear. Ver «Dónde se guarda» en
  los editores.
- **Cambiar de origen** borra del dispositivo la biblioteca del origen anterior, los cambios pendientes y
  la sesión de modo líder (lo importado y lo creado con los editores se queda).
- **Cerrar sesión:** *Ajustes → OneDrive → Cerrar sesión*. Lo descargado se queda.

## Importar canciones reales a un dispositivo

En *Ajustes → Importar canciones a este dispositivo*. Se guardan solo en ese teléfono: no se suben ni
llegan al repositorio, y se pueden borrar desde ahí mismo.

- **Formatos:** `.cho`, `.chopro`, `.chordpro`, `.pro`, `.crd`, `.txt`, PDF, imágenes y **`.zip`**. Sirve,
  por ejemplo, una exportación de SongBook o una carpeta de OneDrive descargada como .zip.
- **Subcarpetas del .zip:** se convierten en categorías. Si el .zip trae carpetas «Voces», «Batería» o
  «Metales» (con «Saxofon» y «Trompeta» dentro), se respetan.
- **Varias canciones en un archivo:** las separadas por `{new_song}` o `{ns}` se importan como canciones
  distintas.
- **Codificación:** se respetan las tildes y la ñ de archivos antiguos (Windows-1252).
- **Si la canción ya existe:** se elige entre reemplazarla u omitirla.

## Demostración

Si en *Ajustes → Origen* está elegida «Demostración» (la opción por defecto), la app usa una biblioteca de demostración
(`public/demo/Cancionero`) con la misma estructura, incluidas partituras de metales de ejemplo
(Castillo fuerte para saxofón y trompeta, Amazing Grace para trompeta). Incluye solo himnos de dominio público:
Lutero/Cabrera, Heber/Cabrera, Newton, Crosby, Ken y Mohr/Fliedner.
El **PIN de líder de la demostración es `123456`**. Lo que se guarda va a una «OneDrive simulada» en el
dispositivo, con las mismas reglas que la real (pendientes sin conexión, conflictos). En Ajustes hay
botones para simular que otra persona cambia una lista y para restablecer la demostración. Tienen categorías de ejemplo, y
el botón «Escuchar» está desactivado porque no hay enlaces reales. Los acordes y las partituras de batería son
arreglos propios. En las listas de demostración, `@domingo` se sustituye por la fecha del próximo
domingo para que siempre haya un evento próximo.

## Diseño

Estilo iOS sobrio, con «liquid glass»:

- **Tipografía del sistema** (San Francisco en Apple, Roboto en Android).
- **Logo de la iglesia** en la cabecera, de una sola tinta: negro en modo claro y blanco en oscuro.
- **Títulos grandes** que se encogen en la barra superior al desplazar.
- **Fondo agrupado** `#F2F2F7` con listas blancas de esquinas redondeadas. Separadores finos y tonalidades en
  texto gris a la derecha («Re», «Mi♭»).
- **Dorado solo como acento:** `#DDA60D` en rellenos (punto del próximo culto, «Empezar», desplazamiento) y
  `#8A6400` en texto y acordes. En oscuro: negro puro, tarjetas `#1C1C1E` y acento `#E8B630`.
- **Cristal:**
  - La barra de pestañas es una cápsula flotante de cristal.
  - En la canción no hay barras fijas: volver, título, Escuchar/Más y los controles (tono, tamaño, solo
    letra) flotan sobre la letra. Se ocultan al desplazar hacia abajo y vuelven al tocar o al subir.
  - El desplazamiento automático es un botón dorado redondo. Capo, velocidad, tamaño de letra, pantalla
    completa y la otra versión están en «Más».
- **Fondos sólidos equivalentes** sustituyen al cristal si el sistema tiene «Reducir transparencia», si el
  navegador no admite `backdrop-filter` o en dispositivos lentos (`deviceMemory ≤ 4`, o `≤ 4` núcleos
  fuera de Apple). Se puede forzar en *Ajustes → Efecto cristal*.
- **Movimiento reducido:** se respeta `prefers-reduced-motion`.
- **Objetivos táctiles** de 44 × 44 px como mínimo en todos los botones, también en tablet. Los que se ven
  más pequeños amplían su zona táctil con un borde invisible (`::after` al final de `base.css`), sin pisar
  nunca al botón de al lado: los sueltos crecen hacia todos los lados; los que van en fila, solo hacia arriba
  y abajo; las sugerencias en varias filas, hasta la mitad del hueco; «Quitar instrumento» del editor de
  batería no crece. Además, `touch-action: manipulation` evita que dos toques rápidos se tomen como doble
  toque para ampliar (pasaba en el iPad).
- **Barra superior:** transparente arriba del todo; al desplazar, opaca y con una línea fina (sin cristal).
  Nada decorativo pasa por detrás de la hora y la batería del sistema: el resplandor dorado de Inicio empieza
  debajo de la barra.

## Logo

- **Archivo:** `public/brand/logo.svg`, vectorizado a partir de una imagen de la iglesia (blanco sobre gris).
- **Configuración:** `src/config.js` → `BRAND.logo` y `BRAND.logoRatio` (ancho / alto del `viewBox`).
- **Color:** se pinta con el color del texto mediante una máscara CSS, así que el SVG debe ser de una sola tinta (el color de relleno da igual).
- **Si se consigue el SVG original:** basta con sustituir el archivo y ajustar `logoRatio`.
- **Sin logo:** con `logo: null` se vuelve a mostrar el nombre «Bethel» en texto (Cabin).
- **Icono de la app:** logo blanco sobre negro con pentagrama dorado y la firma de Bach (Si♭‑La‑Do‑Si♮), PR #34 (`public/favicon.svg` → `scripts/generate-icons.mjs` → `public/icons/`).

## Desarrollo

Requiere Node 22.

```bash
npm install
```

```bash
npm run dev      # http://localhost:5173/cancionero/
```

```bash
npm test         # pruebas del lector ChordPro, transposición, listas y biblioteca
```

```bash
npm run build    # genera dist/
```

Scripts opcionales (usan Playwright con Chromium): `node scripts/generate-icons.mjs` y
`node scripts/generate-demo-charts.mjs` regeneran los iconos y las partituras de demostración.
`node scripts/demo-pin.mjs` regenera el `ajustes-lider.json` de la demostración (PIN 123456).

### Organización del código

| Carpeta | Contenido |
|---|---|
| `src/chordpro/` | Lector de ChordPro, conversión de `.txt` y del editor (`compose.js`: ChordPro ⇄ acordes encima) |
| `src/drums/` | Hojas de batería: cuadrícula de ritmos y hoja de ruta ⇄ ChordPro |
| `src/music/` | Acordes, notación americana/latina y transposición |
| `src/lists/` | Formato de las listas por evento |
| `src/links/` | Enlaces para escuchar (YouTube, archivos .url/.webloc/.txt/.csv) |
| `src/leader/` | Modo líder: PIN (PBKDF2), sesión en el dispositivo y ventanas |
| `src/lists/` (outbox) | Cambios pendientes de subir, subida con control de versiones y conflictos |
| `src/library/` | Biblioteca: secciones (voces, batería, saxofón, trompeta), emparejamiento, transposición de metales, búsqueda |
| `src/sources/` | Orígenes de datos: demostración y OneDrive (inicio de sesión con Microsoft y Graph) |
| `src/sync/` | Sincronización incremental y descarga de PDF/imágenes bajo demanda |
| `src/db.js` | Almacenamiento local (IndexedDB) |
| `src/viewers/` | Visores de ChordPro, PDF (pdf.js, carga diferida) e imágenes; página a página o continuo |
| `src/nav.js` | Historial: «atrás» de la app y de Android coherentes (`goBackTo`, `replaceTo`) |
| `src/features/` | Desplazamiento automático, metrónomo, pedal, gestos, pantalla completa, escuchar, copias, instalación |
| `src/views/` | Pantallas: Inicio, Canciones, Listas, Canción, Ajustes, editor de listas, editor de canciones y editor de batería |

### Caché y sin conexión

- **La app** (código, fuentes, pdf.js) queda guardada por el service worker. Las actualizaciones se avisan con «Hay una versión nueva».
- **Textos** (ChordPro, `.txt`, listas): se descargan al actualizar, y solo los que cambiaron (por eTag).
- **PDF e imágenes:** se descargan los de las próximas listas, en todas las secciones, y los demás al abrirlos. En Ajustes se puede activar «descargar todo».

## Despliegue

Cada push a `main` ejecuta `.github/workflows/deploy.yml`: pruebas, compilación y publicación en
GitHub Pages. En cada PR el mismo flujo solo prueba y compila (comprobación `build`), sin publicar. Antes hay que activarlo una sola vez en *Settings → Pages → Source: GitHub Actions*.

## Estado y hoja de ruta

**Situación (1/1/2027):** la app está publicada en https://musicos-bethel.github.io/cancionero/
(al final de *Ajustes* se ve la versión con fecha, hora y commit). `main` está protegida y todo lo hecho
está fusionado y publicado; no hay PR abiertos.

- **OneDrive con cuentas propias (plan B) funcionando** desde el 30/11 (PR #36 y arreglo #38): el líder
  añadió los permisos en Microsoft Entra y compartió la carpeta `Cancionero` con Nathanael, que entró con su
  propia cuenta y ve la biblioteca. Listas y PIN en `Cancionero/Cancionero Bethel/`. Faltan el resto de
  músicos (ver «Pendiente»).
- **Guía para los músicos:** PDF «Cancionero Bethel - Guía para los músicos» (en el proyecto de claude.ai,
  no en este repositorio): instalar la app (imprescindible; nada de ventanas privadas), iniciar sesión con
  la cuenta de Microsoft propia, pegar el enlace del líder, activar «Descargar todo» y revisar las carpetas.
  Lección del 30/11: si un dispositivo tiene iniciada la sesión con la cuenta de la iglesia en vez de la
  propia, no ve los cambios de la carpeta compartida (p. ej. los enlaces para escuchar).
- **Lo último publicado (1/1/2027):** gestión de categorías desde el modo líder (#50); falta probarla con la
  OneDrive real. En diciembre: botón para salir de pantalla completa (#46) y el tono que cambia el líder en una
  lista llega a todos, también con «−/+» desde la canción abierta (#48, #49).
- **Publicado el 30/11:** tono en la lista y posición tras editar o recargar (#40); Escuchar fuera
  de la app y vuelta a la canción si el sistema la cierra (#41). Antes: icono B‑A‑C‑H (#34), categorías al
  añadir canciones (#35), versión en *Ajustes* (#37), plan B (#36), arreglo del inicio de sesión (#38),
  tablet a página entera (#30), zona táctil (#31), barra superior (#32).

### Al empezar una sesión nueva

1. Leer este README y `CLAUDE.md` (reglas de desarrollo).
2. Leer el documento del proyecto de Claude `claude/cancionero-migrado.md` (estado, decisiones y pendientes).
3. Crear una rama `claude/…` desde `main` actualizada y trabajar una tarea por PR. Si hay varios cambios,
   uno por PR, y preguntar a Nathanael las decisiones que afecten a todos (OneDrive, publicar, borrar).
4. Para probar en el navegador: `npm run build` y `npx vite preview --port 4173`; las comprobaciones con
   Playwright (412 px, tableta y modo oscuro) se hacen sobre esa dirección. Para probar con canciones con
   la forma de SongBook, importar en *Ajustes* un `.pro` con letra inventada (nunca canciones reales en el
   repositorio).
5. Los cambios que pida el líder de banda suelen llegar en vídeos: se extraen fotogramas con `ffmpeg` y se
   transcribe el audio para sacar la lista de cambios antes de empezar.
6. Modo líder en la demostración: PIN `123456`. En la demostración, «OneDrive» es una OneDrive simulada
   dentro del dispositivo: se puede probar crear, editar y borrar sin tocar la biblioteca real.
7. PR desde las sesiones de Claude: `gh pr create` no funciona (GraphQL bloqueado). Abrir con
   `gh api repos/Musicos-Bethel/cancionero/pulls -f title=… -f head=… -f base=main -F body=@archivo` y
   fusionar (solo cuando Nathanael lo pida) con
   `gh api -X PUT repos/Musicos-Bethel/cancionero/pulls/N/merge -f merge_method=squash`.
8. Al terminar una tarea: actualizar este README (historial y pendientes) y el documento del proyecto.
9. Tras publicar, comprobar que la web sirve la versión nueva: la versión de *Ajustes* debe llevar el commit
   de `main` (GitHub Pages puede tardar unos minutos por la caché). Si se toca `src/sources/onedrive-auth.js`,
   probar después el inicio de sesión real con Nathanael: las pruebas no cubren la ida y vuelta a Microsoft
   (el bucle de #36 se coló así).

### Historial de entregas

| Entrega | Contenido | Estado |
|---|---|---|
| Fase 1 | Lector ChordPro, transposición, listas por evento, sin conexión, demostración | Publicada (PR #1) |
| Fase 1.5 | Batería página a página, categorías, Escuchar | Publicada (PR #2) |
| 2a | Modo líder con PIN, editor de listas, diseño iOS con cristal | Publicada (PR #3) |
| — | Zoom/página desplazada, pestañas más sensibles, sección Metales | Publicada (PR #4) |
| — | Editor de canciones de voces | Publicada (PR #5) |
| — | Logo de la iglesia | Publicada (PR #6) |
| — | Demostración aprobada por el líder de banda | 17/11/2026 |
| Migración | Repositorio a la organización de la iglesia, `main` protegida | Hecha (PR #9, 23/11/2026) |
| — | Editor de batería (cuadrícula de ritmos y hoja de ruta) | Publicada (PR #11) |
| 2b | Lectura desde OneDrive; listas y PIN en la carpeta de la app | Publicada (PR #12 y #13) |
| — | Eliminar canciones de OneDrive desde el modo líder (`Files.ReadWrite`) | Publicada (PR #14, 26/11/2026) |
| — | Lectura al estilo SongBook (`{soh}`, coros, acordes sin huecos) | Publicada (PR #15) |
| — | Editor al estilo SongBook (códigos, paleta de acordes, colores) | Publicada (PR #16) |
| — | Metrónomo y desplazamiento según la duración | Publicada (PR #17) |
| — | Botón «atrás» coherente con Android, sin bucles | Publicada (PR #18) |
| — | Partituras PDF en iPhone/iPad con iOS 16 y 17 (parches de compatibilidad) | Publicada (PR #20) |
| — | Secciones «Outro» y «Cierre» en los editores | Publicada (PR #21) |
| 2c | Canciones y hojas de batería creadas en la app, a OneDrive | Publicada (PR #22, 26/11/2026) |
| — | README y pasos para empezar una sesión nueva | Publicada (PR #23) |
| — | «AA» del tamaño de letra centrado en su botón | Publicada (PR #25) |
| — | «2x» en rojo; la lista vuelve a su sitio; «No usadas» al final; selector de listas por Voces/Batería y categorías | Publicada (PR #26–#29, 30/11/2026) |
| — | Batería y metales en tablet: página entera, pantalla completa, pedal = página | Publicada (PR #30, 30/11/2026) |
| — | Misma zona táctil (44 px) en todos los botones; barra superior sin difuminado | Publicada (PR #31, #32, 30/11/2026) |
| — | Icono con la firma de Bach; selector de canciones de las listas por categorías; versión con fecha, hora y commit en Ajustes | Publicada (PR #34, #35, #37, 30/11/2026) |
| Plan B | Cada músico con su cuenta; carpeta compartida; listas y PIN en `Cancionero Bethel/`; permisos de lectura y, para el líder, de escritura | Publicada (PR #36, 30/11/2026) |
| — | Arreglo: bucle al iniciar sesión (la sesión no se guardaba) | Publicada (PR #38, 30/11/2026) |
| — | La lista de Canciones vuelve a su sitio también tras editar o recargar; tono de cada canción en la lista | Publicada (PR #40, 30/11/2026) |
| — | Escuchar abre el enlace fuera de la app; al volver tras un cierre del sistema, la app sigue en la canción | Publicada (PR #41, 30/11/2026) |
| — | Aviso claro tras iniciar sesión sin carpeta: «Falta conectar la carpeta de la iglesia: toca «Pegar enlace»…»; guía PDF para los músicos | Publicada (PR #43, 30/11/2026) |
| — | Botón siempre visible para salir de pantalla completa (sobre todo en el iPad, donde no había forma evidente de volver) | Publicada (PR #46, 5/12/2026) |
| — | El tono que cambia el líder en una lista llega a todos los dispositivos: búsqueda de cambios al volver a la app y cada 5 min; el ajuste de tono de cada dispositivo se descarta si cambia el tono de la lista | Publicada (PR #48, 6/12/2026) |
| — | En modo líder, transportar una canción abierta desde una lista cambia su tono en esa lista para todos (no la canción original) | Publicada (PR #49, 6/12/2026) |
| — | Gestionar categorías en modo líder: ordenar, crear, cambiar el nombre, mover canciones y eliminar las vacías | Publicada (PR #50, 1/1/2027) |

### Dispositivos antiguos

La app funciona en iPhone/iPad desde **iOS 16** (Safari 16) y en Android con Chrome reciente.
pdf.js 6 usa funciones que Safari 16–17.3 no trae (`Promise.withResolvers`, `Response.bytes()`…);
`src/util/compat.js` las añade si faltan, en la página y en el worker de los PDF
(`src/viewers/pdf-worker.js`). Al actualizar pdf.js hay que repetir la comprobación descrita en `CLAUDE.md`.

### Pendiente

- **Probar las categorías con la OneDrive real:** crear una de prueba, mover una canción con letra inventada,
  cambiar el nombre, ordenar y eliminarla; comprobar que SongBook sigue abriendo la canción movida.
- **Cambios pedidos por Nathanael (5/12), para hacer más adelante:**
  1. **Tono en la lista de Inicio.** En la tarjeta de la próxima lista (Inicio), cada canción debe mostrar
     su tono a la derecha, igual que en la lista de *Canciones* (#40). Ahora solo sale si la lista tiene
     un tono puesto para esa canción (`it.key` en `src/views/home.js`); si no, debe salir el de la
     canción (`songKey`: `{key}` o primer acorde, con `{capo}`). Si la lista trae tono, manda el de la lista.
  2. **Revisar la sección Batería.** Nathanael dará las indicaciones concretas más adelante.
  3. **Pantalla completa al iniciar el desplazamiento automático.** Al pulsar el botón de desplazamiento
     automático en una canción, la app debe pasar sola a pantalla completa (`enterImmersive()` de
     `src/features/immersive.js`, desde el arranque del `createAutoScroller` en `src/views/song.js`).
     Y al revés: cuando el desplazamiento automático llegue al final de la canción y se pare solo
     (`atEnd()` → `stop()` en `src/features/autoscroll.js`), la app vuelve sola a la pantalla normal
     (`exitImmersive()`). Hay que distinguir ese final de cuando el músico lo para a mano.
- **Cómo se conecta un músico: hecho (30/11).** Orden: instalar la app → iniciar sesión con la cuenta
  propia → pegar el enlace del líder (*Ajustes → OneDrive → Pegar enlace*) → «Descargar todo» → revisar
  carpetas. Está en la guía PDF para los músicos y, en la app, el aviso tras iniciar sesión lo indica (#43).
- **Reparto del plan B (siguiente):** el líder comparte `Cancionero` con el resto de correos («Puede ver»; «Puede
  editar» solo quien prepare listas o canciones), manda el enlace («Copiar enlace para los músicos») con la guía PDF y, al final, cambia
  la contraseña de la cuenta de la iglesia. Comprobar con alguien de «Puede ver» que no puede guardar, que
  en iPhone funciona «Pegar enlace» y que SongBook no muestra la carpeta `Cancionero Bethel` como canciones.
- **Barra superior del iPad:** #32 está publicado, pero Nathanael dice que en el iPad real sigue viendo un
  difuminado arriba; falta una captura para saber en qué pantalla (en la canción abierta hay un degradado
  arriba, `.fade-top`, que #32 no tocó).
- **Probar lo publicado el 30/11:** en el iPad del batería, página entera y pedal (PR #30), botones (PR #31);
  en móviles, el rojo del «2x», volver a la lista tras editar, el selector de canciones por categorías al
  editar listas y el icono nuevo (en iPhone/iPad hay que quitar la app y volver a añadirla).
- **Probar lo publicado el 26/11 en real:**
  - Partituras PDF en el iPad con iOS 16.7.16 (y comprobar que no tiene instalada la app de la dirección
    antigua).
  - Con la OneDrive real: crear una canción de prueba con letra inventada en una carpeta, editarla, ver que
    SongBook la abre y borrarla desde la app. Subir a OneDrive las canciones «Local» que ya creó el líder.
- **Probar en móviles reales** (iPhone/iPad de Safari y Samsung/Pixel con Chrome): metrónomo (en iPhone no
  suena con el interruptor de silencio), botón atrás del Samsung, editor con el teclado del móvil y
  aceptación del permiso nuevo de Microsoft al entrar.
- **Listas de SongBook (`.lst`):** leerlas como listas de la app; falta un archivo de ejemplo.
- **Propuesta sin aprobar:** apartado «Diagnóstico» en *Ajustes* que guarde los errores de la app y deje
  copiarlos (para que los músicos manden el texto exacto de un fallo).
- **Editor de batería:** seguir mejorándolo (escuchar el ritmo con el metrónomo, pentagrama real, varios
  compases por ritmo).
- Decidir si OneDrive pasa a ser el origen por defecto (ahora lo es la demostración).
- Pendiente de decidir o confirmar con el líder: el PIN y quién lo tiene, la hora del culto del domingo
  (ahora 11:00), qué saxofón se usa (alto en Mi♭ o tenor en Si♭), y si se añade una licencia o nota de titularidad.

## Migración a la organización de la iglesia (hecha el 23/11/2026)

Se conserva como referencia. Todos los pasos están hechos.

El repositorio se **transfiere** (no se copia) de `dnathanospina` a una organización gratuita de GitHub
de la iglesia. Se conservan el historial, los PR y el despliegue. La app pasará de
`https://dnathanospina.github.io/cancionero/` a `https://musicos-bethel.github.io/cancionero/` (organización
`Musicos-Bethel`, creada por el líder de banda el 23/11/2026).

### Decisiones tomadas
- **Propietarios (Owners):** el líder de banda y Nathanael, cada uno con su cuenta personal. Nathanael
  puede salir más adelante (Settings → Organizations → Leave) siempre que quede otro Owner.
- **Cuenta del líder:** creada con el correo de la banda y usada solo por él (GitHub no permite cuentas
  compartidas). Ese correo es también el de contacto de la organización. Nunca se escribe en el
  repositorio.
- **Nombre del repositorio:** se mantiene `cancionero`, así `BASE = '/cancionero/'` en `vite.config.js`
  sigue valiendo. Con dominio propio habría que cambiarlo a `/` y añadir `public/CNAME`.
- **Plan Free:** basta con repositorio público + Pages (Pages en un repositorio privado exige pago).
- **Azure antes no:** la URI de redirección de Microsoft Entra es la dirección de la app, así que el
  registro se hace después de la migración.
- **Manual para el líder:** PDF «Cancionero Bethel – Manual para el líder de banda» (cuenta de GitHub,
  verificación en dos pasos, organización, invitar a `dnathanospina` como Owner, alta en Azure, registro
  de la app y conexión con OneDrive). Está en el proyecto de Claude, no en el repositorio.

### Pasos (en orden)
1. **Líder de banda:** crea su cuenta, activa la verificación en dos pasos, crea la organización
   `Musicos-Bethel` (tipo empresa o institución, nombre de la iglesia) e invita a `dnathanospina` como **Owner**.
   Envía el nombre de la organización.
2. **Nathanael:** acepta la invitación (hecho el 23/11/2026).
3. **Transferir** (hecho el 23/11/2026): *Settings → General → Danger Zone → Transfer ownership* →
   `Musicos-Bethel`, nombre `cancionero`. GitHub pide confirmar la identidad por correo.
   GitHub redirige el repositorio, pero **no** la dirección de Pages: la antigua deja de funcionar.
   No crear otro repositorio `dnathanospina/cancionero` (rompería la redirección del repositorio).
4. **Publicar:** Pages se conservó con la transferencia (*Source: GitHub Actions*) y la app abre en la
   dirección nueva (comprobado el 23/11/2026). Si un despliegue falla, revisar *Settings → Environments →
   github-pages* y, en la organización, *Settings → Actions* (debe permitir las acciones oficiales).
5. **Proteger `main`:** hecho el 23/11/2026 (ver «Primeros pasos tras la migración»).
6. **Acceso de Claude:** aplicación de Claude en GitHub instalada en `Musicos-Bethel` (23/11/2026). Las
   sesiones nuevas se abren con `Musicos-Bethel/cancionero` como repositorio. Las instrucciones del
   proyecto ya están actualizadas.
7. **Repositorio (PR #9, fusionado el 23/11/2026):** dirección nueva y titularidad en README y
   CLAUDE.md; `BASE` sin cambios.
8. **Sin página de mudanza (decidido el 23/11/2026):** en la dirección antigua solo tenían la app
   instalada el líder de banda y Nathanael, así que no se publica página de mudanza ni aviso de
   «restaurar copia». Cada uno exporta su copia en la dirección antigua (si aún abre sin conexión) y la
   restaura en la nueva.
9. **Músicos:** cuando se reparta la app, mensaje con la dirección nueva e instalación (iPhone: Safari →
   Compartir → Añadir a pantalla de inicio; Android: Chrome → Instalar app).
10. **Después** (hecho el 23/11/2026): registro en Microsoft Entra y conexión con OneDrive (ver
    «Conexión con OneDrive»). El 26/11/2026 se añadió el permiso `Files.ReadWrite`.

### Datos de cada móvil
Los datos de la PWA van por origen: en la dirección nueva la app arranca vacía. La copia de seguridad
recupera ajustes, ajustes por canción y canciones de texto importadas o creadas con el editor. No
recupera PDF ni imágenes importados, las listas de la «OneDrive simulada» de la demostración ni la
sesión de modo líder.

### Vuelta atrás
Un Owner puede devolver el repositorio a `dnathanospina` con *Transfer ownership*. El registro en Microsoft Entra
va ligado a la dirección nueva: si se volviera atrás, habría que cambiar la URI de redirección.

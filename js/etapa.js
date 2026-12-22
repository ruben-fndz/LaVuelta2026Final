class Etapa {
    xml;

    constructor() {
        const inputArchivo = document.getElementById("archivoXML");
        inputArchivo.addEventListener("change", () => this.cargarArchivo());
    }

    cargarArchivo() {
        const archivo = document.getElementById("archivoXML").files[0];
        if (!archivo) {
            return;
        }

        const tipoXML = /.*xml.*/;
        if (archivo.type.match(tipoXML)) {
            const lector = new FileReader();
            lector.onload = () => {
                this.xml = lector.result;
                this.procesarXML();
            };
            lector.readAsText(archivo);
        } else {
            const parrafoError = document.createElement("p");
            parrafoError.textContent = "Error: ¡Archivo no válido!";
            document.querySelector("main").appendChild(parrafoError);
        }
    }

    procesarXML() {
        this.xml = $.parseXML(this.xml);

        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        const cargadorKML = new CargadorKML();
        cargadorKML.leerArchivoKML();
        
        this.limpiarSelector();
    }

    actualizarTitulo() {
        const numEtapa = $("numero", this.xml).text().trim();
        const salidaEtapa = $("ciudad_inicio", this.xml).text().trim();
        const metaEtapa = $("ciudad_fin", this.xml).text().trim();
        const fechaEtapa = $("fecha", this.xml).text().trim();

        const tituloH2 = document.querySelector("h2");
        tituloH2.textContent = `Etapa ${numEtapa}: ${salidaEtapa} a ${metaEtapa} (${fechaEtapa})`;
    }

    generarInformacionGeneral() {
        const longitud = $("longitud", this.xml).text().trim();
        const unidadesLongitud = $("longitud", this.xml).attr("unidades");

        const desnivel = $("desnivel", this.xml).text().trim();
        const unidadesDesnivel = $("desnivel", this.xml).attr("unidades");

        const latSalida = $("coordenadas_inicio latitud_geo", this.xml).text().trim();
        const lonSalida = $("coordenadas_inicio longitud_geo", this.xml).text().trim();
        const altSalida = $("coordenadas_inicio altitud_geo", this.xml).text().trim();
        const unidadesAltSalida = $("coordenadas_inicio altitud_geo", this.xml).attr("unidades");

        const latMeta = $("coordenadas_fin latitud_geo", this.xml).text().trim();
        const lonMeta = $("coordenadas_fin longitud_geo", this.xml).text().trim();
        const altMeta = $("coordenadas_fin altitud_geo", this.xml).text().trim();
        const unidadesAltMeta = $("coordenadas_fin altitud_geo", this.xml).attr("unidades");

        const tiempoGanador = $("tiempo_ganador", this.xml).text().trim()
            .replace("PT", "")
            .replace("H", "h ")
            .replace("M", "m ")
            .replace("S", "s");

        const seccion = $("<section></section>");
        const encabezadoDatos = $("<h3></h3>").text("Datos");

        const listaDatos = $("<ul></ul>");
        listaDatos.append($("<li></li>").text(`Longitud: ${longitud} ${unidadesLongitud}`));
        listaDatos.append($("<li></li>").text(`Desnivel: ${desnivel} ${unidadesDesnivel}`));
        listaDatos.append($("<li></li>").text(`Coordenadas de la salida: Latitud ${latSalida}°, Longitud ${lonSalida}°, Altitud ${altSalida} ${unidadesAltSalida}`));
        listaDatos.append($("<li></li>").text(`Coordenadas de la meta: Latitud ${latMeta}°, Longitud ${lonMeta}°, Altitud ${altMeta} ${unidadesAltMeta}`));
        listaDatos.append($("<li></li>").text(`Tiempo del ganador: ${tiempoGanador}`));

        const encabezadoReferencias = $("<h4></h4>").text("Referencias");
        const listaReferencias = $("<ul></ul>");

        $("referencias referencia", this.xml).each(function () {
            const url = $(this).text().trim();
            const enlace = $("<a></a>")
                .attr("href", url)
                .attr("target", "_blank")
                .attr("rel", "noopener noreferrer")
                .text(url);
            const elementoLista = $("<li></li>").append(enlace);
            listaReferencias.append(elementoLista);
        });

        seccion.append(encabezadoDatos, listaDatos, encabezadoReferencias, listaReferencias);
        $("main").append(seccion);
    }

    generarClasificaciones() {
        const seccion = $("<section></section>");
        const encabezado = $("<h3></h3>").text("Clasificaciones");
        seccion.append(encabezado);

        const tituloEtapa = $("<h4></h4>").text("Clasificación de la etapa");
        const listaEtapa = $("<ol></ol>");
        $("clasificacion_etapa ciclista", this.xml).each(function () {
            const nombre = $("nombre_ciclista", this).text().trim();
            const tiempo = $("tiempo_diferencia", this).text().trim()
                .replace("PT", "")
                .replace("H", "h ")
                .replace("M", "m ")
                .replace("S", "s");
            listaEtapa.append($("<li></li>").text(`${nombre} - ${tiempo}`));
        });

        const tituloGeneral = $("<h4></h4>").text("Clasificación general");
        const listaGeneral = $("<ol></ol>");
        $("clasificacion_general ciclista", this.xml).each(function () {
            const nombre = $("nombre_ciclista", this).text().trim();
            const tiempo = $("tiempo_diferencia", this).text().trim()
                .replace("PT", "")
                .replace("H", "h ")
                .replace("M", "m ")
                .replace("S", "s");
            listaGeneral.append($("<li></li>").text(`${nombre} - ${tiempo}`));
        });

        const tituloEquipos = $("<h4></h4>").text("Clasificación general por equipos");
        const listaEquipos = $("<ol></ol>");
        $("clasificacion_equipos equipo", this.xml).each(function () {
            const nombre = $("nombre_equipo", this).text().trim();
            const tiempo = $("tiempo_diferencia", this).text().trim()
                .replace("PT", "")
                .replace("H", "h ")
                .replace("M", "m ")
                .replace("S", "s");
            listaEquipos.append($("<li></li>").text(`${nombre} - ${tiempo}`));
        });

        seccion.append(
            tituloEtapa, listaEtapa,
            tituloGeneral, listaGeneral,
            tituloEquipos, listaEquipos
        );
        $("main").append(seccion);
    }

    generarMultimedia() {
        const seccion = $("<section></section>");
        const encabezado = $("<h3></h3>").text("Multimedia");
        seccion.append(encabezado);

        $("fotografias fotografia", this.xml).each(function (indice) {
            const rutaFoto = $(this).text().trim();
            const imagen = $("<img>")
                .attr("src", rutaFoto)
                .attr("alt", `Fotografía ${indice + 1} de la etapa`);
            seccion.append(imagen);
        });

        $("videos video", this.xml).each(function () {
            const rutaVideo = $(this).text().trim();
            const video = $("<video></video>").attr("controls", "controls");
            const fuenteVideo = $("<source>")
                .attr("src", rutaVideo)
                .attr("type", "video/mp4");
            const textoAlternativo = $("<p></p>").text("Su navegador no soporta el elemento de vídeo.");

            video.append(fuenteVideo, textoAlternativo);
            seccion.append(video);
        });

        $("podcasts podcast", this.xml).each(function () {
            const rutaAudio = $(this).text().trim();
            const audio = $("<audio></audio>").attr("controls", "controls");
            const fuenteAudio = $("<source>")
                .attr("src", rutaAudio)
                .attr("type", "audio/mp4");
            const textoAlternativo = $("<p></p>").text("Su navegador no soporta el elemento de audio.");

            audio.append(fuenteAudio, textoAlternativo);
            seccion.append(audio);
        });

        $("main").append(seccion);
    }

    generarAltimetria() {
        const seccion = $("<section></section>");
        const encabezado = $("<h3></h3>").text("Altimetría");
        const imagen = $("<img>")
            .attr("src", "xml/altimetria.svg")
            .attr("alt", "Gráfico de altimetría de la etapa");

        seccion.append(encabezado, imagen);
        $("main").append(seccion);
    }

    limpiarSelector() {
        const label = document.querySelector('label[for="archivoXML"]');
        const input = document.getElementById("archivoXML");

        label.remove();
        input.remove();
    }
}

const etapa = new Etapa();

class CargadorKML {
    xml;
    ruta_kml;
    puntos_kml;
    salida;

    constructor() {
        this.ruta_kml = "xml/etapa.kml";
        this.puntos_kml = [];
        this.salida = null;
    }

    leerArchivoKML() {
        fetch(this.ruta_kml)
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error(`Error al cargar el archivo KML: ${respuesta.status}`);
                }
                return respuesta.text();
            })
            .then(contenido => {
                this.xml = contenido;
                this.procesarArchivoKML();
                this.insertarCapaKML();
            })
            .catch(error => {
                console.error("Error al leer el archivo KML:", error);
            });
    }

    procesarArchivoKML() {
        this.xml = $.parseXML(this.xml);
        this.puntos_kml = [];

        const textoCoordenadas = $("LineString coordinates", this.xml)
            .text()
            .trim()
            .replace(/\s*,\s*/g, ",");

        const listaPuntos = textoCoordenadas.split(/\s+/);

        listaPuntos.forEach(punto => {
            const partes = punto.split(",");
            if (partes.length >= 2) {
                const longitud = parseFloat(partes[0]);
                const latitud = parseFloat(partes[1]);
                if (!isNaN(latitud) && !isNaN(longitud)) {
                    this.puntos_kml.push([latitud, longitud]);
                }
            }
        });

        if (this.puntos_kml.length > 0) {
            this.salida = this.puntos_kml[0];
        }
    }

    insertarCapaKML() {
        const seccion = $("<section></section>");
        const encabezado = $("<h3></h3>").text("Mapa dinámico");
        const contenedorMapa = $("<div></div>");

        seccion.append(encabezado, contenedorMapa);
        $("main").append(seccion);

        const mapa = L.map(contenedorMapa[0]);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap"
        }).addTo(mapa);

        L.marker(this.salida)
            .addTo(mapa)
            .bindPopup("Salida de la etapa");

        const recorrido = L.polyline(this.puntos_kml, {
            color: "red",
            weight: 4
        }).addTo(mapa);

        mapa.fitBounds(recorrido.getBounds(), { padding: [20, 20] });
    }
}
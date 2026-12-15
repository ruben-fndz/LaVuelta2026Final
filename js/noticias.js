class Noticias {
    busqueda;
    url;

    constructor() {
        this.busqueda = "Vuelta a España | Alpecin";
        this.url = "https://api.thenewsapi.com/v1/news/all";
    }

    async buscar() {
        const apiToken = "suqGNBcAfLX52qPpFJSUg8ESdpTbsQXd7Ho2mVQg";
        const urlCompleta = `${this.url}?api_token=${apiToken}&search=${encodeURIComponent(this.busqueda)}&language=es`;

        try {
            const respuesta = await fetch(urlCompleta);
            if (!respuesta.ok) {
                throw new Error("Noticias no encontradas");
            }
            const datos = await respuesta.json();
            return datos;
        } catch (error) {
            console.error("Error al obtener las noticias: " + error.message);
            throw error;
        }
    }

    procesarInformacion(datos) {
        const noticiasExtraidas = [];

        if (datos && datos.data) {
            datos.data.forEach((noticia) => {
                noticiasExtraidas.push({
                    titular: noticia.title,
                    entradilla: noticia.description || noticia.snippet,
                    enlace: noticia.url,
                    fuente: noticia.source
                });
            });
        }

        return noticiasExtraidas;
    }
    mostrarNoticias(noticiasExtraidas) {
        const seccion = $("<section></section>");
        const tituloSeccion = $("<h3></h3>").text("Noticias");
        seccion.append(tituloSeccion);

        if (noticiasExtraidas.length === 0) {
            seccion.append($("<p></p>").text("No se han encontrado noticias."));
        } else {
            noticiasExtraidas.forEach((noticia) => {
                const articulo = $("<article></article>");
                const titular = $("<h4></h4>").text(noticia.titular);
                const entradilla = $("<p></p>").text(noticia.entradilla);
                const parrafoFuente = $("<p></p>").text("Fuente: ");
                const enlace = $("<a></a>")
                    .attr("href", noticia.enlace)
                    .attr("target", "_blank")
                    .attr("rel", "noopener noreferrer")
                    .text(noticia.fuente);

                parrafoFuente.append(enlace);
                articulo.append(titular, entradilla, parrafoFuente);
                seccion.append(articulo);
            });
        }

        $("main").append(seccion);
    }
}

const noticias = new Noticias();
noticias.buscar()
    .then((datos) => {
        const listaNoticias = noticias.procesarInformacion(datos);
        noticias.mostrarNoticias(listaNoticias);
    })
    .catch(() => {
        const seccionError = $("<section></section>");
        seccionError.append(
            $("<h3></h3>").text("Noticias"),
            $("<p></p>").text("No se han podido cargar las noticias.")
        );
        $("main").append(seccionError);
    });

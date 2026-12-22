class Carrusel {
    busqueda;
    actual;
    maximo;

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
    }

    getFotografias() {
        const urlFlickr = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";
        
        $.getJSON(urlFlickr, {
            tags: this.busqueda,
            tagmode: "any",
            format: "json"
        })
        .done((data) => {
            $.each(data.items, function(i, item) {
                item.media.m = item.media.m.replace('_m', '_z');
            });
            this.procesarJSONFotografias(data);
        })
        .fail(() => {
            const articuloError = $("<article></article>");
            articuloError.append(
                $("<h2></h2>").text("Instantáneas de LaVuelta"),
                $("<p></p>").text("No se han podido cargar las fotografías.")
            );
            $("main").append(articuloError);
        });
    }

    procesarJSONFotografias(data) {
        let fotografiasExtraidas = [];

        $.each(data.items, function(i, item) {
            if (i > 4) {
                return false;
            }

            fotografiasExtraidas.push({
                url: item.media.m,
                titulo: item.title.trim() || "Fotografía de La Vuelta 2026"
            });
        });

        this.mostrarFotografias(fotografiasExtraidas);
    }

    mostrarFotografias(fotografiasExtraidas) {
        if (fotografiasExtraidas.length === 0) {
            return;
        }
        this.maximo = fotografiasExtraidas.length - 1;
        let foto = fotografiasExtraidas[this.actual];

        let articulo = $("<article></article>");
        let h2 = $("<h2></h2>").text("Instantáneas de LaVuelta");
        
        let img = $("<img />").attr("src", foto.url).attr("alt", foto.titulo);

        articulo.append(h2);
        articulo.append(img);

        $("main").append(articulo);

        setInterval(this.cambiarFotografia.bind(this, fotografiasExtraidas), 3000);
    }

    cambiarFotografia(fotografiasExtraidas) {
        this.actual++;

        if (this.actual > this.maximo) {
            this.actual = 0;
        }

        let foto = fotografiasExtraidas[this.actual];
        
        $("main article img").attr("src", foto.url).attr("alt", foto.titulo);
    }
}
const carrusel = new Carrusel("bicicleta");
carrusel.getFotografias();
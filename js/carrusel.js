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
                titulo: item.title
            });
        });

        this.mostrarFotografias(fotografiasExtraidas);
    }

    mostrarFotografias(fotografiasExtraidas) {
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
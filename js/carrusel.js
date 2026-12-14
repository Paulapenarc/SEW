class Carrusel {
    busqueda;
    actual;
    maximo;
    fotografias;
    datos;

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotografias = [];
    }

    getFotografias() {
        const flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";

        $.getJSON(flickrAPI, {
            tags: this.busqueda,
            tagmode: "any",
            format: "json"
        })
        .done((datos) => {
            this.datos = datos;
            this.procesarJSONFotografias();
            this.mostrarFotografias();
        })
        .fail(() => console.error("No se pudieron obtener las fotografías de Flickr"));
    }

    procesarJSONFotografias() {
        this.fotografias = [];
        this.datos.items.slice(0, 5).forEach(item => {
            this.fotografias.push({
                titulo: item.title,
                url: item.media.m.replace("_m.", "_z.")
            });
        });
        this.maximo = this.fotografias.length - 1;
    }

    mostrarFotografias() {
        if (this.fotografias.length === 0) return;

        const foto = this.fotografias[this.actual];

        const articulo = $("<article></article>");
        const encabezado = $("<h2></h2>").text("Instantáneas de LaVuelta");
        const imagen = $("<img>").attr({
            src: foto.url,
            alt: foto.titulo || "Fotografía de La Vuelta"
        });

        articulo.append(encabezado, imagen);
        $("main > h2").after(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual++;
        if (this.actual > this.maximo) this.actual = 0;

        const foto = this.fotografias[this.actual];
        $("article h2 + img").attr({
            src: foto.url,
            alt: foto.titulo || "Fotografía de La Vuelta"
        });
    }
}

const carrusel = new Carrusel("lavuelta2026");
carrusel.getFotografias();

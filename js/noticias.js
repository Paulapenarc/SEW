class Noticias {
    busqueda;
    url;
    apikey;
    noticias;

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apikey = "sC00KmqziuNouS3H96ZsW1NW6qmVkVgbaiBtvtg9";
        this.noticias = [];
    }

    async buscar() {
        const direccion = this.url + "?api_token=" + this.apikey +
            "&search=" + encodeURIComponent(this.busqueda) +
            "&language=es&limit=5";

        try {
            const respuesta = await fetch(direccion);
            if (!respuesta.ok) throw new Error("Error al obtener las noticias");
            const datos = await respuesta.json();
            this.procesarInformacion(datos);
        } catch (error) {
            console.error("Hubo un error en la lectura de noticias:", error);
        }
    }

    procesarInformacion(datos) {
        this.noticias = [];
        datos.data.forEach(noticia => {
            this.noticias.push({
                titular: noticia.title,
                entradilla: noticia.description || noticia.snippet || "",
                enlace: noticia.url,
                fuente: noticia.source
            });
        });
        this.mostrarNoticias();
    }

    mostrarNoticias() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Noticias"));

        if (this.noticias.length === 0) {
            seccion.append($("<p></p>").text("No se han encontrado noticias."));
        } else {
            const lista = $("<ul></ul>");
            this.noticias.forEach(noticia => {
                const elemento = $("<li></li>");
                elemento.append(
                    $("<h4></h4>").text(noticia.titular),
                    $("<p></p>").text(noticia.entradilla),
                    $("<a></a>").attr({ href: noticia.enlace, target: "_blank" })
                        .text("Leer en " + noticia.fuente)
                );
                lista.append(elemento);
            });
            seccion.append(lista);
        }

        $("main").append(seccion);
    }
}

const noticias = new Noticias("Kern Pharma Vuelta");
noticias.buscar();
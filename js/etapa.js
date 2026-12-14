
class Etapa {
    xml;

    constructor() {
        this.xml = null;
        const input = document.querySelector("main input");
        input.addEventListener("change", this.cargarArchivo.bind(this));
    }

    cargarArchivo(evento) {
        const archivo = evento.target.files[0];
        if (archivo.type.match(/xml/)) {
            const lector = new FileReader();
            lector.onload = () => {
                this.xml = $.parseXML(lector.result);
                this.procesarXML();
            };
            lector.readAsText(archivo);
        }
    }

    procesarXML() {
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        const cargador = new CargadorKML();
        cargador.leerArchivoKML();

        this.limpiarSelector();
    }

    actualizarTitulo() {
        const numero = $("numeroEtapa", this.xml).text();
        const salida = $("ciudadSalida", this.xml).text();
        const meta = $("ciudadMeta", this.xml).text();
        const fecha = $("fecha", this.xml).text();

        $("main h2").text("Etapa " + numero + ": " + salida + " a " + meta + " (" + fecha + ")");
    }

    generarInformacionGeneral() {
        const seccion = document.createElement("section");

        const longitud = $("etapa > longitud", this.xml);
        const desnivel = $("desnivel", this.xml);
        const salida = $("lugarSalida", this.xml);
        const meta = $("lugarMeta", this.xml);

        let datos = "<h3>Datos</h3><ul>";
        datos += "<li>Longitud: " + longitud.text() + " " + longitud.attr("unidad") + "</li>";
        datos += "<li>Desnivel: " + desnivel.text() + " " + desnivel.attr("unidad") + "</li>";
        datos += "<li>Salida: longitud " + $("longitud", salida).text() + ", latitud " + $("latitud", salida).text() + ", altitud " + $("altitud", salida).text() + " m</li>";
        datos += "<li>Meta: longitud " + $("longitud", meta).text() + ", latitud " + $("latitud", meta).text() + ", altitud " + $("altitud", meta).text() + " m</li>";
        datos += "<li>Tiempo del ganador: " + this.formatearTiempo($("tiempoGanador", this.xml).text()) + "</li></ul>";

        datos += "<h4>Referencias</h4><ul>";
        $("referencia", this.xml).each(function () {
            const url = $(this).text();
            datos += "<li><a href='" + url + "' target='_blank'>" + url + "</a></li>";
        });
        datos += "</ul>";

        seccion.innerHTML = datos;
        $("main").append(seccion);
    }

    generarClasificaciones() {
        const seccion = document.createElement("section");
        let datos = "<h3>Clasificaciones</h3>";

        // Para formatear, utilizo -> para conservar this de la clase.
        datos += "<h4>Clasificación de la etapa</h4><ol>";
        $("clasificacionEtapa corredor", this.xml).each((indice, corredor) => {
            let diferencia = $("diferencia", corredor).text();
            if (diferencia !== "") diferencia = "+" + this.formatearTiempo(diferencia);
            datos += "<li>" + $("nombreCorredor", corredor).text() + " (" + $("equipoCorredor", corredor).text() + ") " + diferencia + "</li>";
        });
        datos += "</ol>";

        datos += "<h4>Clasificación general</h4><ol>";
        $("clasificacionGeneral corredor", this.xml).each((indice, corredor) => {
            let diferencia = $("diferencia", corredor).text();
            if (diferencia !== "") diferencia = "+" + this.formatearTiempo(diferencia);
            datos += "<li>" + $("nombreCorredor", corredor).text() + " (" + $("equipoCorredor", corredor).text() + ") " + diferencia + "</li>";
        });
        datos += "</ol>";

        datos += "<h4>Clasificación general por equipos</h4><ol>";
        $("equipoClasificado", this.xml).each((indice, equipo) => {
            let diferencia = $("diferencia", equipo).text();
            if (diferencia !== "") diferencia = "+" + this.formatearTiempo(diferencia);
            datos += "<li>" + $("nombreCorredor", equipo).text() + " (" + $("equipoCorredor", equipo).text() + ") " + diferencia + "</li>";
        });

        datos += "</ol>";

        seccion.innerHTML = datos;
        $("main").append(seccion);
    }

    generarMultimedia() {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "Multimedia";
        seccion.appendChild(titulo);

        $("foto", this.xml).each(function () {
            const imagen = document.createElement("img");
            imagen.setAttribute("src", $(this).text());
            imagen.setAttribute("alt", "Fotografía de la etapa 21");
            seccion.appendChild(imagen);
        });

        $("video", this.xml).each(function () {
            const video = document.createElement("video");
            video.setAttribute("src", $(this).text());
            video.setAttribute("controls", "");
            seccion.appendChild(video);
        });

        $("sonido", this.xml).each(function () {
            const audio = document.createElement("audio");
            audio.setAttribute("src", $(this).text());
            audio.setAttribute("controls", "");
            seccion.appendChild(audio);
        });

        $("main").append(seccion);
    }

    generarAltimetria() { // <--
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "Altimetría";
        seccion.appendChild(titulo);

        const imagen = document.createElement("img");
        imagen.setAttribute("src", "xml/altimetria.svg");
        imagen.setAttribute("alt", "Gráfico de altimetría de la etapa 21");
        seccion.appendChild(imagen);

        $("main").append(seccion);
    }

    limpiarSelector() {
        $("main label").remove();
        $("main input").remove();
    }

    formatearTiempo(duracion) {
        const tiempo = duracion.split("T")[1];
        const horas = tiempo.match(/(\d+)H/);
        const minutos = tiempo.match(/(\d+)M/);
        const segundos = tiempo.match(/(\d+)S/);

        let texto = "";
        if (horas) texto += horas[1] + "h ";
        if (minutos) texto += minutos[1] + "' ";
        if (segundos) texto += segundos[1] + "''";
        return texto;
    }
}


class CargadorKML {
    ruta_kml;
    xml;

    puntos_kml;
    salida;

    constructor() {
        this.ruta_kml = "xml/etapa.kml";
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
    }

    async leerArchivoKML() {
        try {
            const respuesta = await fetch(this.ruta_kml);

            if (!respuesta.ok) {
                throw new Error('Error al cargar el fichero');
            }

            const texto = await respuesta.text();
            this.xml = $.parseXML(texto); // Convertir a xml.

            this.procesarArchivoKML();
            this.insertarCapaKML();

        } catch (error) {
            console.error("Hubo un error en la lectura:", error);
        }
    }

    procesarArchivoKML() {
        const coordenadas = $("LineString coordinates", this.xml).text().trim().split(/\s+/);
        for (const coordenada of coordenadas) {
            const valores = coordenada.split(",");
            this.puntos_kml.push([parseFloat(valores[1]), parseFloat(valores[0])]); // dar la vuelta a los puntos
        }

        const salida = $("Point coordinates", this.xml).first().text().split(",");
        this.salida = [parseFloat(salida[1]), parseFloat(salida[0])];

    }

    insertarCapaKML() {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "Mapa dinámico";
        seccion.appendChild(titulo);

        const contenedor = document.createElement("div");
        seccion.appendChild(contenedor);
        $("main").append(seccion);

        const mapa = L.map(contenedor).setView(this.salida, 11);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(mapa);

        // Marcador
        L.marker(this.salida).addTo(mapa).bindPopup("Salida de la etapa");

        // Poligono (recorrido)
        L.polyline(this.puntos_kml, { color: "orange" }).addTo(mapa);
    }
}




const etapa = new Etapa();
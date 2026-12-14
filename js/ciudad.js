class Ciudad {

    nombre;
    pais;
    gentilicio;
    poblacion;
    latitud;
    longitud;

    apikey;
    xml;
    temperatura;
    sensacionTermica;
    humedad;
    presion;
    velocidadViento;
    direccionViento;
    horaSalidaSol;
    horaPuestaSol;
    icono;
    descripcion;

    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.rellenarAtributos();
    }

    rellenarAtributos() {
        this.poblacion = 233.975;
        this.latitud = 37.17436;
        this.longitud = -3.59086;
        this.apikey = "dc88b35615c26d6ed2b9de9bbc8b7091"
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
            "<li>Gentilicio: " + this.gentilicio + "</li>" +
            "<li>Población: " + this.poblacion + " habitantes</li>" +
            "</ul>";
    }

    escribeCoordenadas() {
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas: latitud " + this.latitud +
            ", longitud " + this.longitud;
        document.querySelector("main section").appendChild(parrafo);
    }

    getMeteorologia() {
        const url = "https://api.openweathermap.org/data/2.5/weather?lat=" + this.latitud +
            "&lon=" + this.longitud + "&mode=xml&units=metric&lang=es&appid=" + this.apikey;

        $.ajax({
            dataType: "xml",
            url: url,
            method: 'GET',
            success: (datos) => {
                this.xml = datos;
                this.procesarXML();
                this.mostrarMeteorologia();
            },
            error: () => {
                console.error("No se pudo obtener la información de OpenWeatherMap");
            }
        });
    }

    procesarXML() {
        const datos = this.xml;
        this.temperatura = $("temperature", datos).attr("value");
        this.sensacionTermica = $("feels_like", datos).attr("value");
        this.humedad = $("humidity", datos).attr("value");
        this.presion = $("pressure", datos).attr("value");
        this.velocidadViento = $("speed", datos).attr("value");
        this.direccionViento = $("direction", datos).attr("value");
        this.horaSalidaSol = $("sun", datos).attr("rise");
        this.horaPuestaSol = $("sun", datos).attr("set");
        this.icono = $("weather", datos).attr("icon");
        this.descripcion = $("weather", datos).attr("value");
    }

    formatearHora(instante) {
        return new Date(instante + "Z").toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    }

    mostrarMeteorologia() {
        const fecha = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

        const seccion = $("<section></section>");
        const titulo = $("<h3></h3>").text("El tiempo meteorológico hoy (" + fecha + ")");
        const imagen = $("<img>").attr({
            src: "https://openweathermap.org/img/wn/" + this.icono + "@2x.png",
            alt: this.descripcion
        });

        const lista = $("<ul></ul>");
        lista.append(
            $("<li></li>").text("Temperatura: " + this.temperatura + " °C"),
            $("<li></li>").text("Sensación térmica: " + this.sensacionTermica + " °C"),
            $("<li></li>").text("Humedad: " + this.humedad + " %"),
            $("<li></li>").text("Presión: " + this.presion + " hPa"),
            $("<li></li>").text("Velocidad del viento: " + this.velocidadViento + " m/s"),
            $("<li></li>").text("Dirección del viento: " + this.direccionViento + " grados"),
            $("<li></li>").text("Salida del sol: " + this.formatearHora(this.horaSalidaSol)),
            $("<li></li>").text("Puesta del sol: " + this.formatearHora(this.horaPuestaSol))
        );

        seccion.append(titulo, imagen, lista);
        $("main").append(seccion);
    }

    mostrar() {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = this.getCiudad() + ", " + this.getPais();
        seccion.appendChild(titulo);
        seccion.insertAdjacentHTML("beforeend", this.getInformacionSecundaria());
        document.querySelector("main h2").insertAdjacentElement("afterend", seccion);
    }


}

const granada = new Ciudad("Granada", "España", "granadino");
granada.mostrar();
granada.escribeCoordenadas();
granada.getMeteorologia();



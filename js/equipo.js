class Ciclista {
    dorsal;
    nacionalidad;
    codigoNacionalidad;
    nombre;
    apellidos;
    fechaNacimiento;

    constructor(dorsal, nacionalidad, codigoNacionalidad, nombre, apellidos, fechaNacimiento) {
        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.codigoNacionalidad = codigoNacionalidad;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
    }

    getNombreCompleto() {
        return this.nombre + " - " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }

}


class Equipo {
    nombre;
    uci;
    pais;
    gerente;
    categoria;
    direccion;
    alineacion;

    constructor(nombre, uci, pais) {
        this.nombre = nombre;
        this.uci = uci;
        this.pais = pais;
        this.alineacion = [];
        this.rellenarAtributos()
    }

    rellenarAtributos() {
        this.gerente = "ARMENDARIZ Jon";
        this.categoria = "UCI ProTeam";
        this.direccion = "https://www.lavuelta.es/es/equipo/EKP/equipo-kern-pharma";
    }

    datosBasicos() {
        return this.nombre + ", " + this.uci;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
            "<li>Director: " + this.gerente + "</li>" +
            "<li>Categoría: " + this.categoria + "</li>" +
            "</ul>";
    }

    getPaginaWeb() {
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.setAttribute("href", this.direccion);
        enlace.textContent = "Ficha oficial del equipo";
        parrafo.appendChild(enlace);
        document.querySelector("main section").appendChild(parrafo);
    }

    async leerEquipo() {
        try {
            const respuesta = await fetch('js/lavuelta.json');
            if (!respuesta.ok) {
                throw new Error('Error al cargar el fichero JSON');
            }

            const datos = await respuesta.json();
            const equipoEncontrado = datos.equipos.find(eq => eq.codigo_uci === this.uci);

            if (equipoEncontrado) {
                this.alinearCiclistas(equipoEncontrado);
                this.mostrarAlineacion();
            } else {
                console.warn("Equipo no encontrado en el fichero JSON.");
            }
        } catch (error) {
            console.error("Hubo un error en la lectura:", error);
        }
    }

    alinearCiclistas(datosEquipo) {
        datosEquipo.corredores.forEach(c => {
            const ciclista = new Ciclista(
                c.dorsal,
                c.nacionalidad,
                c.nacionalidad_codigo,
                c.nombre,
                c.apellidos,
                c.fecha_nacimiento
            );


            this.alineacion.push(ciclista);
        });

    }

    mostrarAlineacion() {
        this.alineacion.sort((a, b) => a.getDorsal() - b.getDorsal());

        const seccion = document.querySelector("main section:last-of-type");

        this.alineacion.forEach(ciclista => {
            const tarjeta = document.createElement("article");

            const nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();

            const icono = document.createElement("img");
            icono.setAttribute("src", "multimedia/Icono_ciclista.png");
            icono.setAttribute("alt", "Icono de ciclista");
            icono.setAttribute("width", "128");
            icono.setAttribute("height", "128");

            const dorsal = document.createElement("p");
            dorsal.textContent = ciclista.getDorsal();

            const informacion = document.createElement("p");
            informacion.textContent = ciclista.getInformacionAdicional();

            tarjeta.append(nombre, icono, dorsal, informacion);
            seccion.appendChild(tarjeta);
        });
    }

    mostrar() {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = this.datosBasicos() + ", " + this.getPais();
        seccion.appendChild(titulo);
        seccion.insertAdjacentHTML("beforeend", this.getInformacionSecundaria());
        document.querySelector("main h2").insertAdjacentElement("afterend", seccion);
    }
}

const kern = new Equipo("Equipo Kern Pharma", "EKP", "España");
kern.mostrar();
kern.getPaginaWeb();
kern.leerEquipo();
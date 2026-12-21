class Buscador {

    constructor() {
        const lupa = document.querySelector("search label img");
        const entrada = document.querySelector("search input");

        lupa.addEventListener("click", this.buscar.bind(this));
        entrada.addEventListener("keypress", (event) => {
            if (event.key === "Enter") this.buscar();
        });
    }

    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const texto = document.querySelector("#busqueda").value;

        if (texto !== "") {
            const regexp = new RegExp(texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");

            const recorrido = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);
            let nodo = recorrido.nextNode();

            while (nodo) {
                regexp.lastIndex = 0;
                if (regexp.test(nodo.textContent)) {
                    resultados.push(nodo);
                }
                nodo = recorrido.nextNode();
            }

            resultados.forEach(node => {
                const partes = node.textContent.split(new RegExp(`(${texto})`, 'gi'));
                node.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0) return document.createTextNode(parte);
                    const marca = document.createElement('mark');
                    marca.textContent = parte;
                    return marca;
                }));
            });

            // Para mostrar mensaje de los resultados encontrados.
            const encontrados = document.querySelectorAll("mark").length;
            const mensaje = document.createElement("p");
            if (encontrados > 0) {
                mensaje.textContent = "Se han encontrado " + encontrados + " resultados";
            } else {
                mensaje.textContent = "No se han encontrado resultados";
            }
            document.querySelector("search").append(mensaje);

            // Ir al primer resultado
            const primero = document.querySelector("mark");
            if (primero) {
                primero.scrollIntoView();
            }
        }
    }

    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });

        // Borrar mensaje
        const anterior = document.querySelector("search > p");
        if (anterior) anterior.remove();

        document.body.normalize();
    }
}

const buscador = new Buscador();
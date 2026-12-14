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
        }
    }

    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

const buscador = new Buscador();
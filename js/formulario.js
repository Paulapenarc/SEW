
class Formulario {
    puntuacion;
    dureza;
    descripcion;
    usuario;

    constructor() {
        this.puntuacion = 0;

        const boton = document.querySelector('button[type="submit"]');
        boton.addEventListener("click", (event) => this.analizar(event));
    }


    analizar(event) {
        event.preventDefault();
        const form = event.target.closest("form");

        this.puntuacion = 0;

        // Preguntas que puntúan
        if (Number(form.querySelector('input[name="numEtapa"]').value) === 21) this.puntuacion++;
        if (form.querySelector('input[name="fechaEtapa"]').value === "2026-09-13") this.puntuacion++;
        if (form.querySelector('select[name="lugarSalida"]').value === "granadasalida") this.puntuacion++;
        if (form.querySelector('select[name="lugarMeta"]').value === "granadameta") this.puntuacion++;
        if (form.querySelector('input[name="tipoEtapa"]:checked')?.value === "llana") this.puntuacion++;
        if (Number(form.querySelector('input[name="kilometros"]').value) === 112) this.puntuacion++;
        if (Number(form.querySelector('input[name="desnivel"]').value) === 1217) this.puntuacion++;

        const hitos = Array.from(form.querySelectorAll('input[name="hitos"]:checked'))
            .map(h => h.value)
            .sort();
        if (hitos.join(",") === "bonificado,intermedio") this.puntuacion++;

        // Preguntas que no puntúan
        this.dureza = form.querySelector('input[name="dificultad"]').value;
        this.descripcion = form.querySelector('textarea[name="descripcion"]').value;
        this.usuario = form.querySelector('input[name="nombreParticipante"]').value;

        this.calificar();
    }

    calificar() {
        document.querySelector("#calificacion")?.remove(); // Borrar el anterior

        const parrafo = document.createElement("p");
        parrafo.setAttribute("id", "calificacion");
        parrafo.textContent = this.usuario + " has obtenido " + this.puntuacion +
            " puntos, la dureza que has asignado a la etapa es " + this.dureza +
            " y tu descripción " + this.descripcion;

        document.querySelector("form").insertAdjacentElement("afterend", parrafo);
    }

}

const formulario = new Formulario();


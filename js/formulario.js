/* formulario.js
   Clase Formulario del proyecto LaVuelta2026
   Autor: Antonio Cigales Roces */

"use strict";

class Formulario {

    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";
        this.parrafoCalificacion = null;

        const boton = document.querySelector("form button[type=\"submit\"]");
        boton.addEventListener("click", this.analizar.bind(this));
    }

    analizar(event) {
        // Se evita el envío real del formulario para poder mostrar la calificación
        event.preventDefault();
        this.puntuacion = 0;

        const form = event.target.closest("form");

        // Respuestas que no puntúan, pero se usan en el mensaje de calificación
        this.dureza = form.querySelector("input[name=\"dureza\"]").value;
        this.descripcion = form.querySelector("textarea[name=\"descripcionEtapa\"]").value;
        this.usuario = form.querySelector("input[name=\"nombreParticipante\"]").value;

        // Respuestas correctas según xml/etapa.xml (etapa 13: Almuñécar - Loja)
        const numeroEtapa = form.querySelector("input[name=\"numeroEtapa\"]").value;
        if (Number(numeroEtapa) === 13) {
            this.puntuacion++;
        }

        const fechaEtapa = form.querySelector("input[name=\"fechaEtapa\"]").value;
        if (fechaEtapa === "2026-09-04") {
            this.puntuacion++;
        }

        const lugarSalida = form.querySelector("select[name=\"lugarSalida\"]").value;
        if (lugarSalida === "Almuñécar") {
            this.puntuacion++;
        }

        const lugarLlegada = form.querySelector("select[name=\"lugarLlegada\"]").value;
        if (lugarLlegada === "Loja") {
            this.puntuacion++;
        }

        const tipoEtapa = form.querySelector("input[name=\"tipoEtapa\"]:checked");
        if (tipoEtapa !== null && tipoEtapa.value === "mediaMontana") {
            this.puntuacion++;
        }

        // Puede haber varias casillas marcadas: deben ser exactamente los hitos de la etapa
        // (el sprint intermedio de Tocón también da bonificación)
        const hitosCorrectos = ["puertoMontana", "sprintIntermedio", "sprintBonificado"];
        const hitos = Array.from(form.querySelectorAll("input[name=\"hitos\"]:checked"), casilla => casilla.value);
        if (hitos.length === hitosCorrectos.length && hitosCorrectos.every(hito => hitos.includes(hito))) {
            this.puntuacion++;
        }

        const longitudEtapa = form.querySelector("input[name=\"longitudEtapa\"]").value;
        if (longitudEtapa !== "" && Number(longitudEtapa) === 192.8) {
            this.puntuacion++;
        }

        const desnivelEtapa = form.querySelector("input[name=\"desnivelEtapa\"]").value;
        if (desnivelEtapa !== "" && Number(desnivelEtapa) === 3404) {
            this.puntuacion++;
        }

        this.calificar();
    }

    calificar() {
        if (this.parrafoCalificacion !== null) {
            this.parrafoCalificacion.remove();
        }

        this.parrafoCalificacion = document.createElement("p");
        this.parrafoCalificacion.textContent = this.usuario + " has obtenido " + this.puntuacion +
            " puntos, la dureza que has asignado a la etapa es " + this.dureza +
            " y tu descripción " + this.descripcion;

        const form = document.querySelector("form");
        form.insertAdjacentElement("afterend", this.parrafoCalificacion);
    }
}

const formulario = new Formulario();

/* buscador.js
   Clase Buscador del proyecto LaVuelta2026
   Autor: Antonio Cigales Roces */

"use strict";

class Buscador {

    constructor() {
        this.entrada = document.querySelector("search input");

        const lupa = document.querySelector("search > label > img");
        lupa.addEventListener("click", this.buscar.bind(this));

        this.entrada.addEventListener("keypress", function (event) {
            if (event.key === "Enter") {
                this.buscar();
            }
        }.bind(this));
    }

    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const texto = this.entrada.value.trim();

        if (texto !== "") {
            // Se escapan los caracteres especiales para buscar el texto literal
            const textoEscapado = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regexp = new RegExp(textoEscapado, "gi");

            const recorrido = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);
            let node = recorrido.nextNode();

            while (node !== null) {
                // Con el parámetro 'g', test() avanza lastIndex: se reinicia para cada nodo
                regexp.lastIndex = 0;
                // No se resalta el texto de <option>, <textarea>, <script> ni <style>:
                // dentro de ellos un <mark> no se muestra y genera HTML no válido
                const ignorar = node.parentElement.closest("option, textarea, script, style") !== null;
                if (!ignorar && regexp.test(node.textContent)) {
                    resultados.push(node);
                }
                node = recorrido.nextNode();
            }

            resultados.forEach(function (node) {
                const new_text = this.escaparHTML(node.textContent).replaceAll(regexp, "<mark>$&</mark>");
                // Se sustituye solo el nodo de texto (y no todo el innerHTML del padre)
                // para no perder los elementos hermanos del nodo encontrado
                const plantilla = document.createElement("template");
                plantilla.innerHTML = new_text;
                node.replaceWith(plantilla.content);
            }, this);
        }
    }

    escaparHTML(texto) {
        return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    }

    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach(function (mark) {
            mark.replaceWith(document.createTextNode(mark.textContent));
        });

        document.querySelector("body").normalize();
    }
}

const buscador = new Buscador();

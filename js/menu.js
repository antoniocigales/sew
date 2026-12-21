/* menu.js
   Clase Menu del proyecto LaVuelta2026
   Autor: Antonio Cigales Roces */

"use strict";

class Menu {

    constructor() {
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("header > nav");

        this.boton.addEventListener("click", this.desplegar.bind(this));
    }

    desplegar() {
        const nav = document.querySelector("nav");
        const abierto = nav.classList.toggle("abierto");

        this.boton.textContent = abierto ? "x" : "☰";
        this.boton.setAttribute("aria-expanded", abierto ? "true" : "false");
        this.boton.setAttribute("aria-label", abierto ? "Cerrar menú de navegación" : "Abrir menú de navegación");
    }
}

const menu = new Menu();

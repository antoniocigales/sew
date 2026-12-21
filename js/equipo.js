/* equipo.js
   Clases Ciclista y Equipo del proyecto LaVuelta2026
   Autor: Antonio Cigales Roces */

"use strict";

class Ciclista {

    constructor(dorsal, nombre, apellidos, fechaNacimiento, nacionalidad, nacionalidadCodigo) {
        this.dorsal = dorsal;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
        this.nacionalidadCodigo = nacionalidadCodigo;
    }

    getNombreCompleto() {
        return this.nombre + " – " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {

    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = [];
    }

    rellenarAtributos(director, categoria, paginaWeb) {
        this.director = director;
        this.categoria = categoria;
        this.paginaWeb = paginaWeb;
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        let lista = "<ul>";
        lista += "<li>Director: " + this.director + "</li>";
        lista += "<li>Categoría: " + this.categoria + "</li>";
        lista += "</ul>";
        return lista;
    }

    getPaginaWeb() {
        const seccion = document.querySelector("main section");
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.title = "Ficha del equipo " + this.nombre + " en la web oficial de La Vuelta";
        enlace.textContent = "Ficha del equipo en la web oficial de La Vuelta";
        parrafo.appendChild(enlace);
        seccion.appendChild(parrafo);
    }

    async leerEquipo() {
        try {
            const respuesta = await fetch("js/recursos/lavuelta.json");
            if (!respuesta.ok) {
                throw new Error("HTTP " + respuesta.status);
            }
            const datos = await respuesta.json();
            const datosEquipo = datos.equipos.find(e => e.codigo_uci === this.codigoUCI);
            this.alinearCiclistas(datosEquipo);
        } catch (error) {
            console.error("No se ha podido leer el fichero lavuelta.json: " + error.message);
        }
    }

    alinearCiclistas(datosEquipo) {
        datosEquipo.corredores.forEach(corredor => {
            this.alineacion.push(new Ciclista(corredor.dorsal, corredor.nombre, corredor.apellidos,
                corredor.fecha_nacimiento, corredor.nacionalidad, corredor.nacionalidad_codigo));
        });
    }

    mostrarAlineacion() {
        const seccion = document.querySelector("main > section:last-of-type");
        const ordenados = [...this.alineacion].sort((a, b) => a.getDorsal() - b.getDorsal());

        ordenados.forEach(ciclista => {
            let articulo = "<article>";
            articulo += "<h4>" + ciclista.getNombreCompleto() + "</h4>";
            articulo += "<img src=\"multimedia/ciclista.png\" width=\"128\" height=\"128\" " +
                "alt=\"Icono de un ciclista genérico\" />";
            articulo += "<p>Dorsal " + ciclista.getDorsal() + "</p>";
            articulo += "<p>" + ciclista.getInformacionAdicional() + "</p>";
            articulo += "</article>";
            seccion.insertAdjacentHTML("beforeend", articulo);
        });
    }
}

const equipo = new Equipo("Pinarello-Q36.5 Pro Cycling Team", "Q36", "Suiza");
equipo.rellenarAtributos("Alex Sans Vega", "UCI ProTeam",
    "https://www.lavuelta.es/es/equipo/PQT/pinarello-q36-5-pro-cycling-team");

const seccionEquipo = document.createElement("section");

const encabezadoEquipo = document.createElement("h3");
encabezadoEquipo.textContent = equipo.datosBasicos() + " - " + equipo.getPais();
seccionEquipo.appendChild(encabezadoEquipo);

seccionEquipo.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

const tituloEquipo = document.querySelector("main h2");
tituloEquipo.insertAdjacentElement("afterend", seccionEquipo);

equipo.getPaginaWeb();
equipo.leerEquipo().then(() => equipo.mostrarAlineacion());

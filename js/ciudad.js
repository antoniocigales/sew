/* ciudad.js
   Clase Ciudad del proyecto LaVuelta2026
   Autor: Antonio Cigales Roces */

"use strict";

class Ciudad {

    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.latitud = 0;
        this.longitud = 0;
        this.altitud = 0;
    }

    rellenarAtributos(poblacion, latitud, longitud, altitud) {
        this.poblacion = poblacion;
        this.latitud = latitud;
        this.longitud = longitud;
        this.altitud = altitud;
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        let lista = "<ul>";
        lista += "<li>Gentilicio: " + this.gentilicio + "</li>";
        lista += "<li>Población: " + this.poblacion.toLocaleString("es-ES") + " habitantes</li>";
        lista += "</ul>";
        return lista;
    }

    escribeCoordenadas() {
        const seccion = document.querySelector("main section");
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas del centro de la ciudad: latitud " + this.latitud +
            "º, longitud " + this.longitud + "º, altitud " + this.altitud + " m";
        seccion.appendChild(parrafo);
    }

    /* Llamada AJAX con jQuery al servicio web de OpenWeatherMap para obtener,
       en formato XML, el tiempo actual en el punto de salida de la etapa */
    getMeteorologia() {
        const apiKey = "b3a46a248f5b0b2f3321c7744697871a";
        const url = "https://api.openweathermap.org/data/2.5/weather?lat=" + this.latitud +
            "&lon=" + this.longitud + "&mode=xml&units=metric&lang=es&appid=" + apiKey;

        $.ajax({
            dataType: "xml",
            url: url,
            method: "GET",
            success: function (datos) {
                const meteorologia = this.procesarXML(datos);
                this.mostrarMeteorologia(meteorologia);
            }.bind(this),
            error: function () {
                $("main").append($("<p></p>").text(
                    "No se ha podido obtener la información meteorológica de " + this.nombre));
            }.bind(this)
        });
    }

    /* Extrae del objeto XML la información meteorológica que se va a mostrar */
    procesarXML(datos) {
        const xml = $(datos);

        /* Las horas de salida y puesta del sol vienen en UTC: se pasan a hora local */
        const horaLocal = function (horaUTC) {
            return new Date(horaUTC + "Z").toLocaleTimeString("es-ES", {
                timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit"
            });
        };

        return {
            temperatura: xml.find("temperature").attr("value"),
            sensacionTermica: xml.find("feels_like").attr("value"),
            humedad: xml.find("humidity").attr("value"),
            presion: xml.find("pressure").attr("value"),
            velocidadViento: xml.find("wind speed").attr("value"),
            direccionViento: this.traducirDireccion(xml.find("wind direction").attr("code"),
                xml.find("wind direction").attr("name")),
            gradosViento: xml.find("wind direction").attr("value"),
            salidaSol: horaLocal(xml.find("city sun").attr("rise")),
            puestaSol: horaLocal(xml.find("city sun").attr("set")),
            descripcion: xml.find("weather").attr("value"),
            icono: xml.find("weather").attr("icon")
        };
    }

    /* OpenWeatherMap da el nombre de la dirección del viento en inglés;
       se traduce a partir de su código (N, NNE, NE...) */
    traducirDireccion(codigo, nombre) {
        const direcciones = {
            N: "Norte", NNE: "Nornoreste", NE: "Noreste", ENE: "Estenoreste",
            E: "Este", ESE: "Estesureste", SE: "Sureste", SSE: "Sursureste",
            S: "Sur", SSW: "Sursuroeste", SW: "Suroeste", WSW: "Oestesuroeste",
            W: "Oeste", WNW: "Oestenoroeste", NW: "Noroeste", NNW: "Nornoroeste"
        };
        return direcciones[codigo] || nombre;
    }

    /* Añade a meteorologia.html una sección con el icono y una lista
       no ordenada con los datos meteorológicos */
    mostrarMeteorologia(meteorologia) {
        const hoy = new Date().toLocaleDateString("es-ES", {
            day: "2-digit", month: "2-digit", year: "numeric"
        });

        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("El tiempo meteorológico hoy (" + hoy + ")"));

        seccion.append($("<img />").attr({
            src: "https://openweathermap.org/img/wn/" + meteorologia.icono + "@2x.png",
            alt: "Icono del tiempo: " + meteorologia.descripcion
        }));

        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text("Temperatura: " + meteorologia.temperatura + " ºC"));
        lista.append($("<li></li>").text("Sensación térmica: " + meteorologia.sensacionTermica + " ºC"));
        lista.append($("<li></li>").text("Humedad: " + meteorologia.humedad + " %"));
        lista.append($("<li></li>").text("Presión atmosférica: " + meteorologia.presion + " hPa"));
        lista.append($("<li></li>").text("Velocidad del viento: " + meteorologia.velocidadViento + " m/s"));
        lista.append($("<li></li>").text("Dirección del viento: " + meteorologia.direccionViento +
            " (" + meteorologia.gradosViento + "º)"));
        lista.append($("<li></li>").text("Salida del sol: " + meteorologia.salidaSol));
        lista.append($("<li></li>").text("Puesta del sol: " + meteorologia.puestaSol));
        seccion.append(lista);

        $("main").append(seccion);
    }
}

const ciudad = new Ciudad("Almuñécar", "España", "Almuñequero/a");
ciudad.rellenarAtributos(27715, 36.7339, -3.6907, 14);

const seccionCiudad = document.createElement("section");

const encabezado = document.createElement("h3");
encabezado.textContent = ciudad.getCiudad() + " (" + ciudad.getPais() + ")";
seccionCiudad.appendChild(encabezado);

seccionCiudad.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

const tituloMeteorologia = document.querySelector("main h2");
tituloMeteorologia.insertAdjacentElement("afterend", seccionCiudad);

ciudad.escribeCoordenadas();
ciudad.getMeteorologia();

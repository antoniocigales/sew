/* etapa.js
   Clase Etapa del proyecto LaVuelta2026
   Lee con API File el archivo etapaEsquema.xml desde la máquina cliente
   y representa su información en etapa.html usando jQuery
   Autor: Antonio Cigales Roces */

"use strict";

class Etapa {

    /* Escucha el evento "change" del input de tipo file; cuando el usuario
       selecciona un archivo se invoca a cargarArchivo() */
    constructor() {
        this.xml = null;

        const input = document.querySelector("input[type='file']");
        input.addEventListener("change", function (evento) {
            this.cargarArchivo(evento.target.files);
        }.bind(this));
    }

    /* Lee con API File (FileReader) el archivo seleccionado. Cuando la lectura
       termina, guarda su contenido en el atributo xml e invoca a procesarXML() */
    cargarArchivo(archivos) {
        const archivo = archivos[0];

        if (!archivo || !archivo.name.toLowerCase().endsWith(".xml")) {
            this.mostrarError("El archivo seleccionado no es un archivo XML");
            return;
        }

        const lector = new FileReader();
        lector.onload = function () {
            this.xml = lector.result;
            this.procesarXML();
        }.bind(this);
        lector.onerror = function () {
            this.mostrarError("No se ha podido leer el archivo " + archivo.name);
        }.bind(this);
        lector.readAsText(archivo);
    }

    /* Convierte el texto del atributo xml en un documento XML y genera,
       en orden, todo el contenido de etapa.html */
    procesarXML() {
        let documento;
        try {
            documento = $($.parseXML(this.xml));
        } catch (error) {
            this.mostrarError("El archivo seleccionado no contiene un XML bien formado");
            return;
        }
        this.etapa = documento.find("etapa");

        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        /* Ejercicio 5: mapa dinámico con el recorrido de etapa.kml, debajo de la altimetría */
        const cargador = new CargadorKML("xml/etapa.kml");
        cargador.leerArchivoKML();

        this.limpiarSelector();
    }

    /* Devuelve el texto de un elemento hijo del elemento raíz etapa */
    dato(nombre) {
        return this.etapa.children(nombre).text().trim();
    }

    /* Pasa una fecha "AAAA-MM-DD" a "DD/MM/AAAA" */
    formatearFecha(fecha) {
        const partes = fecha.split("-");
        return partes[2] + "/" + partes[1] + "/" + partes[0];
    }

    /* Pasa una duración ISO 8601 (por ejemplo PT4H34M0S) a "4 h 34 min 0 s" */
    formatearTiempo(duracion) {
        const partes = duracion.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (!partes) {
            return duracion;
        }
        const horas = Number(partes[1] || 0);
        const minutos = Number(partes[2] || 0);
        const segundos = Number(partes[3] || 0);
        return horas + " h " + minutos + " min " + segundos + " s";
    }

    /* Devuelve un texto con la latitud, longitud y altitud de un lugar */
    coordenadas(lugar) {
        return "latitud " + lugar.children("latitud").text() + "º, longitud " +
            lugar.children("longitud").text() + "º, altitud " +
            lugar.children("altitud").text() + " m";
    }

    /* Tarea 6: el h2 pasa a ser
       "Etapa <num>: <salida> a <meta> (<fecha>)" */
    actualizarTitulo() {
        const fecha = this.dato("fechaEtapa");
        const titulo = $("main > h2");

        titulo.text("Etapa " + this.dato("numeroEtapa") + ": " + this.dato("ciudadInicio") +
            " a " + this.dato("ciudadFinal") + " (");
        titulo.append($("<time></time>").attr("datetime", fecha).text(this.formatearFecha(fecha)));
        titulo.append(")");
    }

    /* Tarea 7: sección "Datos" con una lista no ordenada con la información
       general y, debajo, un h4 "Referencias" con la lista de enlaces */
    generarInformacionGeneral() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Datos"));

        const longitud = this.etapa.children("longitudEtapa");
        const desnivel = this.etapa.children("desnivelEtapa");

        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text("Longitud: " + longitud.text() + " " + longitud.attr("unidades")));
        lista.append($("<li></li>").text("Desnivel: " + desnivel.text() + " " + desnivel.attr("unidades")));
        lista.append($("<li></li>").text("Tiempo del ganador: " + this.formatearTiempo(this.dato("tiempoGanador"))));
        lista.append($("<li></li>").text("Coordenadas de la salida (" + this.dato("ciudadInicio") + "): " +
            this.coordenadas(this.etapa.children("lugarSalida"))));
        lista.append($("<li></li>").text("Coordenadas de la meta (" + this.dato("ciudadFinal") + "): " +
            this.coordenadas(this.etapa.children("lugarLlegada"))));
        seccion.append(lista);

        seccion.append($("<h4></h4>").text("Referencias"));
        const referencias = $("<ul></ul>");
        this.etapa.find("referencias > referencia").each(function () {
            const url = $(this).text().trim();
            const enlace = $("<a></a>").attr({
                href: url,
                target: "_blank",
                title: "Abrir la referencia en una nueva pestaña"
            }).text(url);
            referencias.append($("<li></li>").append(enlace));
        });
        seccion.append(referencias);

        $("main").append(seccion);
    }

    /* Crea un h4 con el tipo de clasificación y una lista ordenada con sus
       clasificados (nombre y tiempo). Los hijos se recorren de forma genérica
       porque cada clasificación usa nombres de elemento distintos */
    generarClasificacion(seccion, tipo, nombreElemento) {
        seccion.append($("<h4></h4>").text(tipo));

        const lista = $("<ol></ol>");
        this.etapa.find("clasificacion > " + nombreElemento).children().each(function (indice, elemento) {
            const clasificado = $(elemento);
            const diferencia = clasificado.attr("diferencia");
            /* El primero lleva su tiempo; en la etapa ese tiempo es el elemento tiempoGanador */
            const tiempo = diferencia
                ? "a " + this.formatearTiempo(diferencia)
                : this.formatearTiempo(clasificado.attr("tiempo") || this.dato("tiempoGanador"));
            lista.append($("<li></li>").text(clasificado.text().trim() + " (" + tiempo + ")"));
        }.bind(this));
        seccion.append(lista);
    }

    /* Tarea 8: sección "Clasificaciones" con las clasificaciones de etapa,
       general y general por equipos */
    generarClasificaciones() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Clasificaciones"));

        this.generarClasificacion(seccion, "Clasificación de la etapa", "clasificacionEtapa");
        this.generarClasificacion(seccion, "Clasificación general", "clasificacionGeneral");
        this.generarClasificacion(seccion, "Clasificación general por equipos", "clasificacionEquipos");

        $("main").append(seccion);
    }

    /* Devuelve el tipo MIME de un archivo multimedia a partir de su extensión */
    tipoMIME(ruta, tipoBase) {
        const extension = ruta.split(".").pop().toLowerCase();
        const tipos = {
            mp3: "audio/mpeg",
            wav: "audio/wav",
            ogg: tipoBase + "/ogg",
            mp4: tipoBase + "/mp4",
            webm: tipoBase + "/webm"
        };
        return tipos[extension] || tipoBase + "/" + extension;
    }

    /* Añade a la sección un grupo (subsección con un h4) con los elementos recibidos.
       Si no hay elementos, no se crea el grupo */
    agregarGrupo(seccion, titulo, elementos) {
        if (elementos.length > 0) {
            const grupo = $("<section></section>");
            grupo.append($("<h4></h4>").text(titulo));
            grupo.append(elementos);
            seccion.append(grupo);
        }
    }

    /* Tarea 9: sección "Multimedia" con todas las fotos, vídeos y sonidos,
       separados en tres grupos */
    generarMultimedia() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Multimedia"));

        const nombreEtapa = this.dato("nombreEtapa");
        const fotos = [];
        const videos = [];
        const audios = [];

        this.etapa.find("multimedia foto").each(function (indice, elemento) {
            fotos.push($("<img />").attr({
                src: $(elemento).text().trim(),
                alt: "Fotografía " + (indice + 1) + " de la etapa " + nombreEtapa
            }));
        });

        this.etapa.find("multimedia video").each(function (indice, elemento) {
            const ruta = $(elemento).text().trim();
            const video = $("<video></video>").attr("controls", "controls");
            video.append($("<source />").attr({ src: ruta, type: this.tipoMIME(ruta, "video") }));
            video.append("Tu navegador no puede reproducir este vídeo.");
            videos.push(video);
        }.bind(this));

        this.etapa.find("multimedia sonido").each(function (indice, elemento) {
            const ruta = $(elemento).text().trim();
            const audio = $("<audio></audio>").attr("controls", "controls");
            audio.append($("<source />").attr({ src: ruta, type: this.tipoMIME(ruta, "audio") }));
            audio.append("Tu navegador no puede reproducir este audio.");
            audios.push(audio);
        }.bind(this));

        this.agregarGrupo(seccion, "Fotografías", fotos);
        this.agregarGrupo(seccion, "Vídeos", videos);
        this.agregarGrupo(seccion, "Audios", audios);

        $("main").append(seccion);
    }

    /* Tarea 10: sección "Altimetría" con el gráfico xml/altimetria.svg.
       Se coloca en último lugar del documento */
    generarAltimetria() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Altimetría"));
        seccion.append($("<img />").attr({
            src: "xml/altimetria.svg",
            alt: "Gráfico de altimetría de la etapa " + this.dato("nombreEtapa")
        }));

        $("main").append(seccion);
    }

    /* Tarea 11: elimina el label y el input usados para leer el archivo */
    limpiarSelector() {
        $("main > label[for='archivoXML']").remove();
        $("#archivoXML").remove();
        $("main > p[role='alert']").remove();
    }

    /* Muestra un mensaje de error debajo del selector de archivo */
    mostrarError(mensaje) {
        $("main > p[role='alert']").remove();
        $("#archivoXML").after($("<p></p>").attr("role", "alert").text(mensaje));
    }
}

/* Ejercicio 5: lee etapa.kml con fetch() y dibuja el recorrido sobre un mapa dinámico de Leaflet */
class CargadorKML {

    constructor(ruta_kml) {
        this.ruta_kml = ruta_kml;
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
    }

    /* Lee el archivo con fetch(), guarda su contenido en el atributo xml e invoca,
       en este orden, a procesarArchivoKML() e insertarCapaKML() */
    leerArchivoKML() {
        /* La sección se crea antes de la lectura asíncrona para que quede siempre bajo la altimetría */
        this.seccion = $("<section></section>");
        this.seccion.append($("<h3></h3>").text("Mapa dinámico"));
        $("main").append(this.seccion);

        fetch(this.ruta_kml)
            .then(function (respuesta) {
                if (!respuesta.ok) {
                    throw new Error("Error " + respuesta.status + " al leer " + this.ruta_kml);
                }
                return respuesta.text();
            }.bind(this))
            .then(function (texto) {
                this.xml = texto;
                this.procesarArchivoKML();
                this.insertarCapaKML();
            }.bind(this))
            .catch(function () {
                this.seccion.append($("<p></p>").text("No se ha podido cargar el recorrido de la etapa."));
            }.bind(this));
    }

    /* Guarda en puntos_kml todos los puntos del recorrido y en salida el primero.
       KML usa "longitud,latitud,altitud"; Leaflet espera [latitud, longitud] */
    procesarArchivoKML() {
        const documento = new DOMParser().parseFromString(this.xml, "application/xml");
        const linea = documento.querySelector("LineString > coordinates");
        const nodos = linea !== null ? [linea] : Array.from(documento.querySelectorAll("coordinates"));

        this.puntos_kml = [];
        nodos.forEach(function (nodo) {
            nodo.textContent.trim().split(/\s+/).forEach(function (tripleta) {
                const valores = tripleta.split(",").map(Number);
                if (valores.length >= 2 && !isNaN(valores[0]) && !isNaN(valores[1])) {
                    this.puntos_kml.push([valores[1], valores[0]]);
                }
            }, this);
        }, this);
        this.salida = this.puntos_kml[0];
    }

    /* Mapa de OpenStreetMap con la línea del recorrido y un marcador en la salida */
    insertarCapaKML() {
        const contenedor = $("<div></div>");
        this.seccion.append(contenedor);

        const mapa = L.map(contenedor[0]);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a>"
        }).addTo(mapa);

        const recorrido = L.polyline(this.puntos_kml, { color: "#8B0000", weight: 4 }).addTo(mapa);
        L.marker(this.salida, { alt: "Salida de la etapa" }).addTo(mapa).bindPopup("Salida de la etapa");

        /* Centrado en la salida, con el zoom que permite ver todo el recorrido alrededor de ella:
           se amplían los límites con el reflejo del recorrido respecto a la salida */
        const limites = recorrido.getBounds();
        const lat = this.salida[0], lon = this.salida[1];
        const norte = limites.getNorth(), sur = limites.getSouth();
        const este = limites.getEast(), oeste = limites.getWest();
        limites.extend([2 * lat - norte, 2 * lon - este]);
        limites.extend([2 * lat - sur, 2 * lon - oeste]);
        mapa.setView(this.salida, mapa.getBoundsZoom(limites));
    }
}

const etapa = new Etapa();

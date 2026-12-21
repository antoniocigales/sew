/* noticias.js
   Clase Noticias del proyecto LaVuelta2026
   Noticias obtenidas del servicio web TheNewsApi mediante fetch()
   Autor: Antonio Cigales Roces */

"use strict";

class Noticias {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apiKey = "aT4R1D8FPJ37fXiQSThz8MzMvYFLJaOJFfZnVK7v";
    }

    /* Llamada al servicio web con fetch(). Devuelve una promesa
       que se resuelve con el objeto JSON de la respuesta */
    buscar() {
        const parametros = "?api_token=" + this.apiKey +
            "&search=" + encodeURIComponent(this.busqueda) +
            "&language=es";

        return fetch(this.url + parametros)
            .then(function (respuesta) {
                if (!respuesta.ok) {
                    throw new Error("Error " + respuesta.status + " al consultar TheNewsApi");
                }
                return respuesta.json();
            });
    }

    /* Extrae del objeto JSON las noticias obtenidas: titular, entradilla,
       enlace y nombre de la fuente de cada una */
    procesarInformacion(datos) {
        const noticias = [];

        $.each(datos.data, function (i, noticia) {
            noticias.push({
                titular: noticia.title,
                entradilla: noticia.description !== "" ? noticia.description : noticia.snippet,
                enlace: noticia.url,
                fuente: noticia.source
            });
        });

        return noticias;
    }

    /* Añade al final del main de index.html (debajo del carrusel)
       una sección "Noticias" con la información de cada noticia */
    mostrarNoticias(noticias) {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Noticias"));

        if (noticias.length === 0) {
            seccion.append($("<p></p>").text("No se han encontrado noticias."));
        }

        $.each(noticias, function (i, noticia) {
            seccion.append($("<h4></h4>").text(noticia.titular));
            seccion.append($("<p></p>").text(noticia.entradilla));

            const enlace = $("<a></a>")
                .attr({ href: noticia.enlace, title: "Leer la noticia completa en " + noticia.fuente })
                .text("Fuente: " + noticia.fuente);
            seccion.append($("<p></p>").append(enlace));
        });

        $("main").append(seccion);
    }

    /* Busca las noticias, las procesa y las muestra en el documento */
    cargarNoticias() {
        this.buscar()
            .then(function (datos) {
                this.mostrarNoticias(this.procesarInformacion(datos));
            }.bind(this))
            .catch(function () {
                const seccion = $("<section></section>");
                seccion.append($("<h3></h3>").text("Noticias"));
                seccion.append($("<p></p>").text("No se han podido obtener las noticias."));
                $("main").append(seccion);
            });
    }
}

const noticias = new Noticias("Vuelta España 2026 Q36.5");
noticias.cargarNoticias();

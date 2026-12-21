/* carrusel.js
   Clase Carrusel del proyecto LaVuelta2026
   Carrusel de imágenes obtenidas del servicio web de Flickr mediante jQuery
   Autor: Antonio Cigales Roces */

"use strict";

class Carrusel {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
    }

    /* Llamada AJAX con jQuery al servicio web de Flickr.
       Devuelve la petición jQuery, que se resuelve con el objeto JSON
       de las fotos que responden al término de búsqueda. */
    getFotografias() {
        const flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";

        return $.getJSON(flickrAPI, {
            tags: this.busqueda,
            tagmode: "any",
            format: "json"
        })
            .done(function (datos) {
                /* Se sustituye el sufijo "_m" (240 px) por "_z" (640 px en el borde
                   más grande) para que todas las imágenes tengan el mismo tamaño */
                $.each(datos.items, function (i, item) {
                    item.media.m = item.media.m.replace("_m.", "_z.");
                });
                const fotografias = this.procesarJSONFotografias(datos);
                this.mostrarFotografias(fotografias);
            }.bind(this));
    }

    /* Extrae del objeto JSON la información de 5 fotografías diferentes
       (actual va de 0 a maximo, es decir, maximo + 1 fotos).
       Devuelve un array de objetos con la url, el título, el autor y el enlace. */
    procesarJSONFotografias(datos) {
        const fotografias = [];
        const urls = [];

        $.each(datos.items, function (i, item) {
            if (fotografias.length > this.maximo) {
                return false;
            }
            if (!urls.includes(item.media.m)) {
                urls.push(item.media.m);
                fotografias.push({
                    url: item.media.m,
                    titulo: item.title,
                    autor: item.author,
                    enlace: item.link
                });
            }
        }.bind(this));

        return fotografias;
    }

    /* Crea un artículo con el encabezado "Instantáneas de LaVuelta" y la
       primera de las fotografías obtenidas, y lo añade al main de index.html
       justo debajo de su encabezado */
    mostrarFotografias(fotografias) {
        if (fotografias.length === 0) {
            return;
        }

        const foto = fotografias[this.actual];

        const articulo = $("<article></article>");
        const encabezado = $("<h2></h2>").text("Instantáneas de LaVuelta");
        const imagen = $("<img />").attr({
            src: foto.url,
            alt: foto.titulo !== "" ? foto.titulo : "Fotografía de La Vuelta obtenida de Flickr"
        });

        articulo.append(encabezado, imagen);
        /* Se coloca justo debajo del encabezado del main para que quede siempre
           encima de las noticias, aunque estas lleguen antes */
        $("main > h2").after(articulo);

        /* Cambio de fotografía cada 3 segundos. bind mantiene el contexto (this)
           y pasa el array de fotografías a cambiarFotografia() */
        setInterval(this.cambiarFotografia.bind(this, fotografias), 3000);
    }

    /* Avanza a la siguiente fotografía del carrusel; al llegar a la última
       (actual === maximo) vuelve a empezar por la primera */
    cambiarFotografia(fotografias) {
        this.actual = this.actual < this.maximo ? this.actual + 1 : 0;

        /* Si Flickr devolvió menos fotos de las esperadas se vuelve a la primera */
        if (this.actual >= fotografias.length) {
            this.actual = 0;
        }

        const foto = fotografias[this.actual];
        $("article h2 + img").attr({
            src: foto.url,
            alt: foto.titulo !== "" ? foto.titulo : "Fotografía de La Vuelta obtenida de Flickr"
        });
    }
}

const carrusel = new Carrusel("lavuelta,indurain,lavuelta2026,vueltaespaña,vueltaciclista");
carrusel.getFotografias();

<?php
/* Vista admin.php del proyecto LaVuelta2026 (patrón MVC)
   Autor: Antonio Cigales Roces */

// Uso estricto de tipos
declare(strict_types=1);
// Incorpora la clase ControladorAdmin
require_once 'controladorAdmin.php';
// Crea una instancia del controlador
$controlador = new ControladorAdmin();
// Obtiene el contenido HTML que se incorpora al <main>
$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="Antonio Cigales Roces" />
    <meta name="description" content="Documento admin.php del proyecto LaVuelta2026: zona privada de administración de la base de datos" />

    <meta name ="viewport" content ="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css" />

    <link rel="icon" href="../multimedia/icono.ico" />

    <!--Scripts del menú para móviles y del buscador-->
    <script src="../js/menu.js" defer></script>
    <script src="../js/buscador.js" defer></script>
</head>

<body>
    <header>
        <h1><a href="../index.html" title="Página de inicio de LaVuelta2026">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="../index.html" title="Página de inicio de LaVuelta2026">Inicio</a>
            <a href="../ciclista.html" title="Información sobre el ciclista">Ciclista</a>
            <a href="../equipo.html" title="Información sobre el equipo del ciclista">Equipo</a>
            <a href="../etapa.html" title="Información sobre la etapa de La Vuelta 2026">Etapa</a>
            <a href="../meteorologia.html" title="Previsión meteorológica de la etapa">Meteorología</a>
            <a href="../clasificaciones.php" title="Clasificaciones de La Vuelta 2026">Clasificaciones</a>
            <a href="../juegos.html" title="Juegos sobre La Vuelta 2026">Juegos</a>
            <a href="../ayuda.html" title="Ayuda sobre el uso del sitio web">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="../multimedia/buscador32x32.png" alt="icono lupa" width="16" height="16" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="admin.php" aria-current="page" title="Zona privada de administración de LaVuelta2026"><img src="../multimedia/admin32x32.png" alt="icono admin" width="16" height="16" /> Admin</a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li><a href="../index.html" title="Página de inicio de LaVuelta2026">Inicio</a></li>
            <li>&gt;&gt;</li>
            <li>Admin</li>
        </ol>
    </nav>

    <main>
        <?= $contenidoMain ?>
    </main>

    <footer>
        <p>Antonio Cigales Roces</p>
        <address>
            <a href="mailto:uo307137@uniovi.es" title="Enviar un correo electrónico al autor">uo307137@uniovi.es</a>
        </address>
    </footer>

</body>
</html>

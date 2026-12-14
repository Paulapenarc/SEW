<?php
declare(strict_types=1);

require_once 'php/controladorClasificaciones.php';

$controlador = new ControladorClasificaciones();
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>

<html lang="es">

<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="Paula Peña" />
    <meta name="description" content="Documento clasificaciones del proyecto LaVuelta2026" />

    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />

    <link href="multimedia/favicon.ico" rel="icon" />

    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>

</head>

<body>
    <header>
        <a href="index.html">
            <h1>LaVuelta2026</h1>
        </a>

        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>

        <nav>
            <a href="index.html" title="Inicio de la página">Inicio</a>
            <a href="ciclista.html" title="Información sobre el ciclista">Ciclista</a>
            <a href="equipo.html" title="Información sobre el equipo">Equipo</a>
            <a href="etapa.html" title="Información sobre la etapa">Etapa</a>
            <a href="meteorologia.html" title="Información sobre la meteorología">Meteorología</a>
            <a href="clasificaciones.php" title="Clasificaciones de la etapa" aria-current="page">Clasificaciones</a>
            <a href="juegos.html" title="Juego de preguntas sobre la etapa">Juegos</a>
            <a href="ayuda.html" title="Ayuda de la página">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda">
                <img src="multimedia/buscador.png" alt="icono lupa" width="16" height="16"/>
            </label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>

        <a href="php/admin.php" title="Administrador">
            <img src="multimedia/admin.png" alt="icono admin" width="16" height="16" />
            Admin
        </a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li><a href="index.html">Inicio</a></li>
            <li>|</li>
            <li><a href="clasificaciones.php">Clasificaciones</a></li>
        </ol>
    </nav>

    <main>
        <?= $contenidoMain ?>
    </main>

    <footer>
        <p>Paula Peña Arcos</p>
        <address>
            <a href="mailto:UO306725@uniovi.es">UO306725@uniovi.es</a>
        </address>
    </footer>

</body>

</html>
<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos de conexión: servidor, usuario, contraseña y nombre de la base de datos */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* TODO: Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    /* Requiere control de excepciones y finally */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            $conexion?->close();
        }
    }

    /* TODO: Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    /* Requiere control de excepciones y finally */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            $conexion?->close();
        }
    }
    
    /* TODO: Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Es necesario rereactivar las claves foráneas antes de finalizar el método */ 
    /* Requiere control de excepciones y finally */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Se ha vaciado el contenido de todas las tablas de la base de datos.";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            /* Reactiva las claves foráneas aunque el script haya fallado a mitad */
            if ($conexion !== null) {
                try {
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                } catch (mysqli_sql_exception $e) {
                    /* La conexión ya no es utilizable: no hay nada que reactivar */
                }
                $conexion->close();
            }
        }
    }
    
    /* TODO: Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    /* Requiere control de excepciones y finally */
    public function cargarCSV(): string
    {
        $conexion = null;
        $sentencia = null;
        $archivo = false;
        try {
            $ruta = __DIR__ . "/etapas.csv";
            $archivo = fopen($ruta, "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo '$ruta'.");
            }

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarEtapa.sql"));

            fgetcsv($archivo, null, ";", "\"", "\\"); /* Se descarta la línea de cabecera */
            $insertadas = 0;
            while (($linea = fgetcsv($archivo, null, ";", "\"", "\\")) !== false) {
                if (count($linea) < 5) {
                    continue; /* Línea vacía o incompleta */
                }
                $etapa = (int) $linea[0];
                $fecha = $linea[1];
                $salida = $linea[2];
                $llegada = $linea[3];
                $kilometros = (float) $linea[4]; /* "214.3 km" -> 214.3 */
                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $insertadas++;
            }
            return "Se han cargado $insertadas etapas desde etapas.csv.";
        } catch (Exception $e) {
            return "Error al cargar las etapas (CSV): " . $e->getMessage();
        } finally {
            if ($archivo !== false) {
                fclose($archivo);
            }
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* TODO: Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    /* Requiere control de excepciones y finally */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;
        try {
            $ruta = __DIR__ . "/../js/recursos/lavuelta.json";
            $contenido = file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }
            $datos = json_decode($contenido, true);
            if (!is_array($datos) || !isset($datos["equipos"])) {
                throw new Exception("El archivo lavuelta.json no tiene el formato esperado.");
            }

            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $sentenciaCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            $numEquipos = 0;
            $numCorredores = 0;
            foreach ($datos["equipos"] as $indice => $equipo) {
                $idEquipo = $indice + 1;
                $codigoUci = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];
                $sentenciaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $sentenciaEquipo->execute();
                $numEquipos++;

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombre = $corredor["nombre"] . " " . $corredor["apellidos"];
                    $nacionalidad = $corredor["nacionalidad_codigo"];
                    $sentenciaCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $numCorredores++;
                }
            }
            return "Se han cargado $numEquipos equipos y $numCorredores corredores desde lavuelta.json.";
        } catch (Exception $e) {
            return "Error al cargar los equipos y corredores (JSON): " . $e->getMessage();
        } finally {
            $sentenciaEquipo?->close();
            $sentenciaCorredor?->close();
            $conexion?->close();
        }
    }

    /* TODO: Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    /* Requiere control de excepciones y finally */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            $ruta = __DIR__ . "/abandonos.xml";
            $contenido = file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }
            $xml = new SimpleXMLElement($contenido);

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));

            $insertados = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);
                    $sentencia->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $sentencia->execute();
                    $insertados++;
                }
            }
            return "Se han cargado $insertados abandonos desde abandonos.xml.";
        } catch (Exception $e) {
            return "Error al cargar los abandonos (XML): " . $e->getMessage();
        } finally {
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* TODO */
    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    /* Requiere control de excepciones y finally en la lectura del fichero csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
            $corredores = [];
            $archivo = false;
            try {
                $ruta = __DIR__ . "/etapa21.csv";
                $archivo = fopen($ruta, "r");
                if ($archivo === false) {
                    throw new Exception("No se pudo abrir el archivo '$ruta'.");
                }
                fgetcsv($archivo, null, ";", "\"", "\\"); /* Se descarta la línea de cabecera */
                while (($linea = fgetcsv($archivo, null, ";", "\"", "\\")) !== false) {
                    if (count($linea) < 8) {
                        continue;
                    }
                    $corredores[] = new Corredor(...array_map("trim", array_slice($linea, 0, 8)));
                }
            } catch (Exception $e) {
                throw new Exception("Error al leer la etapa 21 (etapa21.csv): " . $e->getMessage());
            } finally {
                if ($archivo !== false) {
                    fclose($archivo);
                }
            }
            return $corredores;
        }

        /* Procesa la información de la etapa desde ScraperVuelta y la devuelve */
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* TODO: Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    /* Se debe configurar el tiempo limite con set_time_limit para evitar el limite de tiempo de PHP para operaciones largas */
    /* Requiere control de excepciones y finally */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(300); /* Descargar varias etapas puede superar el límite de 30 s de PHP */

        $conexion = null;
        $sentencia = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            $insertados = 0;
            $sinDatos = [];
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $antes = $insertados;
                foreach ($this->descargarDatosEtapa($numEtapa) as $corredor) {
                    /* Se descartan las filas sin dorsal o sin puesto (por ejemplo "Sin datos") */
                    if (!ctype_digit($corredor->dorsal) || (int) $corredor->dorsal === 0
                        || !ctype_digit($corredor->puesto)) {
                        continue;
                    }
                    $dorsal = (int) $corredor->dorsal;
                    $posicion = (int) $corredor->puesto;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);
                    $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    $sentencia->execute();
                    $insertados++;
                }
                if ($insertados === $antes) {
                    $sinDatos[] = $numEtapa;
                }
            }

            $mensaje = "Se han cargado $insertados resultados de las etapas 1 a $etapa.";
            if (!empty($sinDatos)) {
                $mensaje .= " Etapas sin clasificación publicada: " . implode(", ", $sinDatos) . ".";
            }
            return $mensaje;
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            $sentencia?->close();
            $conexion?->close();
        }
    }
    
    /* TODO: Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    /* Requiere control de excepciones y finally */
    public function obtenerDatosClasificaciones(): array
    {
        $datos = [
            'etapaActual' => 0,
            'infoEtapa'   => '',
            'etapa'       => [],
            'general'     => [],
            'equipos'     => []
        ];

        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $ultima = $resultado->fetch_assoc()['ultima'];
            $resultado->free();

            if ($ultima !== null) {
                $etapa = (int) $ultima;
                $datos['etapaActual'] = $etapa;
                $datos['infoEtapa'] = $this->obtenerInfoEtapa($conexion, $etapa);
                $datos['etapa'] = $this->obtenerClasificacionEtapaIndividual($conexion, $etapa);
                $datos['general'] = $this->obtenerClasificacionGeneral($conexion, $etapa);
                $datos['equipos'] = $this->obtenerClasificacionEquipos($conexion, $etapa);
            }
            return $datos;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("Error al consultar la base de datos: " . $e->getMessage());
        } finally {
            $conexion?->close();
        }
    }

    /* TODO: Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $fila = $sentencia->get_result()->fetch_assoc();
        $sentencia->close();

        if ($fila === null) {
            return "";
        }
        $fecha = DateTime::createFromFormat("Y-m-d", $fila['fecha'])->format("d/m/Y");
        return $fila['salida'] . " > " . $fila['llegada'] . " - " . $fecha;
    }

    /* TODO: Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => (int) $fila['posicion'],
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => $fila['ciclista'],
                'nacionalidad' => $fila['nacionalidad'],
                'equipo'       => $fila['equipo'],
                'tiempo'       => $fila['tiempo']
            ];
        }
        $sentencia->close();
        return $clasificacion;
    }

    /* TODO: Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        $posicion = 1;
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => $posicion++,
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => $fila['ciclista'],
                'nacionalidad' => $fila['nacionalidad'],
                'equipo'       => $fila['equipo'],
                'tiempo'       => $fila['tiempo_total']
            ];
        }
        $sentencia->close();
        return $clasificacion;
    }

    /* TODO: Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        $sentencia->bind_param("i", $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        /* Agrupa los tiempos por equipo y etapa; la consulta los devuelve ordenados de menor a mayor */
        $equipos = [];
        while ($fila = $resultado->fetch_assoc()) {
            $id = (int) $fila['id_equipo'];
            $equipos[$id]['codigo_uci'] = $fila['codigo_uci'];
            $equipos[$id]['equipo'] = $fila['equipo'];
            $equipos[$id]['etapas'][(int) $fila['etapa']][] = (int) $fila['tiempo_segundos'];
        }
        $sentencia->close();

        /* Por cada etapa suma los 3 mejores tiempos; el total es la suma de todas las etapas.
           Un equipo que en alguna etapa no tiene 3 corredores clasificados queda fuera */
        $clasificacion = [];
        foreach ($equipos as $equipo) {
            $total = 0;
            $completo = count($equipo['etapas']) === $this->numeroEtapasConDatos($conexion, $hastaEtapa);
            foreach ($equipo['etapas'] as $tiempos) {
                if (count($tiempos) < 3) {
                    $completo = false;
                    break;
                }
                $total += array_sum(array_slice($tiempos, 0, 3));
            }
            if ($completo) {
                $clasificacion[] = [
                    'codigo_uci' => $equipo['codigo_uci'],
                    'equipo'     => $equipo['equipo'],
                    'segundos'   => $total
                ];
            }
        }

        usort($clasificacion, fn($a, $b) => $a['segundos'] <=> $b['segundos']);
        foreach ($clasificacion as $indice => &$fila) {
            $fila = [
                'posicion'   => $indice + 1,
                'codigo_uci' => $fila['codigo_uci'],
                'equipo'     => $fila['equipo'],
                'tiempo'     => $this->segundosATiempo($fila['segundos'])
            ];
        }
        unset($fila);
        return $clasificacion;
    }

    /* Número de etapas (hasta $hastaEtapa) que tienen clasificación cargada */
    private function numeroEtapasConDatos(mysqli $conexion, int $hastaEtapa): int
    {
        static $cache = [];
        if (!isset($cache[$hastaEtapa])) {
            $sentencia = $conexion->prepare("SELECT COUNT(DISTINCT etapa) AS n FROM clasificacion_etapa WHERE etapa <= ?");
            $sentencia->bind_param("i", $hastaEtapa);
            $sentencia->execute();
            $cache[$hastaEtapa] = (int) $sentencia->get_result()->fetch_assoc()['n'];
            $sentencia->close();
        }
        return $cache[$hastaEtapa];
    }

    /* Convierte segundos a "hh:mm:ss" (las horas pueden pasar de 24) */
    private function segundosATiempo(int $segundos): string
    {
        return sprintf("%02d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60);
    }

    /* Ejecuta un script con varias sentencias SQL y consume todos sus resultados */
    private function ejecutarScript(mysqli $conexion, string $script): void
    {
        $conexion->multi_query($script);
        do {
            $resultado = $conexion->store_result();
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
        } while ($conexion->more_results() && $conexion->next_result());
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos

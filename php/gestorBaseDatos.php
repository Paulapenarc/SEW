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

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    /* Requiere control de excepciones y finally */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            $conexion->multi_query($sql);
            while ($conexion->more_results()) {
                $conexion->next_result();
            }

            return "Base de datos creada correctamente";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    /* Requiere control de excepciones y finally */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $conexion->query($sql);

            return "Base de datos borrada correctamente";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Es necesario rereactivar las claves foráneas antes de finalizar el método */ 
    /* Requiere control de excepciones y finally */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            $conexion->multi_query($sql);
            while ($conexion->more_results()) {
                $conexion->next_result();
            }

            return "Base de datos reinicializada correctamente";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                $conexion->close();
            }
        }
    }
    
    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    /* Requiere control de excepciones y finally */
    public function cargarCSV(): string
    {
       $conexion = null;
        $archivo = null;
        try {
            $sql = $this->leerScriptSQL("insertarEtapa.sql");
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($sql);

            $archivo = fopen("etapas.csv", "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo etapas.csv");
            }

            /* La primera línea es la cabecera, se lee y no se guarda */
            fgetcsv($archivo, 0, ";");

            $contador = 0;
            while (($linea = fgetcsv($archivo, 0, ";")) !== false) {
                $etapa = (int) $linea[0];
                $fecha = $linea[1];
                $salida = $linea[2];
                $llegada = $linea[3];
                $kilometros = (float) str_replace(" km", "", $linea[4]);

                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $contador++;
            }

            $sentencia->close();
            return "Se han cargado " . $contador . " etapas correctamente";
        } catch (Exception $e) {
            return "Error al cargar las etapas: " . $e->getMessage();
        } finally {
            if ($archivo !== null && $archivo !== false) {
                fclose($archivo);
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    /* Requiere control de excepciones y finally */
    public function cargarJSON(): string
    {
        $conexion = null;
        try {
            $sqlEquipo = $this->leerScriptSQL("insertarEquipo.sql");
            $sqlCorredor = $this->leerScriptSQL("insertarCorredor.sql");

            $contenido = file_get_contents("../js/lavuelta.json"); // lee el archivo entero como texto
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo lavuelta.json");
            }
            $datos = json_decode($contenido, true); // convierte el texto en arrays de PHP
            if ($datos === null) {
                throw new Exception("El archivo lavuelta.json no tiene un formato JSON válido");
            }

            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo = $conexion->prepare($sqlEquipo);
            $sentenciaCorredor = $conexion->prepare($sqlCorredor);

            $idEquipo = 0;
            $numCorredores = 0;
            foreach ($datos["equipos"] as $equipo) {
                $idEquipo++;
                $codigo = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];
                $sentenciaEquipo->bind_param("iss", $idEquipo, $codigo, $nombreEquipo);
                $sentenciaEquipo->execute();

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = $corredor["dorsal"];
                    $nombre = $corredor["nombre"] . " " . $corredor["apellidos"];
                    $nacionalidad = $corredor["nacionalidad_codigo"];
                    $sentenciaCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $numCorredores++;
                }
            }

            $sentenciaEquipo->close();
            $sentenciaCorredor->close();
            return "Se han cargado " . $idEquipo . " equipos y " . $numCorredores . " corredores correctamente";
        } catch (Exception $e) {
            return "Error al cargar el JSON: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    /* Requiere control de excepciones y finally */
    public function cargarXML(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("insertarAbandono.sql");

            $contenido = file_get_contents("abandonos.xml");
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo abandonos.xml");
            }
            $xml = new SimpleXMLElement($contenido); // convierte el texto en un arbol xml.

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($sql);

            $contador = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];

                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = (string) $abandono;
                    $sentencia->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $sentencia->execute();
                    $contador++;
                }
            }

            $sentencia->close();
            return "Se han cargado " . $contador . " abandonos correctamente";
        } catch (Exception $e) {
            return "Error al cargar el XML: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    /* Requiere control de excepciones y finally en la lectura del fichero csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $corredores = [];
            $archivo = null;
            try {
                $archivo = fopen("etapa21.csv", "r");
                if ($archivo === false) {
                    throw new Exception("No se pudo abrir el archivo etapa21.csv");
                }

                fgetcsv($archivo, 0, ";");

                while (($linea = fgetcsv($archivo, 0, ";")) !== false) {
                    $corredores[] = new Corredor($linea[0], $linea[1], $linea[2], $linea[3],
                                                 $linea[4], $linea[5], $linea[6], $linea[7]);
                }
                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer etapa21.csv: " . $e->getMessage());
            } finally {
                if ($archivo !== null && $archivo !== false) {
                    fclose($archivo);
                }
            }
        }

        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    /* Se debe configurar el tiempo limite con set_time_limit para evitar el limite de tiempo de PHP para operaciones largas */
    /* Requiere control de excepciones y finally */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(300);
        $conexion = null;
        try {
            $sqlVaciar = $this->leerScriptSQL("vaciarClasificacionEtapa.sql");
            $sqlInsertar = $this->leerScriptSQL("insertarClasificacionEtapa.sql");

            $conexion = $this->conectarBaseDatos();
            $conexion->query($sqlVaciar);
            $sentencia = $conexion->prepare($sqlInsertar);

            $contador = 0;
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;

                    if ($dorsal === 0) {
                        continue;
                    }
                    $posicion = (int) $corredor->puesto;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion,
                                           $tiempo, $bonificacion, $penalizacion);
                    $sentencia->execute();
                    $contador++;
                }
            }

            $sentencia->close();
            return "Se han cargado " . $contador . " clasificaciones de las etapas 1 a " . $etapa;
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    /* Requiere control de excepciones y finally */
    public function obtenerDatosClasificaciones(): array
    {
       $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();

            $sql = $this->leerScriptSQL("consultarUltimaEtapa.sql");
            $resultado = $conexion->query($sql);
            $fila = $resultado->fetch_assoc();
            $etapa = (int) $fila["ultima"];

            if ($etapa === 0) {
                return [
                    "etapaActual" => 0,
                    "infoEtapa"   => "",
                    "etapa"       => [],
                    "general"     => [],
                    "equipos"     => []
                ];
            }

            return [
                "etapaActual" => $etapa,
                "infoEtapa"   => $this->obtenerInfoEtapa($conexion, $etapa),
                "etapa"       => $this->obtenerClasificacionEtapaIndividual($conexion, $etapa),
                "general"     => $this->obtenerClasificacionGeneral($conexion, $etapa),
                "equipos"     => $this->obtenerClasificacionEquipos($conexion, $etapa)
            ];
        } catch (Exception $e) {
            throw new Exception("Error al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sql = $this->leerScriptSQL("consultarInfoEtapa.sql");
        $sentencia = $conexion->prepare($sql);
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();
        $fila = $resultado->fetch_assoc(); // saca una fila como array con el nombre de cada columna.
        $sentencia->close();

        if ($fila === null) {
            return "";
        }

        $fecha = date("d/m/Y", strtotime($fila["fecha"]));
        return $fila["salida"] . " > " . $fila["llegada"] . " - " . $fecha;
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sql = $this->leerScriptSQL("consultarClasificacionEtapa.sql");
        $sentencia = $conexion->prepare($sql);
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();
        

        $clasificacion = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = $fila;
        }
        $sentencia->close();
        return $clasificacion;

    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sql = $this->leerScriptSQL("consultarClasificacionGeneral.sql");
        $sentencia = $conexion->prepare($sql);
        $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        $posicion = 0;
        while ($fila = $resultado->fetch_assoc()) {
            $posicion++;
            $clasificacion[] = [
                "posicion" => $posicion,
                "dorsal" => $fila["dorsal"],
                "ciclista" => $fila["ciclista"],
                "nacionalidad" => $fila["nacionalidad"],
                "equipo" => $fila["equipo"],
                "tiempo" => $fila["tiempo_total"]
            ];
        }
        $sentencia->close();
        return $clasificacion;
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sql = $this->leerScriptSQL("consultarClasificacionEquipos.sql");
        $sentencia = $conexion->prepare($sql);
        $sentencia->bind_param("i", $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        /* Agrupar los tiempos por etapa y equipo */
        $tiemposPorEtapa = [];
        $datosEquipos = [];
        while ($fila = $resultado->fetch_assoc()) {
            $id = $fila["id_equipo"];
            $tiemposPorEtapa[$fila["etapa"]][$id][] = $fila["tiempo_segundos"];
            $datosEquipos[$id] = ["codigo_uci" => $fila["codigo_uci"], "equipo" => $fila["equipo"]];
        }
        $sentencia->close();

        /* Sumar los 3 mejores tiempos de cada etapa y acumularlos por equipo */
        $totales = [];
        foreach ($tiemposPorEtapa as $equiposEtapa) {
            foreach ($equiposEtapa as $id => $tiempos) {
                $mejoresTres = array_slice($tiempos, 0, 3); // coge los 3 mejores.
                if (!isset($totales[$id])) {
                    $totales[$id] = 0;
                }
                $totales[$id] += array_sum($mejoresTres);
            }
        }

        /* Ordenar de menor a mayor tiempo y montar la clasificación */
        asort($totales);
        $clasificacion = [];
        $posicion = 0;
        foreach ($totales as $id => $segundos) {
            $posicion++;
            $clasificacion[] = [
                "posicion" => $posicion,
                "codigo_uci" => $datosEquipos[$id]["codigo_uci"],
                "equipo" => $datosEquipos[$id]["equipo"],
                "tiempo" => sprintf("%02d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60)
            ];
        }
        return $clasificacion;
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

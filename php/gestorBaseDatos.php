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
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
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

    public function crearBaseDatos(): string
    {
        $conexion = null;

        try {
            $sql = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            if ($conexion->multi_query($sql)) {
                do {
                    if ($resultado = $conexion->store_result()) {
                        $resultado->free();
                    }
                } while ($conexion->more_results() && $conexion->next_result());
            }

            return "Base de datos y tablas creadas correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al crear la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    public function borrarBaseDatos(): string
    {
        $conexion = null;

        try {
            $sql = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $conexion->query($sql);

            return "Base de datos eliminada correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al borrar la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    public function inicializarBaseDatos(): string
    {
        $conexion = null;

        try {
            $sql = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            if ($conexion->multi_query($sql)) {
                do {
                    if ($resultado = $conexion->store_result()) {
                        $resultado->free();
                    }
                } while ($conexion->more_results() && $conexion->next_result());
            }

            return "Base de datos reinicializada correctamente. Todas las tablas han quedado vacías.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al reinicializar la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                try {
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1;");
                } catch (mysqli_sql_exception $e) {
                }
                $conexion->close();
            }
        }
    }
    
    public function cargarCSV(): string
    {
        $conexion = null;
        $stmt = null;
        $archivo = null;

        try {
            $ruta = __DIR__ . "/etapas.csv";
            if (!file_exists($ruta)) {
                throw new Exception("No se encuentra el archivo '$ruta'.");
            }

            $archivo = fopen($ruta, "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo '$ruta'.");
            }

            $sql = $this->leerScriptSQL("insertarEtapa.sql");
            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);

            /* Saltar la primera línea de cabecera (num;fecha;salida;llegada;distancia;tipo) */
            fgetcsv($archivo, 0, ";", "\"", "\\");

            $insertadas = 0;

            while (($datos = fgetcsv($archivo, 0, ";", "\"", "\\")) !== false) {
                if (count($datos) < 5 || trim((string) $datos[0]) === "") {
                    continue;
                }

                $etapa = (int) trim($datos[0]);
                $fecha = trim($datos[1]);
                $salida = trim($datos[2]);
                $llegada = trim($datos[3]);
                $kilometros = (float) str_replace(",", ".", trim(str_ireplace("km", "", $datos[4])));

                $stmt->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $stmt->execute();
                $insertadas++;
            }

            return "Se han cargado $insertadas etapas correctamente desde etapas.csv.";
        } catch (mysqli_sql_exception $e) {
            if ($e->getCode() === 1062) {
                return "Error: las etapas ya estaban cargadas en la base de datos.";
            }
            return "Error de MySQL al cargar el CSV: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar el CSV: " . $e->getMessage();
        } finally {
            if ($stmt !== null) {
                $stmt->close();
            }
            if ($archivo !== null && $archivo !== false) {
                fclose($archivo);
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

   public function cargarJSON(): string
    {
        $conexion = null;
        $stmtEquipo = null;
        $stmtCorredor = null;

        try {
            $ruta = __DIR__ . "/../js/lavuelta.json";
            if (!file_exists($ruta)) {
                throw new Exception("No se encuentra el archivo '$ruta'.");
            }

            $contenido = file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }

            $datos = json_decode($contenido, true);
            if (!is_array($datos) || !isset($datos["equipos"]) || !is_array($datos["equipos"])) {
                throw new Exception("El archivo JSON no tiene un formato válido.");
            }

            $sqlEquipo = $this->leerScriptSQL("insertarEquipo.sql");
            $sqlCorredor = $this->leerScriptSQL("insertarCorredor.sql");

            $conexion = $this->conectarBaseDatos();
            $stmtEquipo = $conexion->prepare($sqlEquipo);
            $stmtCorredor = $conexion->prepare($sqlCorredor);

            $idEquipo = 1;
            $equiposInsertados = 0;
            $corredoresInsertados = 0;

            foreach ($datos["equipos"] as $equipo) {
                $codigoUci = trim((string) $equipo["codigo_uci"]);
                $nombreEquipo = trim((string) $equipo["nombre"]);

                $stmtEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $stmtEquipo->execute();
                $equiposInsertados++;

                if (isset($equipo["corredores"]) && is_array($equipo["corredores"])) {
                    foreach ($equipo["corredores"] as $corredor) {
                        $dorsal = (int) $corredor["dorsal"];
                        $nombreCompleto = trim($corredor["nombre"] . " " . $corredor["apellidos"]);
                        $nacionalidad = trim((string) $corredor["nacionalidad_codigo"]);

                        $stmtCorredor->bind_param("issi", $dorsal, $nombreCompleto, $nacionalidad, $idEquipo);
                        $stmtCorredor->execute();
                        $corredoresInsertados++;
                    }
                }

                $idEquipo++;
            }

            return "Se han cargado $equiposInsertados equipos y $corredoresInsertados corredores correctamente desde lavuelta.json.";
        } catch (mysqli_sql_exception $e) {
            if ($e->getCode() === 1062) {
                return "Error: los equipos o corredores ya estaban cargados en la base de datos.";
            }
            return "Error de MySQL al cargar el JSON: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar el JSON: " . $e->getMessage();
        } finally {
            if ($stmtCorredor !== null) {
                $stmtCorredor->close();
            }
            if ($stmtEquipo !== null) {
                $stmtEquipo->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $stmt = null;

        try {
            $ruta = __DIR__ . "/abandonos.xml";
            if (!file_exists($ruta)) {
                throw new Exception("No se encuentra el archivo '$ruta'.");
            }

            $contenido = file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }

            $xml = new SimpleXMLElement($contenido);

            $sql = $this->leerScriptSQL("insertarAbandono.sql");
            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);

            $insertados = 0;

            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];

                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);

                    $stmt->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $stmt->execute();
                    $insertados++;
                }
            }

            return "Se han cargado $insertados abandonos correctamente desde abandonos.xml.";
        } catch (mysqli_sql_exception $e) {
            if ($e->getCode() === 1062) {
                return "Error: los abandonos ya estaban cargados en la base de datos.";
            }
            if ($e->getCode() === 1452) {
                return "Error: debes cargar primero las etapas (CSV) y los equipos y corredores (JSON).";
            }
            return "Error de MySQL al cargar el XML: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar el XML: " . $e->getMessage();
        } finally {
            if ($stmt !== null) {
                $stmt->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $archivo = null;
            $corredores = [];

            try {
                $ruta = __DIR__ . "/etapa21.csv";
                if (!file_exists($ruta)) {
                    throw new Exception("No se encuentra el archivo '$ruta'.");
                }

                $archivo = fopen($ruta, "r");
                if ($archivo === false) {
                    throw new Exception("No se pudo abrir el archivo '$ruta'.");
                }

                /* Saltar la línea de cabecera */
                fgetcsv($archivo, 0, ";", "\"", "\\");

                while (($datos = fgetcsv($archivo, 0, ";", "\"", "\\")) !== false) {
                    if (count($datos) < 8 || trim((string) $datos[0]) === "") {
                        continue;
                    }

                    $corredores[] = new Corredor(
                        trim((string) $datos[0]),
                        trim((string) $datos[1]),
                        trim((string) $datos[2]),
                        trim((string) $datos[3]),
                        trim((string) $datos[4]),
                        trim((string) $datos[5]),
                        trim((string) $datos[6]),
                        trim((string) $datos[7])
                    );
                }

                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer los datos de la etapa 21: " . $e->getMessage());
            } finally {
                if ($archivo !== null && $archivo !== false) {
                    fclose($archivo);
                }
            }
        }

        $url = $this->urlBaseEtapa . $numEtapa;
        $scraper = new ScraperVuelta($url);
        return $scraper->procesar();
    }
    
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(300);

        $conexion = null;
        $stmt = null;

        try {
            if ($etapa < 1 || $etapa > 21) {
                throw new Exception("El número de etapa debe estar comprendido entre 1 y 21.");
            }

            $sqlVaciar = $this->leerScriptSQL("vaciarClasificacionEtapa.sql");
            $sqlInsertar = $this->leerScriptSQL("insertarClasificacionEtapa.sql");

            $conexion = $this->conectarBaseDatos();
            $conexion->query($sqlVaciar);
            $stmt = $conexion->prepare($sqlInsertar);

            $registrosInsertados = 0;

            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;

                    /* Evitar el registro ficticio ('0', 'Sin datos', ...) si una etapa no tiene clasificación */
                    if ($dorsal <= 0) {
                        continue;
                    }

                    $posicion = (int) $corredor->puesto;
                    $tiempoSegundos = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacionSegundos = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacionSegundos = $this->tiempoEnSegundos($corredor->penalizacion);

                    $stmt->bind_param(
                        "iiiiii",
                        $numEtapa,
                        $dorsal,
                        $posicion,
                        $tiempoSegundos,
                        $bonificacionSegundos,
                        $penalizacionSegundos
                    );
                    $stmt->execute();
                    $registrosInsertados++;
                }
            }

            return "Se han cargado las clasificaciones desde la etapa 1 hasta la etapa $etapa ($registrosInsertados registros insertados).";
        } catch (mysqli_sql_exception $e) {
            if ($e->getCode() === 1452) {
                return "Error de clave foránea: asegúrate de haber cargado antes las etapas (CSV) y los equipos y corredores (JSON).";
            }
            return "Error de MySQL al cargar las clasificaciones: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            if ($stmt !== null) {
                $stmt->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        $resultado = null;

        try {
            $sqlUltima = $this->leerScriptSQL("consultarUltimaEtapa.sql");
            $conexion = $this->conectarBaseDatos();
            $resultado = $conexion->query($sqlUltima);
            $fila = $resultado->fetch_assoc();

            $ultimaEtapa = (isset($fila['ultima']) && $fila['ultima'] !== null)
                ? (int) $fila['ultima']
                : 0;

            if ($ultimaEtapa === 0) {
                return [
                    'etapaActual' => 0,
                    'infoEtapa'   => '',
                    'etapa'       => [],
                    'general'     => [],
                    'equipos'     => []
                ];
            }

            return [
                'etapaActual' => $ultimaEtapa,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $ultimaEtapa),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $ultimaEtapa),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $ultimaEtapa),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $ultimaEtapa)
            ];
        } catch (mysqli_sql_exception $e) {
            throw new Exception("Error de MySQL al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            if ($resultado !== null && $resultado !== false) {
                $resultado->free();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $stmt = null;
        $resultado = null;

        try {
            $sql = $this->leerScriptSQL("consultarInfoEtapa.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $etapa);
            $stmt->execute();
            $resultado = $stmt->get_result();
            $fila = $resultado->fetch_assoc();

            if (!$fila) {
                return "";
            }

            $fechaObj = DateTime::createFromFormat('Y-m-d', (string) $fila['fecha']);
            $fechaFormateada = $fechaObj ? $fechaObj->format('d/m/Y') : (string) $fila['fecha'];

            return "{$fila['salida']} > {$fila['llegada']} - {$fechaFormateada}";
        } finally {
            if ($resultado !== null && $resultado !== false) {
                $resultado->free();
            }
            if ($stmt !== null) {
                $stmt->close();
            }
        }
    }

    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $stmt = null;
        $resultado = null;
        $clasificacion = [];

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionEtapa.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $etapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            while ($fila = $resultado->fetch_assoc()) {
                $clasificacion[] = [
                    'posicion'     => (int) $fila['posicion'],
                    'dorsal'       => (int) $fila['dorsal'],
                    'ciclista'     => (string) $fila['ciclista'],
                    'nacionalidad' => (string) $fila['nacionalidad'],
                    'equipo'       => (string) $fila['equipo'],
                    'tiempo'       => (string) $fila['tiempo']
                ];
            }

            return $clasificacion;
        } finally {
            if ($resultado !== null && $resultado !== false) {
                $resultado->free();
            }
            if ($stmt !== null) {
                $stmt->close();
            }
        }
    }

    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $stmt = null;
        $resultado = null;
        $clasificacion = [];

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionGeneral.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            $posicion = 1;
            while ($fila = $resultado->fetch_assoc()) {
                $clasificacion[] = [
                    'posicion'     => $posicion++,
                    'dorsal'       => (int) $fila['dorsal'],
                    'ciclista'     => (string) $fila['ciclista'],
                    'nacionalidad' => (string) $fila['nacionalidad'],
                    'equipo'       => (string) $fila['equipo'],
                    'tiempo'       => (string) $fila['tiempo_total']
                ];
            }

            return $clasificacion;
        } finally {
            if ($resultado !== null && $resultado !== false) {
                $resultado->free();
            }
            if ($stmt !== null) {
                $stmt->close();
            }
        }
    }

    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $stmt = null;
        $resultado = null;

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionEquipos.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $hastaEtapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            $totalesEquipos = [];
            $conteoPorEtapaEquipo = [];

            while ($fila = $resultado->fetch_assoc()) {
                $etapa = (int) $fila['etapa'];
                $idEquipo = (int) $fila['id_equipo'];

                if (!isset($totalesEquipos[$idEquipo])) {
                    $totalesEquipos[$idEquipo] = [
                        'codigo_uci'     => (string) $fila['codigo_uci'],
                        'equipo'         => (string) $fila['equipo'],
                        'total_segundos' => 0
                    ];
                }

                $clave = $etapa . '_' . $idEquipo;
                $contados = $conteoPorEtapaEquipo[$clave] ?? 0;

                if ($contados < 3) {
                    $totalesEquipos[$idEquipo]['total_segundos'] += (int) $fila['tiempo_segundos'];
                    $conteoPorEtapaEquipo[$clave] = $contados + 1;
                }
            }

            usort($totalesEquipos, function (array $a, array $b): int {
                return $a['total_segundos'] <=> $b['total_segundos'];
            });

            $clasificacion = [];
            $posicion = 1;

            foreach ($totalesEquipos as $equipo) {
                $seg = $equipo['total_segundos'];
                $horas = intdiv($seg, 3600);
                $minutos = intdiv($seg % 3600, 60);
                $segundos = $seg % 60;

                $clasificacion[] = [
                    'posicion'   => $posicion++,
                    'codigo_uci' => $equipo['codigo_uci'],
                    'equipo'     => $equipo['equipo'],
                    'tiempo'     => sprintf('%02d:%02d:%02d', $horas, $minutos, $segundos)
                ];
            }

            return $clasificacion;
        } finally {
            if ($resultado !== null && $resultado !== false) {
                $resultado->free();
            }
            if ($stmt !== null) {
                $stmt->close();
            }
        }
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

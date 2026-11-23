<?php

require __DIR__ . '/../../src/db_connect.php';

// Odpověď je vždy JSON 

header('Content-Type: application/json; charset=utf-8');

// Načtení a kontrola parametru bbox

$bbox = $_GET['bbox'] ?? '';

$casti = explode(',', $bbox);

// Musí to být 4 čísla

$jePlatny = count($casti) === 4;

foreach ($casti as $cast) {
    if (!is_numeric($cast)) {
        $jePlatny = false;
    }
}

if (!$jePlatny) {
    http_response_code(400); // 400 je to neplatný požadavek
    echo json_encode(['error' => 'Neplatný parametr bbox. Očekávám: zapad,jih,vychod,sever'],  JSON_UNESCAPED_UNICODE);
    exit;
}

// Výřez mapy jako obdélník ve formátu WKT (délka šířka)
// 5 bodů dokola, poslední = první, aby byl tvar uzavřený

[$zapad, $jih, $vychod, $sever] = array_map('floatval', $casti);

$obdelnik = "POLYGON(($zapad $jih, $vychod $jih, $vychod $sever, $zapad $sever, $zapad $jih))";

// Dotaz do databáze

// ST_Intersects využívá spatial index, takže se nehledá ve všech parcelách

$connect = getDatabase();

$sql = "SELECT p.id, p.kmenove_cislo, p.pododdeleni,p.druh_cislovani, p.vymera,
               p.druh_pozemku, d.nazev AS druh_pozemku_nazev,
               d.zemedelska_kultura, ST_AsGeoJSON(p.geom) AS geometrie
        FROM parcely p
        JOIN druhy_pozemku d ON d.kod = p.druh_pozemku
                WHERE ST_Intersects(p.geom, ST_GeomFromText(:obdelnik, 4326, 'axis-order=long-lat')) 
                LIMIT 5000
        ";

$dotaz = $connect->prepare($sql);
$dotaz->execute(['obdelnik' => $obdelnik]);
$parcely = $dotaz->fetchAll();

// Převod na GeoJSON FeatureCollection (tenhle formát umí Leaflet)

$prvky = [];

foreach ($parcely as $parcela) {
    // Geometrie přijde z MySQL jako text, převede ji na pole
    $geometrie = json_decode($parcela['geometrie'], true);

    // Z vlastností ji odebere, bude zvlášť v geometry
    unset($parcela['geometrie']);

    // MySQL vrací 1 nebo 0, ale v JSONu potřebujeme true nebo false
    $parcela['zemedelska_kultura'] = (bool) $parcela['zemedelska_kultura'];

    $prvky[] = [
        'type'       => 'Feature',
        'geometry'   => $geometrie,
        'properties' => $parcela,
    ];
}

echo json_encode(
[
    'type'     => 'FeatureCollection',
    'features' => $prvky,
], 
JSON_UNESCAPED_UNICODE);


<?php

require_once __DIR__ . '/ciselniky.php';

// Sloupce parcely, které API vrací (p = parcely, d = druhy_pozemku)
const SLOUPCE_PARCELY = 'p.id, p.ku_kod, p.kmenove_cislo, p.pododdeleni, p.druh_cislovani, p.vymera,
               p.druh_pozemku, d.nazev AS druh_pozemku_nazev,
               d.zemedelska_kultura, ST_AsGeoJSON(p.geom) AS geometrie';

// Pošle odpověď jako JSON a ukončí skript
function posliJson(array $data, int $stav = 200): never
{
    http_response_code($stav);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Převede řádek z databáze na GeoJSON Feature (tenhle formát umí Leaflet)
function naFeature(array $parcela): array
{
    // Geometrie přijde z MySQL jako text, převede ji na pole
    $geometrie = json_decode($parcela['geometrie'], true);

    // Z vlastností ji odebere, bude zvlášť v geometry
    unset($parcela['geometrie']);

    // MySQL vrací 1 nebo 0, ale v JSONu potřebujeme true nebo false
    $parcela['zemedelska_kultura'] = (bool) $parcela['zemedelska_kultura'];
    $parcela['druh_pozemku_nazev'] = nazevDruhu($parcela['druh_pozemku'], $parcela['druh_pozemku_nazev']);
    $parcela['ku_nazev'] = KATASTRALNI_UZEMI[$parcela['ku_kod']] ?? (string) $parcela['ku_kod'];

    return [
        'type'       => 'Feature',
        'geometry'   => $geometrie,
        'properties' => $parcela,
    ];
}

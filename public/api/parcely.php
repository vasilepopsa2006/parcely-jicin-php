<?php

// Parcely pro mapu: ve výřezu (bbox) a podle filtrů

require __DIR__ . '/../../src/db_connect.php';
require __DIR__ . '/../../src/filtry.php';
require __DIR__ . '/../../src/odpoved.php';

const LIMIT_PARCEL = 5000;

function chybaBbox(): never
{
    posliJson(['error' => text(
        'Neplatný parametr bbox. Očekávám: zapad,jih,vychod,sever',
        'Invalid parameter bbox. Expected: west,south,east,north'
    )], 400);
}

try {
    [$podminky, $parametry] = sestavFiltry($_GET);
} catch (InvalidArgumentException $e) {
    posliJson(['error' => $e->getMessage()], 400); // 400 je to neplatný požadavek
}

// Načtení a kontrola parametru bbox
// Vynechat ho jde jen tehdy, když je zadaný aspoň jeden filtr

$bbox = $_GET['bbox'] ?? '';

if ($bbox !== '' || !$podminky) {
    $casti = is_string($bbox) ? explode(',', $bbox) : [];

    // Musí to být 4 čísla
    if (count($casti) !== 4 || count(array_filter($casti, 'is_numeric')) !== 4) {
        chybaBbox();
    }

    // Výřez mapy jako obdélník ve formátu WKT (délka šířka)
    // 5 bodů dokola, poslední = první, aby byl tvar uzavřený

    [$zapad, $jih, $vychod, $sever] = array_map('floatval', $casti);

    if ($zapad < -180 || $vychod > 180 || $jih < -90 || $sever > 90 || $zapad >= $vychod || $jih >= $sever) {
        chybaBbox();
    }

    // ST_Intersects využívá spatial index, takže se nehledá ve všech parcelách
    $podminky[] = "ST_Intersects(p.geom, ST_GeomFromText(:obdelnik, 4326, 'axis-order=long-lat'))";
    $parametry['obdelnik'] = "POLYGON(($zapad $jih, $vychod $jih, $vychod $sever, $zapad $sever, $zapad $jih))";
}

// Dotaz do databáze
// O jednu parcelu víc než limit, aby se poznalo, že se nevešly všechny

$sql = 'SELECT ' . SLOUPCE_PARCELY . '
        FROM parcely p
        JOIN druhy_pozemku d ON d.kod = p.druh_pozemku
        ' . sestavWhere($podminky) . '
        LIMIT ' . (LIMIT_PARCEL + 1);

$dotaz = getDatabase()->prepare($sql);
$dotaz->execute($parametry);
$parcely = $dotaz->fetchAll();

$zkraceno = count($parcely) > LIMIT_PARCEL;

posliJson([
    'type'     => 'FeatureCollection',
    'zkraceno' => $zkraceno,
    'features' => array_map('naFeature', array_slice($parcely, 0, LIMIT_PARCEL)),
]);

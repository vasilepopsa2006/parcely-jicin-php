<?php

// Seznam výsledků: hledá v celé obci (bez ohledu na výřez mapy), řadí a stránkuje

require __DIR__ . '/../../src/db_connect.php';
require __DIR__ . '/../../src/filtry.php';
require __DIR__ . '/../../src/odpoved.php';

const NA_STRANKU = 50;

// Povolená řazení, do SQL se nikdy nedostane text od uživatele
const RAZENI = [
    'cislo'       => 'p.kmenove_cislo, p.pododdeleni, p.druh_cislovani, p.id',
    'vymera_desc' => 'p.vymera DESC, p.id',
    'vymera_asc'  => 'p.vymera, p.id',
];

try {
    [$podminky, $parametry] = sestavFiltry($_GET);

    $razeni = $_GET['razeni'] ?? 'cislo';
    if (!is_string($razeni) || !isset(RAZENI[$razeni])) {
        throw new InvalidArgumentException(text('Neplatný parametr razeni. Očekávám: ', 'Invalid parameter razeni. Expected: ')
            . implode(', ', array_keys(RAZENI)));
    }

    $strana = filter_var($_GET['strana'] ?? 1, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 100000]]);
    if ($strana === false) {
        throw new InvalidArgumentException(text('Neplatný parametr strana', 'Invalid parameter strana'));
    }
} catch (InvalidArgumentException $e) {
    posliJson(['error' => $e->getMessage()], 400);
}

$connect = getDatabase();
$where = sestavWhere($podminky);

// Souhrn za všechny nalezené parcely, ne jen za aktuální stránku
$dotaz = $connect->prepare("SELECT COUNT(*) AS celkem, COALESCE(SUM(p.vymera), 0) AS vymera FROM parcely p $where");
$dotaz->execute($parametry);
$souhrn = $dotaz->fetch();

// Nejdřív jen id ve správném pořadí. Kdyby se řadilo i s geometrií,
// mohla by MySQL dojít paměť pro řazení (Out of sort memory).
$dotaz = $connect->prepare("SELECT p.id FROM parcely p $where ORDER BY " . RAZENI[$razeni]
    . ' LIMIT ' . NA_STRANKU . ' OFFSET ' . (($strana - 1) * NA_STRANKU));
$dotaz->execute($parametry);
$idParcel = $dotaz->fetchAll(PDO::FETCH_COLUMN);

$prvky = [];

if ($idParcel) {
    $znacky = implode(', ', array_fill(0, count($idParcel), '?'));
    $dotaz = $connect->prepare('SELECT ' . SLOUPCE_PARCELY . "
        FROM parcely p
        JOIN druhy_pozemku d ON d.kod = p.druh_pozemku
        WHERE p.id IN ($znacky)");
    $dotaz->execute($idParcel);

    $podleId = array_column($dotaz->fetchAll(), null, 'id');

    foreach ($idParcel as $id) {
        $prvky[] = naFeature($podleId[$id]);
    }
}

posliJson([
    'type'          => 'FeatureCollection',
    'celkem'        => (int) $souhrn['celkem'],
    'vymera_celkem' => (int) $souhrn['vymera'],
    'strana'        => $strana,
    'dalsi_strana'  => $strana * NA_STRANKU < $souhrn['celkem'],
    'features'      => $prvky,
]);

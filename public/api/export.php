<?php

// Stáhne všechny parcely odpovídající filtrům jako CSV (otevře se přímo v Excelu)

require __DIR__ . '/../../src/db_connect.php';
require __DIR__ . '/../../src/filtry.php';
require __DIR__ . '/../../src/odpoved.php';

try {
    [$podminky, $parametry] = sestavFiltry($_GET);
} catch (InvalidArgumentException $e) {
    posliJson(['error' => $e->getMessage()], 400);
}

$dotaz = getDatabase()->prepare('
    SELECT p.id, p.ku_kod, p.kmenove_cislo, p.pododdeleni, p.druh_cislovani, p.vymera, p.druh_pozemku,
           d.nazev AS druh, d.zemedelska_kultura
    FROM parcely p
    JOIN druhy_pozemku d ON d.kod = p.druh_pozemku
    ' . sestavWhere($podminky) . '
    ORDER BY p.ku_kod, p.druh_cislovani, p.kmenove_cislo, p.pododdeleni');
$dotaz->execute($parametry);

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="' . text('parcely.csv', 'parcels.csv') . '"');

$vystup = fopen('php://output', 'w');

// BOM, aby Excel správně poznal diakritiku
fwrite($vystup, "\u{FEFF}");

// Český Excel čeká mezi sloupci středník, anglický čárku
$oddelovac = text(';', ',');

$zapis = fn(array $radek) => fputcsv($vystup, $radek, $oddelovac, '"', '');

$zapis(jeAnglicky()
    ? ['ID', 'Cadastral area', 'Type', 'Parcel number', 'Subdivision', 'Area (m²)', 'Land type', 'Agricultural land']
    : ['ID', 'Katastrální území', 'Typ', 'Kmenové číslo', 'Pododdělení', 'Výměra (m²)', 'Druh pozemku', 'Zemědělská kultura']);

while ($p = $dotaz->fetch()) {
    // Číslo je ve dvou sloupcích, protože "12/5" by Excel převedl na datum
    $zapis([
        $p['id'],
        KATASTRALNI_UZEMI[$p['ku_kod']] ?? $p['ku_kod'],
        $p['druh_cislovani'] === 1 ? text('stavební', 'building') : text('pozemková', 'land'),
        $p['kmenove_cislo'],
        $p['pododdeleni'],
        $p['vymera'],
        nazevDruhu($p['druh_pozemku'], $p['druh']),
        $p['zemedelska_kultura'] ? text('ano', 'yes') : text('ne', 'no'),
    ]);
}

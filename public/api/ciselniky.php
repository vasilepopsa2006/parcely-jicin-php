<?php

// Možnosti do filtrů: katastrální území a druhy pozemků, které se v datech opravdu vyskytují

require __DIR__ . '/../../src/db_connect.php';
require __DIR__ . '/../../src/odpoved.php';

$druhy = getDatabase()->query('
    SELECT d.kod, d.nazev, d.zemedelska_kultura
    FROM druhy_pozemku d
    WHERE EXISTS (SELECT 1 FROM parcely p WHERE p.druh_pozemku = d.kod)
    ORDER BY d.kod
')->fetchAll();

foreach ($druhy as &$druh) {
    $druh['nazev'] = nazevDruhu($druh['kod'], $druh['nazev']);
    $druh['zemedelska_kultura'] = (bool) $druh['zemedelska_kultura'];
}
unset($druh);

$uzemi = [];
foreach (KATASTRALNI_UZEMI as $kod => $nazev) {
    $uzemi[] = ['kod' => $kod, 'nazev' => $nazev];
}

posliJson(['katastralni_uzemi' => $uzemi, 'druhy_pozemku' => $druhy]);

<?php

require_once __DIR__ . '/jazyk.php';

// Názvy katastrálních území obce Jičín kódy a názvy podle RÚIAN
const KATASTRALNI_UZEMI = [
    771775 => 'Hubálov',
    659541 => 'Jičín',
    740217 => 'Moravčice',
    725838 => 'Popovice u Jičína',
    740225 => 'Robousy',
];

// Anglické názvy druhů pozemků. České jsou v databázi v tabulce druhy_pozemku
const DRUHY_POZEMKU_ANGLICKY = [
    2  => 'Arable land',
    3  => 'Hop garden',
    4  => 'Vineyard',
    5  => 'Garden',
    6  => 'Orchard',
    7  => 'Permanent grassland (formerly meadow)',
    8  => 'Permanent grassland (formerly pasture, no longer used in the data)',
    10 => 'Forest land',
    11 => 'Water area',
    13 => 'Built-up area and courtyard',
    14 => 'Other area',
];

// Název druhu pozemku v jazyce požadavku
function nazevDruhu(int $kod, string $cesky): string
{
    return text($cesky, DRUHY_POZEMKU_ANGLICKY[$kod] ?? $cesky);
}

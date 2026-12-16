<?php

require_once __DIR__ . '/jazyk.php';

// Společné filtry parcel. Používá je mapa, seznam výsledků i export do CSV,
// takže všude platí stejná pravidla

// Nejvyšší počet hodnot v jednom seznamu (např. oblíbené parcely)
const MAX_HODNOT = 500;

// Převede "1,2,3" na pole čísel
function ciselnySeznam(string $nazev, string $text): array
{
    if (!preg_match('/^\d{1,18}(,\d{1,18})*$/', $text)) {
        throw new InvalidArgumentException(text(
            "Neplatný parametr $nazev. Očekávám čísla oddělená čárkou",
            "Invalid parameter $nazev. Expected numbers separated by commas"
        ));
    }

    $hodnoty = array_values(array_unique(array_map('intval', explode(',', $text))));

    if (count($hodnoty) > MAX_HODNOT) {
        throw new InvalidArgumentException(text(
            "Parametr $nazev má příliš mnoho hodnot (nejvýše " . MAX_HODNOT . ')',
            "Parameter $nazev has too many values (at most " . MAX_HODNOT . ')'
        ));
    }

    return $hodnoty;
}

/**
 * Sestaví z parametrů požadavku podmínky pro WHERE (tabulka parcely má alias p)
 * Hodnoty jdou do dotazu vždy přes parametry, nikdy přímo do SQL
 *
 * @return array{0: string[], 1: array<string, int>} podmínky a jejich parametry
 * @throws InvalidArgumentException když je některý filtr neplatný
 */
function sestavFiltry(array $vstup): array
{
    $podminky = [];
    $parametry = [];

    // Prázdný filtr je stejný, jako by nebyl zadaný
    $hodnota = function (string $nazev) use ($vstup): string {
        $text = $vstup[$nazev] ?? '';

        if (!is_string($text)) {
            throw new InvalidArgumentException(text("Neplatný parametr $nazev", "Invalid parameter $nazev"));
        }

        return trim($text);
    };

    // Číslo parcely: "1854", "1854/42", "st. 55" nebo jen "st." (všechny stavební)
    $cislo = $hodnota('cislo');

    if ($cislo !== '') {
        if (!preg_match('~^(st\.?)?\s*(?:(\d{1,9})\s*(?:/\s*(\d{0,9}))?)?$~i', $cislo, $casti)) {
            throw new InvalidArgumentException(text(
                'Neplatné číslo parcely. Zadejte např. 1854, 1854/42 nebo st. 55',
                'Invalid parcel number. Enter e.g. 1854, 1854/42 or st. 55'
            ));
        }

        if (($casti[1] ?? '') !== '') {
            $podminky[] = 'p.druh_cislovani = 1';
        }
        if (($casti[2] ?? '') !== '') {
            $podminky[] = 'p.kmenove_cislo = :kmenove_cislo';
            $parametry['kmenove_cislo'] = (int) $casti[2];
        }
        if (($casti[3] ?? '') !== '') {
            $podminky[] = 'p.pododdeleni = :pododdeleni';
            $parametry['pododdeleni'] = (int) $casti[3];
        }
    }

    // Filtry, kde jde vybrat více hodnot najednou
    $seznamy = ['ku' => 'p.ku_kod', 'druh' => 'p.druh_pozemku', 'id' => 'p.id'];

    foreach ($seznamy as $nazev => $sloupec) {
        $text = $hodnota($nazev);

        if ($text === '') {
            continue;
        }

        $znacky = [];
        foreach (ciselnySeznam($nazev, $text) as $i => $kod) {
            $znacky[] = ":$nazev$i";
            $parametry["$nazev$i"] = $kod;
        }
        $podminky[] = "$sloupec IN (" . implode(', ', $znacky) . ')';
    }

    // Typ: 1 = stavební, 2 = pozemková
    $typ = $hodnota('typ');

    if ($typ !== '') {
        if ($typ !== '1' && $typ !== '2') {
            throw new InvalidArgumentException(text(
                'Neplatný parametr typ. Očekávám 1 (stavební) nebo 2 (pozemková)',
                'Invalid parameter typ. Expected 1 (building) or 2 (land)'
            ));
        }
        $podminky[] = 'p.druh_cislovani = :typ';
        $parametry['typ'] = (int) $typ;
    }

    // Výměra v m²
    foreach (['vymera_od' => '>=', 'vymera_do' => '<='] as $nazev => $operator) {
        $text = $hodnota($nazev);

        if ($text === '') {
            continue;
        }
        if (!preg_match('/^\d{1,9}$/', $text)) {
            throw new InvalidArgumentException(text('Výměra musí být celé číslo v m²', 'Area must be a whole number in m²'));
        }
        $podminky[] = "p.vymera $operator :$nazev";
        $parametry[$nazev] = (int) $text;
    }

    if (isset($parametry['vymera_od'], $parametry['vymera_do'])
        && $parametry['vymera_od'] > $parametry['vymera_do']) {
        throw new InvalidArgumentException(text(
            'Výměra „od“ nesmí být větší než „do“',
            'Minimum area must not be greater than maximum area'
        ));
    }

    return [$podminky, $parametry];
}

// Spojí podmínky do WHERE (bez podmínek vrátí prázdný text)
function sestavWhere(array $podminky): string
{
    return $podminky ? 'WHERE ' . implode(' AND ', $podminky) : '';
}

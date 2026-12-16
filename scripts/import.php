<?php

// Cesta k souboru s připojením

require __DIR__ . '/../src/db_connect.php';

// Cesta k souboru s parcelami
$cesta = __DIR__ . '/../data/parcely.geojsonl.gz';

// Pokus se připojit k databázi
try {
    $connect = getDatabase();
    echo "Připojeno k databázi / Connected to the database" . PHP_EOL;
} catch (PDOException $e) {
    // Když se připojení nepovede, vypíše chybu
    die("Chyba / Error: " . $e->getMessage() . PHP_EOL);
}




// Vyprázdnění tabulky, aby šel import spustit opakovaně bez duplicit
$connect->exec('TRUNCATE TABLE parcely');

// Připravený INSERT, který se spustí pro každou parcelu
$insert = $connect->prepare('
    INSERT INTO parcely
        (id, ku_kod, kmenove_cislo, pododdeleni, druh_cislovani, vymera, druh_pozemku, zpusob_vyuziti, geom)
    VALUES
        (:id, :ku_kod, :kmenove_cislo, :pododdeleni, :druh_cislovani, :vymera, :druh_pozemku, :zpusob_vyuziti, ST_GeomFromGeoJSON(:geom))
');

// Otevření .gz souboru (PHP ho rozbaluje za běhu)
$soubor = gzopen($cesta, 'r');

if ($soubor === false) {
    die("Soubor se nepodařilo otevřít / Could not open file: $cesta" . PHP_EOL);
}

$pocet = 0;

// Všechny INSERT se uloží najednou, takže import trvá sekundy místo minut
$connect->beginTransaction();

try {
    // Čtení řádek po řádku, v paměti je vždy jen jedna parcela
    while (($line = gzgets($soubor)) !== false) {

        $line = trim($line);

        if ($line === '') {
            continue;
        }

        $feature = json_decode($line, true);
        $p = $feature['properties'];

        $insert->execute([
            'id'             => $p['Id'],
            'ku_kod'         => $p['KatastralniUzemiKod'],
            'kmenove_cislo'  => $p['KmenoveCislo'],
            'pododdeleni'    => $p['PododdeleniCisla'] ?? null,      // může chybět
            'druh_cislovani' => $p['DruhCislovaniKod'],
            'vymera'         => $p['VymeraParcely'],
            'druh_pozemku'   => $p['DruhPozemkuKod'],
            'zpusob_vyuziti' => $p['ZpusobyVyuzitiPozemku'] ?? null, // může chybět
            'geom'           => json_encode($feature['geometry']),
        ]);

        $pocet++;
    }

    $connect->commit();

} catch (PDOException $e) {
    $connect->rollBack();
    gzclose($soubor);
    die("Chyba při importu / Import error (parcela č. / parcel no. " . ($pocet + 1) . "): " . $e->getMessage() . PHP_EOL);
}

gzclose($soubor);

// Výpis počtu vložených parcel
echo "Hotovo. Vloženo parcel / Done. Parcels imported: $pocet" . PHP_EOL;
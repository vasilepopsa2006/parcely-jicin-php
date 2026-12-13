# Parcely Jičín

Je to webová aplikace, která zobrazuje katastrální parcely obce Jičín na mapě.
Po kliknutí na parcelu se zobrazí její údaje (číslo, typ, výměra, druh pozemku, zemědělská kultura).

Rozsah je celá obec Jičín, 5 katastrálních území, 16 972 parcel.

![Mapa s parcelami obarvenými podle druhu pozemku](screenshots/mapa.png)
 
![Informace o parcele po kliknutí](screenshots/popup.png)

## Zdroj dat a licence

Data parcel pochází z Registru územní identifikace, adres a nemovitostí (RÚIAN),
© [ČÚZK](https://cuzk.gov.cz), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.cs).

Mapový podklad © [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Předpoklady

Pro spuštění použijte MAMP([https://www.mamp.info/](https://www.mamp.info/)) je to zdarma, pro macOS i Windows.
Obsahuje vše potřebné najednou (PHP 8 i MySQL 8), takže není nutné nic dalšího stahovat ani instalovat zvlášť. Aplikace je na MAMPu vyzkoušená.

Výchozí přístup k databázi v MAMPu (už je předvyplněný v `config.example.php`): uživatel `root`, heslo `root`.

Dále je potřeba moderní prohlížeč (Chrome, Firefox) s připojením k internetu
(mapový podklad a knihovna Leaflet se načítají z internetu).

> Nepoužívejte XAMPP Místo MySQL obsahuje databázi MariaDB, která
> nepodporuje některé prostorové funkce, na kterých aplikace stojí
> (např. parametr `axis-order` u funkce `ST_GeomFromText`).
> Vyhledávání parcel podle výřezu mapy by s ním nefungovalo.

## Spuštění

1. Spusťte MAMP a klikněte na Start.

2. Vytvořte databázi v phpMyAdminu (v MAMPu: WebStart → Tools → phpMyAdmin)
   - New → name `parcely`, Collation `utf8mb4_czech_ci`.
   - V databázi `parcely` → záložka Import → vyberte soubor `sql/schema.sql` → Import

3. Nastavte připojení: zkopírujte `config.example.php` jako `config.php`.
   Pokud máte v MAMPu jiný port MySQL (MAMP → Preferences → Ports),upravte ho v `config.php`.

4. Naimportujte parcely do databáze.
   Import se spouští v příkazové řádce pomocí PHP, které je součástí MAMPu.
   MAMP MUSÍ běžet.

   **macOS**

   1. Otevřete aplikaci Terminál (`⌘ + mezerník`, napište „Terminál“, Enter).
   2. Zjistěte, jakou verzi PHP máte v MAMPu:
      ```bash
      ls /Applications/MAMP/bin/php/
      ```
      Vypíše se seznam složek, např. `php8.2.20  php8.3.30`. Zapamatujte si
      název s verzí 8.3 nebo novější.

   3. Přejděte do složky projektu (cestu upravte podle toho, kam jste projekt uložili):
      ```bash
      cd ~/Documents/parcely-jicin
      ```
   4. Spusťte import. Celý příkaz napište na jeden řádek a místo `php8.3x`
      použijte název z bodu 2:
      ```bash
      /Applications/MAMP/bin/php/php8.3.x/bin/php scripts/import.php
      ```

   **Windows**

   1. V Průzkumníku otevřete složku `C:\MAMP\bin\php` a podívejte se, jak se jmenuje
      složka s PHP 8.3 nebo novějším (např. `php8.3.30`).
   2. Otevřete Příkazový řádek (Start → napište `cmd` → Enter).
   3. Přejděte do složky projektu (cestu upravte podle sebe):
      ```
      cd C:\Users\VaseJmeno\Documents\parcely-jicin
      ```
   4. Spusťte import. Místo `php8.3.30` použijte název z bodu 1:
      ```
      C:\MAMP\bin\php\php8.3.30\php.exe scripts\import.php
      ```

   Výsledek: po několika sekundách se vypíše:
   ```
   Připojeno k databázi.
   Hotovo. Vloženo parcel: 16972
   ```
   Import lze kdykoli spustit znovu. Tabulka se nejdřív vyprázdní, takže nevzniknou duplicity.

5. Nastavte webový kořen: v MAMPu → Preferences → Server → Document Root
   nastavte na složku `public` tohoto projektu a restartujte servery.

6. Otevřete v prohlížeči http://localhost:8888
   (na Windows může být MAMP na portu 80, pak stačí http://localhost).

## Struktura projektu

```
data/       zdrojová data parcel (parcely.geojsonl.gz), ze kterých se plní databáze
public/     vše, co je dostupné z prohlížeče (kořen webu)
  index.html  stránka s mapou
  app.js      logika mapy: načítání parcel, barvy podle druhu pozemku, okénko po kliknutí

  api/
    parcely.php  API, které vrací parcely ve výřezu mapy
scripts/    import.php: je to jednorázový import parcel do databáze
sql/        schema.sql: vytvoří tabulku parcel a číselník
src/        db_connect.php: připojení k databázi (používá import i API)
config.example.php  vzor konfigurace (zkopírovat jako config.php)
```

Do webu (`public/`) jsem dal jen to, co musí být dostupné z prohlížeče.
Konfigurace s heslem k databázi, skripty a zdrojový kód jsou mimo, takže je nikdo zvenku nemůže otevřít.

## API

### `GET /api/parcely.php?bbox=zapad,jih,vychod,sever`

Vrátí parcely, které leží (i částečně) ve výřezu mapy.

- `bbox`: 4 čísla oddělená čárkou, souřadnice WGS84 v pořadí
  západ (min. délka), jih (min. šířka), východ (max. délka), sever (max. šířka)
- odpověď: GeoJSON `FeatureCollection`, nejvýše 5 000 parcel

Příklad:
```
/api/parcely.php?bbox=15.35,50.43,15.36,50.44
```

Vlastnosti každé parcely (`properties`):

| Klíč | Význam |
|---|---|
| `id` | identifikátor parcely v katastru |
| `kmenove_cislo`, `pododdeleni` | číslo parcely (např. 1854/42) |
| `druh_cislovani` | 1 = stavební parcela („st.“), 2 = pozemková |
| `vymera` | výměra v m² |
| `druh_pozemku`, `druh_pozemku_nazev` | kód a název druhu pozemku |
| `zemedelska_kultura` | `true` / `false` |

Při neplatném parametru `bbox` vrátí HTTP 400:
```json
{"error": "Neplatný parametr bbox. Očekávám: zapad,jih,vychod,sever"}
```

## Přegenerování dat (volitelné)

Pro spuštění aplikace není potřeba, data jsou v repozitáři
(`data/parcely.geojsonl.gz`). Tento postup slouží jen k jejich aktualizaci.

Potřebujete nástroj GDAL (příkaz `ogr2ogr`): na macOS `brew install gdal`,
na Windows např. přes [OSGeo4W](https://trac.osgeo.org/osgeo4w/) nebo QGIS.

1. Stáhněte aktuální soubor obce Jičín z RÚIAN
   ([vdp.cuzk.gov.cz](https://vdp.cuzk.gov.cz) → Výměnný formát → obec Jičín (572659)
   úplná kopie, kompletní datová sada, originální hranice). Datum v názvu souboru odpovídá poslednímu měsíčnímu vydání:
   ```bash
   curl -L -o data/OB_572659_UKSH.xml.zip "https://vdp.cuzk.gov.cz/vymenny_format/soucasna/20261031_OB_572659_UKSH.xml.zip"
   ```
2. Převeďte parcely do GeoJSONSeq a přepočítejte souřadnice z S-JTSK na WGS84:
   ```bash
   ogr2ogr -f GeoJSONSeq data/parcely.geojsonl \
     /vsizip/data/OB_572659_UKSH.xml.zip Parcely \
     -select "Id,KmenoveCislo,PododdeleniCisla,DruhCislovaniKod,VymeraParcely,DruhPozemkuKod,ZpusobyVyuzitiPozemku,KatastralniUzemiKod,OriginalniHranice" \
     -t_srs EPSG:4326
   ```
3. Zkomprimujte a spusťte znovu import:
   ```bash
   gzip -kf data/parcely.geojsonl
   ```

## Zápisník

### Zdroj dat
Nejdřív jsem zkoušel data INSPIRE CPX od ČÚZK. Stahují se po katastrálních územích a souřadnice už jsou v ETRS89. Při průzkumu dat (`ogrinfo`) jsem ale zjistil, že neobsahují druh pozemku (orná půda, les, zahrada, atd.). Je tam jen způsob využití, a to jen u zhruba čtvrtiny parcel. Pro firmu, která vykupuje pozemky, je druh pozemku jeden z nejdůležitějších údajů.

Proto jsem šel na RÚIAN (výměnný formát VFR). Obsahuje druh pozemku,
výměru, druh číslování (stavební/pozemková parcela). Stahuje se po obcích a souřadnice jsou v S-JTSK, takže je bylo potřeba přepočítat na WGS84 (to udělal `ogr2ogr`).

### Data předem vs. live
Rozhodl jsem se data stáhnout předem. Aplikace je tak rychlejší a nezávisí na dostupnosti a rychlosti serverů ČÚZK. V reálném projektu bych zvážil dvě možnosti, aby byla data vždy aktuální:

- pravidelná automatická aktualizace: skript, který jednou měsíčně (kdy ČÚZK vydává nový soubor) stáhne data a znovu spustí import,
- načítání dat live přímo ze služeb ČÚZK (např. WFS služba
  `services.cuzk.cz`): data by byla vždy aktuální, ale aplikace by byla pomalejší, závislá na dostupnosti serverů ČÚZK a omezená jejich limity (služba vrací jen omezený počet parcel na jeden požadavek).

### Databáze (MySQL)
Použil jsem MySQL, protože s tím mám zkušenosti a MySQL 8 umí spatial (prostorová) data i spatial index, což pro tuto úlohu stačí.

- Sloupec s geometrií musí mít `SRID 4326` a `NOT NULL`, jinak MySQL prostorový index nepoužije.
- Názvy druhů pozemků jsou v samostatné tabulce `druhy_pozemku` (číselník podle ČÚZK). Parcely na ni odkazují cizím klíčem, takže do databáze nejde uložit kód druhu pozemku, který v číselníku neexistuje.
- Pro dva druhy číslování (stavební / pozemková) jsem číselník nezakládal,
  překlad řeší app.js.

### Plynulost a výkon
- **Načítají se jen parcely ve výřezu mapy**. Funkce `nactiParcely()` v `public/app.js` se spustí po každém posunu nebo přiblížení mapy (událost `moveend`). Zjistí aktuální  výřez mapy (`mapa.getBounds().toBBoxString()`) a pošle ho přes `fetch` do `public/api/parcely.php` jako parametr `bbox`. API z výřezu sestaví obdélník a v MySQL vybere jen parcely, které se s ním překrývají (`ST_Intersects`). Tento dotaz využívá prostorový index na sloupci `geom`, takže databáze neprochází všech 17 000 parcel.
- **Při malém přiblížení se parcely nenačítají**. Když je zoom menší než `MIN_ZOOM` (15), `nactiParcely()` parcely z mapy smaže a nic nestahuje, protože by jich ve výřezu byly desítky tisíc. Místo toho zobrazí hlášku s tlačítkem „Přiblížit“, které mapu přiblíží na zoom 15 (`mapa.setZoom(MIN_ZOOM)`).

![Hláška s tlačítkem Přiblížit při oddálené mapě](screenshots/priblizit.png)

- **Zahazování starých odpovědí**: při rychlém posouvání mapy může odpověď na starší požadavek přijít později než na novější. `app.js` proto každý požadavek čísluje (`posledniPozadavek`, `cisloPozadavku`) a vykreslí jen odpověď na ten poslední. Jinak by se na mapě mohly objevit parcely z místa, kde uživatel už není.
- **Pojistka v API**: dotaz v `parcely.php` má limit 5000, takže ani příliš velký výřez nevrátí obrovské množství dat.
- **Mazání starých parcel**: před vykreslením nových parcel se staré smažou
  (`vrstvaParcel.clearLayers()`), aby se při posouvání mapy nehromadily.
- **Rychlý import:** `scripts/import.php` vkládá všech 16 972 parcel v jedné transakci (`beginTransaction` / `commit`), takže trvá několik sekund místo minut. Soubor `parcely.geojsonl.gz` čte řádek po řádku (`gzgets`), takže v paměti je vždy jen jedna parcela.

### Rozsah
Aplikace pokrývá celou obec Jičín, všech 5 katastrálních území (16 972 parcel). Povinné minimum (Jičín + 3 další katastrální území) je tím
splněné jedním souborem z RÚIAN.

Celý okres jsem nepokryl kvůli času. Postup by byl stejný: stáhnout soubory
dalších obcí okresu a spustit stejný převod a import. Díky načítání jen
viditelného výřezu by aplikace zůstala plynulá i s větším množstvím dat.

### Co mě překvapilo
- **Práce s geodaty pro mě byla nová.** Nejvíc mě překvapilo,
   že stejné   místo lze zapsat v různých souřadnicových systémech. 
   Data z RÚIAN jsou v českém systému S-JTSK (souřadnice v metrech, 
   např. `-673625, -1018025`), kdežto webové mapy používají WGS84(zeměpisná délka a šířka, např. `15.35, 50.43`). Při převodu dat 
   jsem proto souřadnice přepočítal příkazem `ogr2ogr -t_srs EPSG:4326`.
- **Formáty** GML, GeoJSON a WKT a prostorové dotazy v databázi.
- **Pořadí souřadnic**: GeoJSON používá délka, šířka, Leaflet šířka, délka
  a MySQL u SRID 4326 čte WKT standardně jako šířka, délka. Proto je v dotazu `axis-order=long-lat`.
- **Rozdíl mezi obcí a katastrálním územím**, RÚIAN se stahuje po obcích,
  INSPIRE po katastrálních územích.
- **V datech INSPIRE** byl způsob využití uložený jako odkaz (`xlink:href`) a GDAL ho bez speciální volby nečetl.
- **GDAL nainstalovaný přes Homebrew neobsahuje ovladač pro MySQL**. Proto jsem GDAL použil jen na převod do GeoJSONu a import do databáze napsal v PHP.
- **MySQL nedovolíl mi změnit SRID sloupce**, na kterém už je prostorový index.
- **Zkouše jsem zobrazit katastrální mapu z WMS ČÚZK**, ale vizuálně se tloukla s barevnými parcelami, tak jsem ji nepoužil.

### Co bych s víc časem udělal jinak
- Já bych pokryl celý okres Jičín,
- přidal možnost ukládat vybrané pozemky do oblíbených,
- vyhledávání parcely podle čísla

## Čas
Úloha mi zabrala zhruba 11 hodin. Nejvíc času padlo na přípravu prostředí
(měl jsem problémy s Homebrew a GDAL) a na průzkum dat ČÚZK, protože s geodaty jsem předtím nepracoval.
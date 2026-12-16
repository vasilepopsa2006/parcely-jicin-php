# Parcely Jičín

[English](README.md) | **Česky**

Je to mapa, na které si můžete prohlédnout všechny katastrální parcely obce Jičín, najít mezi nimi tu, kterou hledáte,
uložit si ji nebo vytisknout. Je jich 16 972 v 5 katastrálních územích.

Aplikace vznikla jako úloha, při které jsem poprvé pracoval s geodaty. Je napsaná v PHP 8 a JavaScriptu,
data jsou v MySQL 8 a mapu kreslí knihovna Leaflet. Jak jsem postupoval a na co jsem narazil, je dole v [Zápisníku](#zápisník).

![Mapa s filtry, výsledky a okénkem vybrané parcely](screenshots/prehled-cs.png)

## Co aplikace umí

- **Mapa** s parcelami obarvenými podle druhu pozemku. Po kliknutí se zobrazí údaje o parcele.
- **Filtry** podle výměry, typu parcely, druhu pozemku a katastrálního území. Jdou libovolně kombinovat.
- **Hledání podle čísla**: `1854` najde všechna pododdělení, `1854/42` konkrétní číslo, `st. 55` jen stavební parcely.
- **Seznam výsledků** s počtem, celkovou výměrou a řazením. Kliknutí ukáže parcelu na mapě.
- **Oblíbené**: parcely označené hvězdičkou v seznamu i na mapě. Tlačítko s hvězdičkou nahoře otevře jejich seznam.
- **Tisk** jedné stránky A4 s údaji, leteckým snímkem a mapou. Jde uložit i jako PDF.
- **Čeština a angličtina**, napoprvé podle jazyka prohlížeče.

![Vytištěná stránka s údaji a obrázky parcely](screenshots/tisk-cs.png)

## Spuštění

Potřebujete [MAMP](https://www.mamp.info/) (zdarma, macOS i Windows) a prohlížeč s připojením k internetu.
MAMP obsahuje PHP 8 i MySQL 8, nic dalšího se neinstaluje.

> Nepoužívejte XAMPP. Místo MySQL obsahuje MariaDB, která nepodporuje některé prostorové funkce,
> na kterých aplikace stojí (např. parametr `axis-order` u funkce `ST_GeomFromText`).

1. **Spusťte MAMP** a klikněte na Start.

2. **Vytvořte databázi** v phpMyAdminu (v MAMPu: WebStart → Tools → phpMyAdmin):
   - New → název `parcely`, Collation `utf8mb4_czech_ci`
   - v databázi `parcely` → záložka Import → soubor `sql/schema.sql` → Import

3. **Nastavte připojení**: ve složce projektu vytvořte soubor `config.php` s tímto obsahem
   (jsou to výchozí údaje MAMPu):
   ```php
   <?php

   return [
       'host'     => '127.0.0.1',
       'port'     => 8889,
       'dbname'   => 'parcely',
       'user'     => 'root',
       'password' => 'root',
   ];
   ```
   Pokud máte v MAMPu jiný port MySQL (Preferences → Ports), upravte ho.

4. **Naimportujte parcely.** MAMP musí běžet. Otevřete Terminál (na Windows Příkazový řádek), přejděte do složky
   projektu a spusťte import pomocí PHP z MAMPu. Verzi `php8.3.30` nahraďte tou, kterou máte
   v `/Applications/MAMP/bin/php/` (na Windows `C:\MAMP\bin\php`), stačí 8.3 nebo novější.

   macOS:
   ```bash
   /Applications/MAMP/bin/php/php8.3.30/bin/php scripts/import.php
   ```
   Windows:
   ```
   C:\MAMP\bin\php\php8.3.30\php.exe scripts\import.php
   ```
   Po několika sekundách se vypíše:
   ```
   Připojeno k databázi / Connected to the database
   Hotovo. Vloženo parcel / Done. Parcels imported: 16972
   ```
   Import lze kdykoli spustit znovu, duplicity nevzniknou.

5. **Nastavte webový kořen**: MAMP → Preferences → Server → Document Root → složka `public` tohoto projektu.
   Pak servery restartujte.

6. **Otevřete** http://localhost:8888 (na Windows může stačit http://localhost).

## Struktura projektu

| Složka | Obsah |
|---|---|
| `public/` | jediná složka dostupná z prohlížeče: stránka (`index.html`, `style.css`), logika (`app.js`) a texty v obou jazycích (`texty.js`) |
| `public/api/` | `parcely.php` (parcely pro mapu), `hledat.php` (seznam výsledků), `ciselniky.php` (možnosti filtrů) |
| `src/` | společný kód: `db_connect.php` (databáze), `filtry.php` (filtry), `odpoved.php` (odpovědi API), `ciselniky.php` (názvy), `jazyk.php` (jazyk) |
| `scripts/` | `import.php`, import parcel do databáze |
| `sql/` | `schema.sql`, tabulka parcel a číselník druhů pozemků |
| `data/` | zdrojová data parcel |

Konfigurace s heslem, skripty a společný kód jsou mimo `public/`, takže je nikdo zvenku nemůže otevřít.

## Zdroj dat a licence

- **Parcely**: Registr územní identifikace, adres a nemovitostí (RÚIAN), © [ČÚZK](https://cuzk.gov.cz), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.cs)
- **Letecké snímky v tisku**: © [ČÚZK](https://cuzk.gov.cz), načítají se živě z jejich služby ortofoto
- **Mapový podklad**: © [OpenStreetMap](https://www.openstreetmap.org/copyright)

## API

Všechny adresy přijímají `lang=en`, pak jsou názvy druhů pozemků i chyby anglicky. Jinak je odpověď česky.

### `GET /api/parcely.php?bbox=zapad,jih,vychod,sever`

Vrátí parcely, které leží (i částečně) ve výřezu mapy.

- `bbox`: 4 čísla oddělená čárkou, souřadnice WGS84 v pořadí
  západ (min. délka), jih (min. šířka), východ (max. délka), sever (max. šířka)
- lze přidat filtry (viz níže). S aspoň jedním filtrem jde `bbox` vynechat, pak se hledá v celé obci
- odpověď: GeoJSON `FeatureCollection`, nejvýše 5 000 parcel. Když se nevešly všechny, je `zkraceno` `true`

Příklad:
```
/api/parcely.php?bbox=15.35,50.43,15.36,50.44
```

Vlastnosti každé parcely (`properties`):

| Klíč | Význam |
|---|---|
| `id` | identifikátor parcely v katastru |
| `ku_kod`, `ku_nazev` | kód a název katastrálního území |
| `kmenove_cislo`, `pododdeleni` | číslo parcely (např. 1854/42) |
| `druh_cislovani` | 1 = stavební parcela („st.“), 2 = pozemková |
| `vymera` | výměra v m² |
| `druh_pozemku`, `druh_pozemku_nazev` | kód a název druhu pozemku |
| `zemedelska_kultura` | `true` / `false` |

Při neplatném parametru `bbox` vrátí HTTP 400:
```json
{"error": "Neplatný parametr bbox. Očekávám: zapad,jih,vychod,sever"}
```

### Filtry

Stejné filtry přijímá `parcely.php` i `hledat.php`. Všechny jsou nepovinné a platí současně:

| Parametr | Význam |
|---|---|
| `cislo` | číslo parcely: `1854`, `1854/42`, `st. 55` |
| `vymera_od`, `vymera_do` | výměra v m² (včetně krajních hodnot) |
| `typ` | 1 = stavební, 2 = pozemková |
| `druh` | kódy druhu pozemku oddělené čárkou, např. `2,7` |
| `ku` | kódy katastrálních území oddělené čárkou |
| `id` | id parcel oddělená čárkou (nejvýše 500) |

Neplatný filtr vrátí HTTP 400 a popis chyby v `error`.

### `GET /api/hledat.php`

Hledá v celé obci, vrací 50 parcel na stránku. Kromě filtrů přijímá:

- `razeni`: `cislo` (výchozí), `vymera_desc`, `vymera_asc`
- `strana`: číslo stránky od 1

Odpověď je `FeatureCollection` doplněná o `celkem`, `vymera_celkem` (m²), `strana` a `dalsi_strana`.

Příklad, zemědělské pozemky nad 2 ha od největšího:
```
/api/hledat.php?druh=2,5,6,7&vymera_od=20000&razeni=vymera_desc
```

### `GET /api/ciselniky.php`

Katastrální území a druhy pozemků do filtrů.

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
  překlad řeší `public/texty.js`.

### Co jsem přidal navíc a proč
UX mě baví, takže jsem nechtěl skončit u mapy, na kterou se dá jen klikat. Zkusil jsem se na ni podívat jako někdo, kdo opravdu hledá pozemek.

| Předtím | Potom |
|---|---|
| ![Původní mapa bez filtrů](screenshots/older.png) | ![Mapa s filtry, výsledky a oblíbenými](screenshots/prehled-cs.png) |

Takový člověk většinou ví, co chce, třeba ornou půdu nad 2 hektary. Proklikávat kvůli tomu parcely jednu po druhé by ho nebavilo, proto jsou tu filtry a hledání podle čísla. Druhy pozemků mají ve filtru stejné barvy jako na mapě, takže mapa nepotřebuje zvláštní legendu. Pravidla filtrů jsou jen na jednom místě (`src/filtry.php`), aby mapa a seznam neukazovaly každý něco jiného.

Když už něco zajímavého najde, bude se k tomu chtít vrátit. Od toho jsou oblíbené. Ukládají se jen v prohlížeči: nikdo se nemusí registrovat, ale na jiném počítači je neuvidí. Tady mi to přišlo jako dobrý kompromis.

Parcelu jde taky vytisknout nebo uložit jako PDF, třeba když ji chcete někomu ukázat. Kromě mapy je na stránce i letecký snímek, protože z barevného tvaru na mapě nepoznáte, jestli je tam louka, nebo parkoviště. Snímky se stahují živě z ČÚZK, takže tisk bez internetu nefunguje.

A protože ne každý umí česky, jde aplikace přepnout do angličtiny. Filtry ani poloha mapy se přitom neztratí. Texty stránky jsou v `public/texty.js`, druhy pozemků překládá API.

Mapu a REST API jsem vytvořil já sám, Claude mi pomohl s těmi doplňky a cestou jsem se naučil nové věci, takže je to pro mě oboustranně výhodné.

### Plynulost a výkon
- **Načítají se jen parcely ve výřezu mapy**. Funkce `nactiParcely()` v `public/app.js` se spustí po každém posunu nebo přiblížení mapy (událost `moveend`). Zjistí aktuální výřez mapy (`mapa.getBounds().toBBoxString()`) a pošle ho přes `fetch` do `public/api/parcely.php` jako parametr `bbox`. API z výřezu sestaví obdélník a v MySQL vybere jen parcely, které se s ním překrývají (`ST_Intersects`). Tento dotaz využívá prostorový index na sloupci `geom`, takže databáze neprochází všech 17 000 parcel.
- **Při malém přiblížení se parcely nenačítají**. Když je zoom menší než `MIN_ZOOM` (15), `nactiParcely()` parcely z mapy smaže a nic nestahuje, protože by jich ve výřezu byly tisíce. Výjimkou jsou filtry, kterým odpovídá nejvýše 2 000 parcel, ty se zobrazí všechny najednou. Jinak se zobrazí hláška s tlačítkem „Přiblížit“, které mapu přiblíží na zoom 15 (`mapa.setZoom(MIN_ZOOM)`).

![Hláška s tlačítkem Přiblížit při oddálené mapě](screenshots/priblizit-cs.png)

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
- **Práce s geodaty pro mě byla nová.** Nejvíc mě překvapilo, že stejné místo lze zapsat v různých souřadnicových systémech. Data z RÚIAN jsou v českém systému S-JTSK (souřadnice v metrech, např. `-673625, -1018025`), kdežto webové mapy používají WGS84 (zeměpisná délka a šířka, např. `15.35, 50.43`). Při převodu dat jsem proto souřadnice přepočítal příkazem `ogr2ogr -t_srs EPSG:4326`.
- **Formáty** GML, GeoJSON a WKT a prostorové dotazy v databázi.
- **Pořadí souřadnic**: GeoJSON používá délka, šířka, Leaflet šířka, délka
  a MySQL u SRID 4326 čte WKT standardně jako šířka, délka. Proto je v dotazu `axis-order=long-lat`.
- **Rozdíl mezi obcí a katastrálním územím**, RÚIAN se stahuje po obcích,
  INSPIRE po katastrálních územích.
- **V datech INSPIRE** byl způsob využití uložený jako odkaz (`xlink:href`) a GDAL ho bez speciální volby nečetl.
- **GDAL nainstalovaný přes Homebrew neobsahuje ovladač pro MySQL**. Proto jsem GDAL použil jen na převod do GeoJSONu a import do databáze napsal v PHP.
- **MySQL mi nedovolil změnit SRID sloupce**, na kterém už je prostorový index.
- **Zkoušel jsem zobrazit katastrální mapu z WMS ČÚZK**, ale vizuálně se tloukla s barevnými parcelami, tak jsem ji nepoužil.
- **Okénko parcely se samo zavíralo**, když jsem klikl blízko okraje mapy. Mapa se posunula, parcely se načetly znovu a okénko zmizelo s nimi. Pomohlo připojit ho k mapě místo k parcele.

### Co bych s víc časem udělal jinak
- Pokryl bych celý okres Jičín.

## Čas
Původní úloha mi zabrala zhruba 11 hodin. Nejvíc času padlo na přípravu prostředí
(měl jsem problémy s Homebrew a GDAL) a na průzkum dat ČÚZK, protože s geodaty jsem předtím nepracoval.

Filtry, hledání, oblíbené, tisk, angličtinu a další vylepšení jsem přidal až potom.

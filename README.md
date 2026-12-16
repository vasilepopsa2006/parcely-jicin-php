# Jičín land parcels

**English** | [Česky](README.cs.md)

This is a map where you can look through all the cadastral parcels of the municipality of Jičín (Czech Republic), find the one you are after,
and save or print it. There are 16,972 of them in 5 cadastral areas.

I built it as an assignment, and it was my first time working with geodata. It is written in PHP 8 and JavaScript,
the data is in MySQL 8 and the map is drawn by the Leaflet library. How I went about it and what I ran into is in the [Notes](#notes) below.

![Map with filters, results and the details of a selected parcel](screenshots/prehled-en.png)

## Features

- **Map** with parcels coloured by land type. Click a parcel to see its details.
- **Filters** by area, parcel type, land type and cadastral area. They can be combined freely.
- **Search by number**: `1854` finds all its subdivisions, `1854/42` a specific number, `st. 55` building parcels only.
- **Results list** with the count, total area and sorting. Clicking a result shows the parcel on the map.
- **Favourites**: parcels marked with a star in the list and on the map. The star button at the top opens a list of them.
- **Printing** of one A4 page with the details, an aerial photo and a map. It can also be saved as a PDF.
- **Czech and English**, following the browser language on the first visit.

![Printed page with the details and pictures of a parcel](screenshots/tisk-en.png)

## Getting started

You need [MAMP](https://www.mamp.info/) (free, macOS and Windows) and a browser with an internet connection.
MAMP includes PHP 8 and MySQL 8, so nothing else has to be installed.

> Do not use XAMPP. Instead of MySQL it uses MariaDB, which does not support some of the spatial features
> this application relies on (e.g. the `axis-order` option of `ST_GeomFromText`).

1. **Start MAMP** and click Start.

2. **Create the database** in phpMyAdmin (in MAMP: WebStart → Tools → phpMyAdmin):
   - New → name `parcely`, collation `utf8mb4_czech_ci`
   - in the `parcely` database → Import tab → file `sql/schema.sql` → Import

3. **Set up the connection**: create `config.php` in the project folder with this content
   (these are MAMP's default credentials):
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
   If your MAMP uses a different MySQL port (Preferences → Ports), change it here.

4. **Import the parcels.** MAMP must be running. Open Terminal (Command Prompt on Windows), go to the project folder
   and run the import with the PHP that comes with MAMP. Replace `php8.3.30` with the version you have
   in `/Applications/MAMP/bin/php/` (on Windows `C:\MAMP\bin\php`), 8.3 or newer.

   macOS:
   ```bash
   /Applications/MAMP/bin/php/php8.3.30/bin/php scripts/import.php
   ```
   Windows:
   ```
   C:\MAMP\bin\php\php8.3.30\php.exe scripts\import.php
   ```
   After a few seconds it prints:
   ```
   Připojeno k databázi / Connected to the database
   Hotovo. Vloženo parcel / Done. Parcels imported: 16972
   ```
   The import can be run again at any time without creating duplicates.

5. **Set the web root**: MAMP → Preferences → Server → Document Root → the `public` folder of this project.
   Then restart the servers.

6. **Open** http://localhost:8888 (on Windows http://localhost may be enough).

## Project structure

| Folder | Contents |
|---|---|
| `public/` | the only folder accessible from the browser: the page (`index.html`, `style.css`), logic (`app.js`) and texts in both languages (`texty.js`) |
| `public/api/` | `parcely.php` (parcels for the map), `hledat.php` (results list), `ciselniky.php` (filter options) |
| `src/` | shared code: `db_connect.php` (database), `filtry.php` (filters), `odpoved.php` (API responses), `ciselniky.php` (names), `jazyk.php` (language) |
| `scripts/` | `import.php`, imports parcels into the database |
| `sql/` | `schema.sql`, the parcel table and the list of land types |
| `data/` | source parcel data |

The configuration with the password, the scripts and the shared code are outside `public/`, so nobody can open them from the web.
File names, code comments and API parameter names are in Czech.

## Data sources and licence

- **Parcels**: Czech Register of Territorial Identification, Addresses and Real Estate (RÚIAN), © [ČÚZK](https://cuzk.gov.cz), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Aerial photos in printouts**: © [ČÚZK](https://cuzk.gov.cz), loaded live from their orthophoto service
- **Base map**: © [OpenStreetMap](https://www.openstreetmap.org/copyright)

## API

Every endpoint accepts `lang=en`, which returns land type names and errors in English. Otherwise the response is in Czech.

### `GET /api/parcely.php?bbox=west,south,east,north`

Returns the parcels that lie (even partly) in the visible part of the map.

- `bbox`: 4 comma-separated numbers, WGS84 coordinates in the order
  west (min. longitude), south (min. latitude), east (max. longitude), north (max. latitude)
- filters can be added (see below). With at least one filter, `bbox` can be left out and the whole municipality is searched
- response: a GeoJSON `FeatureCollection` with at most 5,000 parcels. If not all of them fit, `zkraceno` (truncated) is `true`

Example:
```
/api/parcely.php?bbox=15.35,50.43,15.36,50.44&lang=en
```

Properties of each parcel (`properties`):

| Key | Meaning |
|---|---|
| `id` | parcel identifier in the cadastre |
| `ku_kod`, `ku_nazev` | code and name of the cadastral area |
| `kmenove_cislo`, `pododdeleni` | parcel number and its subdivision (e.g. 1854/42) |
| `druh_cislovani` | 1 = building parcel ("st."), 2 = land parcel |
| `vymera` | area in m² |
| `druh_pozemku`, `druh_pozemku_nazev` | code and name of the land type |
| `zemedelska_kultura` | agricultural land, `true` / `false` |

An invalid `bbox` returns HTTP 400:
```json
{"error": "Invalid parameter bbox. Expected: west,south,east,north"}
```

### Filters

`parcely.php` and `hledat.php` accept the same filters. All are optional and apply together:

| Parameter | Meaning |
|---|---|
| `cislo` | parcel number: `1854`, `1854/42`, `st. 55` |
| `vymera_od`, `vymera_do` | minimum and maximum area in m² (inclusive) |
| `typ` | 1 = building parcel, 2 = land parcel |
| `druh` | comma-separated land type codes, e.g. `2,7` |
| `ku` | comma-separated cadastral area codes |
| `id` | comma-separated parcel ids (at most 500) |

Land type codes: 2 arable land, 3 hop garden, 4 vineyard, 5 garden, 6 orchard, 7 and 8 permanent grassland,
10 forest land, 11 water area, 13 built-up area and courtyard, 14 other area.

An invalid filter returns HTTP 400 with a description in `error`.

### `GET /api/hledat.php`

Searches the whole municipality and returns 50 parcels per page. Besides the filters it accepts:

- `razeni` (sorting): `cislo` (by number, default), `vymera_desc` (largest first), `vymera_asc` (smallest first)
- `strana`: page number, starting at 1

The response is a `FeatureCollection` with these extra keys: `celkem` (total count), `vymera_celkem` (total area in m²),
`strana` (page) and `dalsi_strana` (whether there is a next page).

Example, agricultural land over 2 ha, largest first:
```
/api/hledat.php?druh=2,5,6,7&vymera_od=20000&razeni=vymera_desc&lang=en
```

### `GET /api/ciselniky.php`

Cadastral areas and land types for the filters.

## Regenerating the data (optional)

This is not needed to run the application, the data is in the repository
(`data/parcely.geojsonl.gz`). These steps are only for updating it.

You need the GDAL tool (the `ogr2ogr` command): `brew install gdal` on macOS,
or e.g. [OSGeo4W](https://trac.osgeo.org/osgeo4w/) or QGIS on Windows.

1. Download the current file for the municipality of Jičín from RÚIAN
   ([vdp.cuzk.gov.cz](https://vdp.cuzk.gov.cz) → Výměnný formát (exchange format) → municipality Jičín (572659),
   full copy, complete data set, original boundaries). The date in the file name is that of the latest monthly release:
   ```bash
   curl -L -o data/OB_572659_UKSH.xml.zip "https://vdp.cuzk.gov.cz/vymenny_format/soucasna/20261031_OB_572659_UKSH.xml.zip"
   ```
2. Convert the parcels to GeoJSONSeq and transform the coordinates from S-JTSK to WGS84:
   ```bash
   ogr2ogr -f GeoJSONSeq data/parcely.geojsonl \
     /vsizip/data/OB_572659_UKSH.xml.zip Parcely \
     -select "Id,KmenoveCislo,PododdeleniCisla,DruhCislovaniKod,VymeraParcely,DruhPozemkuKod,ZpusobyVyuzitiPozemku,KatastralniUzemiKod,OriginalniHranice" \
     -t_srs EPSG:4326
   ```
3. Compress the file and run the import again:
   ```bash
   gzip -kf data/parcely.geojsonl
   ```

## Notes

### Data source
I first tried the INSPIRE CPX data from ČÚZK. It is downloaded by cadastral area and its coordinates are already in ETRS89. While exploring the data (`ogrinfo`), however, I found that it does not contain the land type (arable land, forest, garden, etc.). It only has the land use, and only for about a quarter of the parcels. For a company that buys land, the land type is one of the most important pieces of information.

So I went with RÚIAN (the VFR exchange format). It contains the land type,
the area and the numbering type (building/land parcel). It is downloaded by municipality and its coordinates are in S-JTSK, so they had to be converted to WGS84 (done by `ogr2ogr`).

### Data in advance vs. live
I decided to download the data in advance. The application is faster that way and does not depend on the availability and speed of the ČÚZK servers. In a real project I would consider two ways to keep the data up to date:

- a regular automatic update: a script that downloads the data once a month (when ČÚZK releases a new file) and runs the import again,
- loading the data live from ČÚZK services (e.g. the WFS service
  `services.cuzk.cz`): the data would always be current, but the application would be slower, dependent on the ČÚZK servers and bound by their limits (the service returns only a limited number of parcels per request).

### Database (MySQL)
I used MySQL because I have experience with it and MySQL 8 supports spatial data and spatial indexes, which is enough for this task.

- The geometry column must have `SRID 4326` and be `NOT NULL`, otherwise MySQL does not use the spatial index.
- Land type names are in a separate table, `druhy_pozemku` (following the ČÚZK code list). Parcels reference it with a foreign key, so a land type code that is not in the list cannot be stored.
- I did not create a table for the two numbering types (building / land),
  `public/texty.js` handles the translation.

### What I added and why
I enjoy UX, so I did not want to stop at a map you can only click on. I tried to look at it as someone who is really searching for land.

| Before | After |
|---|---|
| ![The original map without filters](screenshots/older.png) | ![The map with filters, results and favourites](screenshots/prehled-en.png) |

That person usually knows what they want, say arable land over 2 hectares. Clicking through parcels one by one would be boring, which is why there are filters and search by number. Land types have the same colours in the filter as on the map, so the map does not need a separate legend. The filter rules are in one place only (`src/filtry.php`), so that the map and the list never disagree.

Once they find something interesting, they will want to come back to it. That is what favourites are for. They are stored only in the browser: nobody has to sign up, but you will not see them on another computer. That seemed like a good compromise here.

A parcel can also be printed or saved as a PDF, for example when you want to show it to someone. Besides the map, the page has an aerial photo, because a coloured shape on a map does not tell you whether there is a meadow or a car park. The photos are downloaded live from ČÚZK, so printing does not work without the internet.

And because not everyone speaks Czech, the application can be switched to English without losing the filters or the map position. The page texts are in `public/texty.js` and the API translates the land types.

The map and REST API was done by myself and Claude helped me with those additions, and I taught myself new things along the way, so it's a win-win for me.

### Smoothness and performance
- **Only parcels in the visible part of the map are loaded.** The `nactiParcely()` function in `public/app.js` runs after every move or zoom of the map (the `moveend` event). It gets the visible area (`mapa.getBounds().toBBoxString()`) and sends it with `fetch` to `public/api/parcely.php` as the `bbox` parameter. The API builds a rectangle from it and selects only the parcels that overlap it (`ST_Intersects`). The query uses the spatial index on the `geom` column, so the database does not go through all 17,000 parcels.
- **Parcels are not loaded when zoomed out.** When the zoom is below `MIN_ZOOM` (15), `nactiParcely()` removes the parcels from the map and downloads nothing, because there would be too many of them in view. The exception is filters that match at most 2,000 parcels, which are then all shown at once. Otherwise a message with a "Zoom in" button appears, which zooms the map to level 15 (`mapa.setZoom(MIN_ZOOM)`).

![Message with a zoom-in button when the map is zoomed out](screenshots/priblizit-en.png)

- **Old responses are discarded**: when the map is moved quickly, the response to an older request can arrive later than the response to a newer one. `app.js` therefore numbers the requests (`posledniPozadavek`, `cisloPozadavku`) and draws only the response to the latest one. Otherwise parcels from a place the user has already left could appear on the map.
- **Safety limit in the API**: the query in `parcely.php` is limited to 5,000 parcels, so even a very large area does not return a huge amount of data.
- **Old parcels are removed**: before new parcels are drawn, the old ones are cleared
  (`vrstvaParcel.clearLayers()`), so they do not pile up as the map moves.
- **Fast import**: `scripts/import.php` inserts all 16,972 parcels in one transaction (`beginTransaction` / `commit`), so it takes a few seconds instead of minutes. It reads `parcely.geojsonl.gz` line by line (`gzgets`), so only one parcel is in memory at a time.

### Scope
The application covers the whole municipality of Jičín, all 5 cadastral areas (16,972 parcels). A single RÚIAN file therefore meets
the required minimum (Jičín + 3 other cadastral areas).

I did not cover the whole district because of time. The process would be the same: download the files
of the other municipalities and run the same conversion and import. Because only the
visible area is loaded, the application would stay smooth even with much more data.

### What surprised me
- **Working with geodata was new to me.** What surprised me most was
  that the same place can be written in different coordinate systems.
  RÚIAN data uses the Czech S-JTSK system (coordinates in metres,
  e.g. `-673625, -1018025`), while web maps use WGS84 (longitude and latitude, e.g. `15.35, 50.43`). I therefore
  transformed the coordinates during the conversion with `ogr2ogr -t_srs EPSG:4326`.
- **The formats** GML, GeoJSON and WKT, and spatial queries in the database.
- **Coordinate order**: GeoJSON uses longitude, latitude, Leaflet latitude, longitude,
  and MySQL with SRID 4326 reads WKT as latitude, longitude by default. That is why the query contains `axis-order=long-lat`.
- **The difference between a municipality and a cadastral area**: RÚIAN is downloaded by municipality,
  INSPIRE by cadastral area.
- **In the INSPIRE data**, the land use was stored as a link (`xlink:href`) and GDAL did not read it without a special option.
- **GDAL installed with Homebrew does not include the MySQL driver.** So I used GDAL only for the conversion to GeoJSON and wrote the database import in PHP.
- **MySQL did not let me change the SRID of a column** that already had a spatial index.
- **I tried showing the cadastral map from the ČÚZK WMS**, but it clashed visually with the coloured parcels, so I did not use it.
- **The parcel popup kept closing by itself** when I clicked near the edge of the map. The map moved, the parcels loaded again and the popup disappeared with them. Attaching it to the map instead of the parcel fixed it.

### What I would do with more time
- I would cover the whole Jičín district.

## Time
The original task took me about 11 hours. Most of the time went into setting up the environment
(I had problems with Homebrew and GDAL) and exploring the ČÚZK data, because I had not worked with geodata before.

The filters, search, favourites, printing, English version and other improvements were added later.

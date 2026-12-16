// Při malém přiblížení by bylo parcel moc, proto se nenačítají
const MIN_ZOOM = 15;
// Když filtrům odpovídá nejvýše tolik parcel, zobrazí se i při oddálené mapě
const MAX_PARCEL_ODDALENE = 2000;

const formular = document.getElementById('filtry');
const panel = document.getElementById('panel');
const hlaska = document.getElementById('hlaska');
const hlaskaText = document.getElementById('hlaska-text');
const tlacitkoPriblizit = document.getElementById('priblizit');
const souhrn = document.getElementById('souhrn');
const seznam = document.getElementById('seznam');
const razeni = document.getElementById('razeni');
const tlacitkoDalsi = document.getElementById('dalsi');
const tlacitkoUkazatVse = document.getElementById('ukazat-vse');
const tlacitkoZrusit = document.getElementById('zrusit');

// --- Mapa ---

// Filtry a poloha mapy jsou v adrese za #, takže jde odkaz uložit nebo poslat
const zAdresy = new URLSearchParams(location.hash.slice(1));

// Mapa vycentrovaná na Jičín, pokud v adrese není jiná poloha
const mapa = L.map('mapa', { zoomControl: false });
L.control.zoom({ zoomInTitle: t.priblizitMapu, zoomOutTitle: t.oddalitMapu }).addTo(mapa);
const poloha = (zAdresy.get('mapa') || '').split('/').map(Number);

if (poloha.length === 3 && poloha.every(Number.isFinite)) {
    mapa.setView([poloha[1], poloha[2]], poloha[0]);
} else {
    mapa.setView([50.4372, 15.3517], 16);
}

// Podkladová mapa OpenStreetMap
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, '
        + t.parcelyZdroj + ' &copy; <a href="https://cuzk.gov.cz">ČÚZK</a>'
}).addTo(mapa);

// Barva podle kódu druhu pozemku
const barvy = {
    2: '#e6c86e',  // orná půda
    3: '#c2a5cf',  // chmelnice
    4: '#9970ab',  // vinice
    5: '#a6d96a',  // zahrada
    6: '#66bd63',  // ovocný sad
    7: '#d9ef8b',  // trvalý travní porost
    8: '#d9ef8b',
    10: '#1a9850', // lesní pozemek
    11: '#4a90d9', // vodní plocha
    13: '#d73027', // zastavěná plocha
    14: '#999999'  // ostatní plocha
};

function barva(kod) {
    return barvy[kod] || '#999999';
}

// Vrstva pro parcely (zatím prázdná)
const vrstvaParcel = L.geoJSON(null, {
    style: (feature) => ({
        color: '#333',
        weight: mapa.getZoom() < MIN_ZOOM ? 3 : 1, // při oddálení by malé parcely nebyly vidět
        fillColor: barva(feature.properties.druh_pozemku),
        fillOpacity: 0.5
    }),
    onEachFeature: (feature, vrstva) => {
        vrstva.on('click', (udalost) => vyberParcelu(feature, udalost.latlng));
    }
}).addTo(mapa);

// Zvýraznění vybrané parcely. Je zvlášť, aby zůstalo i po novém načtení parcel.
const vrstvaVyberu = L.geoJSON(null, {
    interactive: false,
    style: { color: '#0b5cad', weight: 4, fill: false }
}).addTo(mapa);

// Hvězdičky u oblíbených parcel
const vrstvaHvezd = L.layerGroup().addTo(mapa);
const ikonaHvezdy = L.divIcon({ className: 'hvezda-mapa', html: '★', iconSize: [24, 24] });

// --- Pomocné funkce ---

const mistniFormat = jazyk === 'cs' ? 'cs-CZ' : 'en-GB';
const formatCisla = new Intl.NumberFormat(mistniFormat);
const formatHektaru = new Intl.NumberFormat(mistniFormat, { maximumFractionDigits: 2 });

function vymera(m2) {
    const text = `${formatCisla.format(m2)} m²`;
    return m2 >= 10000 ? `${text} (${formatHektaru.format(m2 / 10000)} ha)` : text;
}

function cisloParcely(p) {
    const cislo = p.pododdeleni ? `${p.kmenove_cislo}/${p.pododdeleni}` : p.kmenove_cislo;
    return `${p.druh_cislovani === 1 ? 'st. ' : ''}${cislo}`;
}

// Vytvoří element. Text se vkládá přes textContent, takže se nikdy nebere jako HTML.
function prvek(znacka, vlastnosti = {}, ...deti) {
    const element = Object.assign(document.createElement(znacka), vlastnosti);
    element.append(...deti);
    return element;
}

// Adresa API včetně jazyka, ve kterém má odpovědět
function adresaApi(soubor, parametry = new URLSearchParams()) {
    const vsechny = new URLSearchParams(parametry);
    vsechny.set('lang', jazyk);
    return `api/${soubor}.php?${vsechny}`;
}

async function nactiJson(adresa) {
    const odpoved = await fetch(adresa);
    const data = await odpoved.json().catch(() => null);

    if (!odpoved.ok || !data) {
        const chyba = new Error(data?.error || `HTTP ${odpoved.status}`);
        // Text chyby 400 napsalo API pro uživatele (např. neplatné číslo parcely)
        chyba.proUzivatele = odpoved.status === 400;
        throw chyba;
    }
    return data;
}

// --- Oblíbené parcely (ukládají se jen v tomto prohlížeči) ---

const KLIC_OBLIBENYCH = 'oblibene-parcely';
const MAX_OBLIBENYCH = 500; // stejný limit má API

function nactiOblibene() {
    try {
        const ulozene = JSON.parse(localStorage.getItem(KLIC_OBLIBENYCH));
        return new Set(Array.isArray(ulozene) ? ulozene.filter(Number.isSafeInteger) : []);
    } catch {
        return new Set();
    }
}

const oblibene = nactiOblibene();

function tlacitkoOblibene(p, sPopiskem) {
    const tlacitko = prvek('button', { type: 'button', className: 'hvezda' });

    const obnov = () => {
        const je = oblibene.has(p.id);
        const popisek = je ? t.odebratOblibene : t.pridatOblibene;
        tlacitko.textContent = (je ? '★' : '☆') + (sPopiskem ? ` ${popisek}` : '');
        tlacitko.setAttribute('aria-pressed', je);
        tlacitko.setAttribute('aria-label', `${popisek}: ${cisloParcely(p)}`);
        tlacitko.title = popisek;
    };

    tlacitko.addEventListener('click', () => prepniOblibenou(p.id));
    tlacitko.dataset.oblibena = '';
    tlacitko.obnov = obnov;
    obnov();
    return tlacitko;
}

// Hvězdičky na mapě u oblíbených parcel, které jsou právě načtené
function obnovHvezdy() {
    vrstvaHvezd.clearLayers();

    vrstvaParcel.eachLayer((vrstva) => {
        if (oblibene.has(vrstva.feature.properties.id)) {
            L.marker(vrstva.getCenter(), {
                icon: ikonaHvezdy,
                interactive: false, // kliknutí projde na parcelu pod hvězdičkou
                keyboard: false
            }).addTo(vrstvaHvezd);
        }
    });
}

function obnovOblibene() {
    obnovHvezdy();
    document.querySelectorAll('[data-pocet-oblibenych]').forEach((pocet) => {
        pocet.textContent = oblibene.size;
    });
    document.querySelectorAll('[data-oblibena]').forEach((tlacitko) => tlacitko.obnov());
}

function prepniOblibenou(id) {
    if (!oblibene.delete(id)) {
        if (oblibene.size >= MAX_OBLIBENYCH) {
            alert(t.maxOblibenych(MAX_OBLIBENYCH));
            return;
        }
        oblibene.add(id);
    }

    try {
        localStorage.setItem(KLIC_OBLIBENYCH, JSON.stringify([...oblibene]));
    } catch (chyba) {
        console.error('Oblíbené se nepodařilo uložit:', chyba);
    }

    obnovOblibene();

    if (ukazujeOblibene || formular.elements.oblibene.checked) {
        zmenaFiltru();
    }
}

// Seznam oblíbených (hvězdička v hlavičce). Ukazuje všechny oblíbené bez ohledu
// na filtry, ty zůstanou vyplněné a po návratu zase platí.
let ukazujeOblibene = false;
const tlacitkoSeznamOblibenych = document.getElementById('seznam-oblibenych');

function prepniSeznamOblibenych(ukazat) {
    ukazujeOblibene = ukazat;
    panel.classList.toggle('oblibene', ukazat);
    document.getElementById('nadpis-oblibenych').hidden = !ukazat;
    tlacitkoSeznamOblibenych.setAttribute('aria-pressed', ukazat);
}

// --- Filtry ---

function zaskrtnute(nazev) {
    return [...formular.querySelectorAll(`input[name="${nazev}"]:checked`)].map((pole) => pole.value);
}

// Vyplněné filtry z formuláře (prázdné se vynechají)
function filtryZFormulare() {
    const filtry = new URLSearchParams();

    for (const nazev of ['cislo', 'vymera_od', 'vymera_do', 'typ']) {
        const hodnota = formular.elements[nazev].value.trim();
        if (hodnota) {
            filtry.set(nazev, hodnota);
        }
    }
    for (const nazev of ['druh', 'ku']) {
        const hodnoty = zaskrtnute(nazev);
        if (hodnoty.length) {
            filtry.set(nazev, hodnoty.join(','));
        }
    }
    if (formular.elements.oblibene.checked) {
        filtry.set('oblibene', '1');
    }
    return filtry;
}

// Totéž pro API: to oblíbené nezná, posílají se mu přímo jejich id
function filtryProApi() {
    const filtry = ukazujeOblibene ? new URLSearchParams({ oblibene: '1' }) : filtryZFormulare();

    if (filtry.has('oblibene')) {
        filtry.delete('oblibene');
        filtry.set('id', [...oblibene].join(',') || '0'); // id 0 neexistuje = žádný výsledek
    }
    return filtry;
}

function vyplnFormular(filtry) {
    for (const nazev of ['cislo', 'vymera_od', 'vymera_do', 'typ']) {
        formular.elements[nazev].value = filtry.get(nazev) || '';
    }
    for (const nazev of ['druh', 'ku']) {
        const hodnoty = (filtry.get(nazev) || '').split(',');
        formular.querySelectorAll(`input[name="${nazev}"]`).forEach((pole) => {
            pole.checked = hodnoty.includes(pole.value);
        });
    }
    formular.elements.oblibene.checked = filtry.get('oblibene') === '1';
}

function ulozDoAdresy() {
    const stred = mapa.getCenter();
    const stav = filtryZFormulare();

    if (razeni.value !== 'cislo') {
        stav.set('razeni', razeni.value);
    }
    if (ukazujeOblibene) {
        stav.set('seznam', 'oblibene');
    }
    stav.set('lang', jazyk);
    stav.set('mapa', `${mapa.getZoom()}/${stred.lat.toFixed(5)}/${stred.lng.toFixed(5)}`);
    history.replaceState(null, '', `#${stav}`);
}

// Filtry z číselníků. Druhy pozemků mají u sebe barvu, takže fungují i jako legenda.
function pridejVolby(kam, nazev, polozky, sBarvou) {
    for (const { kod, nazev: popisek } of polozky) {
        const volba = prvek('label', { className: 'volba' },
            prvek('input', { type: 'checkbox', name: nazev, value: kod }));

        if (sBarvou) {
            const vzorek = prvek('span', { className: 'barva' });
            vzorek.style.background = barva(kod);
            volba.append(vzorek);
        }
        volba.append(popisek);
        document.getElementById(kam).append(volba);
    }
}

// --- Načítání parcel do mapy ---

// Kolik parcel odpovídá filtrům (null = ještě se neví nebo jsou filtry neplatné)
let celkemNalezeno = null;
let filtryNeplatne = false;
let posledniPozadavek = 0;
let nactenaAdresa = null;

function ukazHlasku(text, sTlacitkem = false) {
    hlaskaText.textContent = text;
    tlacitkoPriblizit.hidden = !sTlacitkem;
    hlaska.hidden = !text;
}

// Vymění parcely na mapě za nové (null = jen smazat)
function ukazParcely(data) {
    vrstvaParcel.clearLayers();
    if (data) {
        vrstvaParcel.addData(data);
    }
    obnovHvezdy();
}

async function nactiParcely() {
    const filtry = filtryProApi();
    const maFiltry = filtry.size > 0;
    const oddalena = mapa.getZoom() < MIN_ZOOM;

    // S filtry, kterým odpovídá málo parcel, jde zobrazit všechny najednou
    const vsechny = oddalena && maFiltry && celkemNalezeno !== null && celkemNalezeno <= MAX_PARCEL_ODDALENE;

    if (filtryNeplatne || (oddalena && !vsechny)) {
        posledniPozadavek++; // případná rozpracovaná odpověď už se nevykreslí
        nactenaAdresa = null;
        ukazParcely(null);

        if (filtryNeplatne) {
            ukazHlasku('');
        } else if (!maFiltry) {
            ukazHlasku(t.priblizteMapu, true);
        } else if (celkemNalezeno !== null) {
            ukazHlasku(t.mocVysledku, true);
        }
        return;
    }

    if (!vsechny) {
        // Vrací západ,jih,východ,sever, to co čeká API
        filtry.set('bbox', mapa.getBounds().toBBoxString());
    }

    const adresa = adresaApi('parcely', filtry);
    if (adresa === nactenaAdresa) {
        return; // tyhle parcely už na mapě jsou
    }

    const cisloPozadavku = ++posledniPozadavek;

    try {
        const data = await nactiJson(adresa);

        // Když mezitím přišel novější požadavek, starou odpověď zahodíme
        if (cisloPozadavku !== posledniPozadavek) {
            return;
        }

        ukazParcely(data);
        nactenaAdresa = adresa;
        ukazHlasku(data.zkraceno ? t.zkraceno : '');
    } catch (chyba) {
        if (cisloPozadavku !== posledniPozadavek) {
            return;
        }
        console.error('Nepodařilo se načíst parcely:', chyba);
        nactenaAdresa = null;
        ukazParcely(null);
        ukazHlasku(chyba.proUzivatele ? '' : t.chybaParcel);
    }
}

// --- Seznam výsledků ---

let posledniHledani = 0;
let strana = 1;
let vybraneId = null;

function polozkaSeznamu(feature) {
    const p = feature.properties;
    const vzorek = prvek('span', { className: 'barva' });
    vzorek.style.background = barva(p.druh_pozemku);

    const tlacitko = prvek('button', { type: 'button', className: 'vysledek' },
        vzorek,
        prvek('span', {},
            prvek('strong', { textContent: cisloParcely(p) }), ` · ${vymera(p.vymera)}`,
            prvek('small', { textContent: t.popisParcely(p.druh_pozemku_nazev, p.ku_nazev) })));

    tlacitko.addEventListener('click', () => ukazNaMape(feature));

    const polozka = prvek('li', {}, tlacitko, tlacitkoOblibene(p, false));
    polozka.dataset.id = p.id;
    polozka.classList.toggle('vybrana', p.id === vybraneId);
    return polozka;
}

async function hledej(novaStrana = 1) {
    const cisloHledani = ++posledniHledani;
    const filtry = filtryProApi();
    const adresaExportu = adresaApi('export', filtry);

    filtry.set('razeni', razeni.value);
    filtry.set('strana', novaStrana);
    tlacitkoDalsi.disabled = true;

    try {
        const data = await nactiJson(adresaApi('hledat', filtry));

        if (cisloHledani !== posledniHledani) {
            return;
        }

        strana = novaStrana;
        celkemNalezeno = data.celkem;
        filtryNeplatne = false;

        const polozky = data.features.map(polozkaSeznamu);
        if (strana === 1) {
            seznam.replaceChildren(...polozky);
        } else {
            seznam.append(...polozky);
        }

        souhrn.classList.remove('chyba');
        souhrn.textContent = data.celkem
            ? t.souhrn(t.pocetParcel(data.celkem, formatCisla.format(data.celkem)), vymera(data.vymera_celkem))
            : ukazujeOblibene ? t.zadneOblibene : t.zadneVysledky;
        document.getElementById('export').href = adresaExportu;
        document.querySelector('.nastroje').hidden = data.celkem === 0;
        tlacitkoDalsi.hidden = !data.dalsi_strana;
        tlacitkoUkazatVse.hidden = filtryProApi().size === 0 || data.celkem > MAX_PARCEL_ODDALENE;
    } catch (chyba) {
        if (cisloHledani !== posledniHledani) {
            return;
        }
        console.error('Hledání se nepovedlo:', chyba);
        souhrn.classList.add('chyba');
        souhrn.textContent = chyba.proUzivatele ? chyba.message : t.chybaVysledku;

        // Když selže jen další stránka, už načtené výsledky zůstanou
        if (novaStrana === 1) {
            celkemNalezeno = null;
            filtryNeplatne = Boolean(chyba.proUzivatele);
            seznam.replaceChildren();
            document.querySelector('.nastroje').hidden = true;
            tlacitkoDalsi.hidden = true;
        }
    } finally {
        if (cisloHledani === posledniHledani) {
            tlacitkoDalsi.disabled = false;
        }
    }
}

// --- Výběr parcely ---

// Údaje o parcele jako dvojice [popisek, hodnota], stejné pro okénko i tisk
function udajeParcely(p) {
    return [
        [t.katastralniUzemi, p.ku_nazev],
        [t.typ, p.druh_cislovani === 1 ? t.stavebniParcela : t.pozemkovaParcela],
        [t.vymera, vymera(p.vymera)],
        [t.druh, p.druh_pozemku_nazev],
        [t.zemedelskaKultura, p.zemedelska_kultura ? t.ano : t.ne]
    ];
}

function odkazRuian(p) {
    return `https://vdp.cuzk.gov.cz/vdp/ruian/parcely/${p.id}`;
}

function obsahOkenka(feature) {
    const p = feature.properties;
    const tisk = prvek('button', { type: 'button', textContent: t.vytisknout });

    tisk.addEventListener('click', async () => {
        tisk.disabled = true;
        tisk.textContent = t.pripravujiTisk;
        try {
            await vytiskniParcelu(feature);
        } finally {
            tisk.disabled = false;
            tisk.textContent = t.vytisknout;
        }
    });

    return prvek('div', { className: 'okenko' },
        prvek('strong', { textContent: `${t.parcela} ${cisloParcely(p)}` }),
        ...udajeParcely(p).map(([popisek, hodnota]) => prvek('div', { textContent: `${popisek}: ${hodnota}` })),
        prvek('a', {
            href: odkazRuian(p),
            target: '_blank',
            rel: 'noopener',
            textContent: t.detailRuian
        }),
        prvek('br'),
        tlacitkoOblibene(p, true),
        prvek('br'),
        tisk);
}

function oznacVybranou(id) {
    vybraneId = id;
    seznam.querySelectorAll('li').forEach((polozka) => {
        polozka.classList.toggle('vybrana', Number(polozka.dataset.id) === id);
    });
}

// Okénko patří mapě, ne parcele. Jinak by zmizelo při každém novém načtení parcel.
function vyberParcelu(feature, misto) {
    const okenko = L.popup().setLatLng(misto).setContent(obsahOkenka(feature));

    okenko.on('remove', () => {
        // Zavření starého okénka nesmí zrušit výběr, který už patří nové parcele
        if (vybraneId === feature.properties.id) {
            vrstvaVyberu.clearLayers();
            oznacVybranou(null);
        }
    });

    mapa.closePopup();
    vrstvaVyberu.clearLayers();
    vrstvaVyberu.addData(feature);
    oznacVybranou(feature.properties.id);
    okenko.openOn(mapa);
    okenko.getElement().querySelector('.leaflet-popup-close-button').setAttribute('aria-label', t.zavrit);
}

function prepniPanel(otevrit) {
    panel.classList.toggle('otevreny', otevrit);
}

function ukazNaMape(feature) {
    prepniPanel(false);

    const vrstva = L.geoJSON(feature);
    mapa.fitBounds(vrstva.getBounds(), { maxZoom: 18, animate: false });

    // getCenter u polygonu funguje až na mapě
    vrstva.addTo(mapa);
    const misto = vrstva.getLayers()[0].getCenter();
    vrstva.remove();

    vyberParcelu(feature, misto);
}

// Přiblíží mapu tak, aby na ní byly všechny nalezené parcely
async function ukazVsechny() {
    const cisloHledani = posledniHledani;

    try {
        const data = await nactiJson(adresaApi('parcely', filtryProApi()));

        // Filtry se mezitím změnily, tohle už uživatel nechce
        if (cisloHledani !== posledniHledani || !data.features.length) {
            return;
        }
        prepniPanel(false);
        mapa.fitBounds(L.geoJSON(data).getBounds(), { maxZoom: 18, padding: [20, 20] });
    } catch (chyba) {
        console.error('Nepodařilo se zobrazit výsledky na mapě:', chyba);
        ukazHlasku(t.chybaParcel);
    }
}

// --- Tisk parcely ---

// Když se obrázky nenačtou do této doby, vytiskne se stránka bez nich
const CEKANI_NA_OBRAZKY = 10000;

// Malá mapa s obrysem parcely. Vrátí Promise, který se splní po načtení dlaždic.
function mapaProTisk(kam, dlazdice, feature) {
    const mapaTisku = L.map(kam, {
        zoomControl: false,
        attributionControl: false, // zdroje jsou napsané dole na stránce
        fadeAnimation: false,
        zoomAnimation: false
    });
    const obrys = L.geoJSON(feature, { style: { color: '#e00000', weight: 3, fill: false } });

    mapaTisku.fitBounds(obrys.getBounds(), { maxZoom: 20, padding: [30, 30], animate: false });
    obrys.addTo(mapaTisku);
    L.control.scale({ imperial: false }).addTo(mapaTisku);

    const nacteno = new Promise((hotovo) => {
        dlazdice.once('load', hotovo);
        setTimeout(hotovo, CEKANI_NA_OBRAZKY);
    });
    dlazdice.addTo(mapaTisku);

    return { mapaTisku, nacteno };
}

let tiskneSe = false;

async function vytiskniParcelu(feature) {
    if (tiskneSe) {
        return;
    }
    tiskneSe = true;

    const p = feature.properties;
    const nadpis = `${t.parcela} ${cisloParcely(p)}, ${p.ku_nazev}`;
    const mapaUlic = prvek('div', { className: 'tisk-mapa' });
    const snimek = prvek('div', { className: 'tisk-mapa' });

    const udaje = [...udajeParcely(p), [t.idParcely, p.id]].map(([popisek, hodnota]) =>
        prvek('tr', {}, prvek('th', { scope: 'row', textContent: popisek }), prvek('td', { textContent: hodnota })));

    // Stránka je mimo obrazovku, ne skrytá, protože Leaflet potřebuje znát velikost mapy
    const stranka = prvek('div', { id: 'tisk' },
        prvek('h1', { textContent: nadpis }),
        prvek('table', {}, prvek('tbody', {}, ...udaje)),
        prvek('h2', { textContent: t.leteckySnimek }), snimek,
        prvek('h2', { textContent: t.mapaNadpis }), mapaUlic,
        prvek('p', {}, t.zdrojeTisku, prvek('br'), odkazRuian(p), prvek('br'),
            t.vytisteno(new Date().toLocaleDateString(mistniFormat))));
    stranka.setAttribute('aria-hidden', 'true');
    document.body.append(stranka);

    const mapy = [
        // Dlaždice o úroveň podrobnější v poloviční velikosti, aby byl snímek na papíře ostrý
        mapaProTisk(snimek, L.tileLayer('https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}', {
            tileSize: 128,
            zoomOffset: 1,
            maxNativeZoom: 19,
            maxZoom: 20
        }), feature),
        mapaProTisk(mapaUlic, L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxNativeZoom: 19,
            maxZoom: 20
        }), feature)
    ];

    await Promise.all(mapy.map((m) => m.nacteno));

    // Název stránky prohlížeč nabídne jako jméno souboru při ukládání do PDF
    const puvodniNazev = document.title;
    document.title = nadpis;
    document.body.classList.add('tisk-parcely');

    window.addEventListener('afterprint', () => {
        document.body.classList.remove('tisk-parcely');
        document.title = puvodniNazev;
        mapy.forEach((m) => m.mapaTisku.remove());
        stranka.remove();
        tiskneSe = false;
    }, { once: true });

    window.print();
}

// --- Události ---

async function zmenaFiltru() {
    celkemNalezeno = null;
    filtryNeplatne = false;
    tlacitkoZrusit.disabled = filtryZFormulare().size === 0;
    ulozDoAdresy();

    // Seznam zjistí počet výsledků, podle něj se rozhodne, co ukázat na mapě
    await hledej();
    nactiParcely();
}

// Při psaní se chvíli počká, aby se neposílal požadavek po každém písmenu
let casovac;

formular.addEventListener('input', (udalost) => {
    clearTimeout(casovac);
    casovac = setTimeout(zmenaFiltru, udalost.target.matches('[type="search"], [type="number"]') ? 350 : 0);
});

formular.addEventListener('submit', (udalost) => {
    udalost.preventDefault();
    clearTimeout(casovac);
    zmenaFiltru();
});

// Událost reset přijde ještě před vymazáním polí, proto setTimeout
formular.addEventListener('reset', () => {
    clearTimeout(casovac);
    casovac = setTimeout(zmenaFiltru, 0);
});

razeni.addEventListener('change', () => {
    ulozDoAdresy();
    hledej();
});

tlacitkoDalsi.addEventListener('click', () => hledej(strana + 1));
tlacitkoUkazatVse.addEventListener('click', ukazVsechny);
tlacitkoPriblizit.addEventListener('click', () => mapa.setZoom(MIN_ZOOM));
document.getElementById('otevrit-panel').addEventListener('click', () => prepniPanel(true));
document.getElementById('zavrit-panel').addEventListener('click', () => prepniPanel(false));

tlacitkoSeznamOblibenych.addEventListener('click', () => {
    clearTimeout(casovac);
    prepniSeznamOblibenych(!ukazujeOblibene);
    zmenaFiltru();
});
document.getElementById('zpet-na-filtry').addEventListener('click', () => {
    prepniSeznamOblibenych(false);
    zmenaFiltru();
    tlacitkoSeznamOblibenych.focus();
});

// Tlačítko nabízí druhý jazyk. Stránka se načte znovu, filtry a poloha zůstanou díky adrese.
const druhyJazyk = jazyk === 'cs' ? 'en' : 'cs';
const tlacitkoJazyk = document.getElementById('jazyk');
tlacitkoJazyk.textContent = druhyJazyk === 'en' ? 'English' : 'Česky';
tlacitkoJazyk.lang = druhyJazyk;

tlacitkoJazyk.addEventListener('click', () => {
    try {
        localStorage.setItem(KLIC_JAZYKA, druhyJazyk);
    } catch (chyba) {
        console.error('Jazyk se nepodařilo uložit:', chyba);
    }

    ulozDoAdresy();
    const stav = new URLSearchParams(location.hash.slice(1));
    stav.set('lang', druhyJazyk);
    history.replaceState(null, '', `#${stav}`);
    location.reload();
});

// --- Start ---

async function start() {
    obnovOblibene();

    try {
        const ciselniky = await nactiJson(adresaApi('ciselniky'));

        pridejVolby('druhy', 'druh', ciselniky.druhy_pozemku, true);
        pridejVolby('uzemi', 'ku', ciselniky.katastralni_uzemi, false);

        const zemedelske = ciselniky.druhy_pozemku.filter((d) => d.zemedelska_kultura).map((d) => String(d.kod));
        document.getElementById('jen-zemedelske').addEventListener('click', () => {
            formular.querySelectorAll('input[name="druh"]').forEach((pole) => {
                pole.checked = zemedelske.includes(pole.value);
            });
            zmenaFiltru();
        });
    } catch (chyba) {
        // Mapa a hledání podle čísla fungují i bez číselníků
        console.error('Nepodařilo se načíst číselníky:', chyba);
    }

    vyplnFormular(zAdresy);
    prepniSeznamOblibenych(zAdresy.get('seznam') === 'oblibene');
    if ([...razeni.options].some((volba) => volba.value === zAdresy.get('razeni'))) {
        razeni.value = zAdresy.get('razeni');
    }

    // Načíst parcely po každém posunu nebo zoomu mapy a jednou hned na začátku
    mapa.on('moveend', () => {
        ulozDoAdresy();
        nactiParcely();
    });
    zmenaFiltru();
}

start();

// Mapa vycentrovaná na Jičín

const mapa = L.map('mapa').setView([50.4372, 15.3517], 16);

// Podkladová mapa OpenStreetMap
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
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

function styl(feature) {
    return {
        color: '#333',
        weight: 1,
        fillColor: barvy[feature.properties.druh_pozemku] || '#999999',
        fillOpacity: 0.5
    };
}

// Aby po kliknutí na parcelu se ukazalo okno s informacemi
function popup(feature, vrstva) {
    const p = feature.properties;
    const cislo = p.pododdeleni ? `${p.kmenove_cislo}/${p.pododdeleni}` : p.kmenove_cislo;

    const predpona = p.druh_cislovani === 1 ? 'st. ' : '';
    const typ = p.druh_cislovani === 1 ? 'Stavební parcela' : 'Pozemková parcela';

    vrstva.bindPopup(`
        <strong>Parcela ${predpona}${cislo}</strong><br>
        Typ: ${typ}<br>
        Výměra: ${p.vymera} m²<br>
        Druh: ${p.druh_pozemku_nazev}<br>
        Zemědělská kultura: ${p.zemedelska_kultura ? 'Ano' : 'Ne'}
    `);
}

// Vrstva pro parcely (zatím prázdná)
const vrstvaParcel = L.geoJSON(null, {
    style: styl,
    onEachFeature: popup
}).addTo(mapa);

// Při malém přiblížení by bylo parcel moc, proto se nenačítají
const MIN_ZOOM = 15;
// Hlaška
const hlaska = document.getElementById('hlaska');

document.getElementById('priblizit').addEventListener('click', () => {
    mapa.setZoom(MIN_ZOOM);
});

let posledniPozadavek = 0;

async function nactiParcely() {
    if (mapa.getZoom() < MIN_ZOOM) {
        vrstvaParcel.clearLayers();
         hlaska.style.display = 'block';
        return;
    } else {

        hlaska.style.display = 'none';
    }



    // Vrací západ,jih,východ,sever, to co čeká API
    const bbox = mapa.getBounds().toBBoxString();
    const cisloPozadavku = ++posledniPozadavek;

    try {
        const odpoved = await fetch(`api/parcely.php?bbox=${bbox}`);
        if (!odpoved.ok) {
            throw new Error(`HTTP ${odpoved.status}`);
        }
        const data = await odpoved.json();

        // Když mezitím přišel novější požadavek, starou odpověď zahodíme
        if (cisloPozadavku !== posledniPozadavek) {
            return;
        }

        vrstvaParcel.clearLayers();
        vrstvaParcel.addData(data);
    } catch (chyba) {
        console.error('Nepodařilo se načíst parcely:', chyba);
    }
}

// Načíst parcely po každém posunu nebo zoomu mapy a jednou hned na začátku
mapa.on('moveend', nactiParcely);
nactiParcely();
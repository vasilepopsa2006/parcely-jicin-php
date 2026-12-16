// Texty stránky v obou jazycích. Nový text je potřeba přidat do obou.
const TEXTY = {
    cs: {
        titulek: 'Parcely Jičín',
        zobrazitMapu: 'Zobrazit mapu',
        cisloParcely: 'Číslo parcely',
        cisloPriklad: 'např. 1854/42 nebo st. 55',
        vymeraPole: 'Výměra (m²)',
        od: 'od',
        do: 'do',
        vymeraOd: 'Výměra od',
        vymeraDo: 'Výměra do',
        typParcely: 'Typ parcely',
        typVsechny: 'Všechny',
        typStavebni: 'Stavební',
        typPozemkove: 'Pozemkové',
        druhPozemku: 'Druh pozemku',
        vybratZemedelske: 'Vybrat zemědělské',
        katastralniUzemi: 'Katastrální území',
        jenOblibene: 'Jen oblíbené',
        oblibeneParcely: 'Oblíbené parcely',
        zpetNaFiltry: 'Zpět na filtry',
        zadneOblibene: 'Zatím nemáte žádné oblíbené. Přidáte je hvězdičkou u parcely.',
        zrusitFiltry: 'Zrušit filtry',
        nacitam: 'Načítám…',
        razeni: 'Řazení',
        podleCisla: 'Podle čísla',
        odNejvetsi: 'Od největší',
        odNejmensi: 'Od nejmenší',
        ukazatNaMape: 'Ukázat na mapě',
        stahnoutCsv: 'Stáhnout CSV',
        nacistDalsi: 'Načíst další',
        filtryAHledani: 'Filtry a hledání',
        priblizit: 'Přiblížit',
        priblizitMapu: 'Přiblížit mapu',
        oddalitMapu: 'Oddálit mapu',
        zavrit: 'Zavřít',

        parcelyZdroj: 'parcely',
        pridatOblibene: 'Přidat do oblíbených',
        odebratOblibene: 'Odebrat z oblíbených',
        maxOblibenych: (pocet) => `Oblíbených může být nejvýše ${pocet}.`,
        priblizteMapu: 'Pro zobrazení parcel přibližte mapu',
        mocVysledku: 'Výsledků je moc, přibližte mapu nebo zpřesněte filtry',
        zkraceno: 'Nezobrazují se všechny parcely, přibližte mapu',
        chybaParcel: 'Parcely se nepodařilo načíst',
        chybaVysledku: 'Výsledky se nepodařilo načíst, zkuste to znovu',
        zadneVysledky: 'Filtrům neodpovídá žádná parcela',
        // 1 parcela, 2 parcely, 5 parcel
        pocetParcel: (pocet, text) => `${text} ${pocet === 1 ? 'parcela' : pocet >= 2 && pocet <= 4 ? 'parcely' : 'parcel'}`,
        souhrn: (pocet, vymera) => `${pocet}, celkem ${vymera}`,
        popisParcely: (druh, uzemi) => `${druh}, k. ú. ${uzemi}`,

        parcela: 'Parcela',
        typ: 'Typ',
        stavebniParcela: 'Stavební parcela',
        pozemkovaParcela: 'Pozemková parcela',
        vymera: 'Výměra',
        druh: 'Druh',
        zemedelskaKultura: 'Zemědělská kultura',
        ano: 'Ano',
        ne: 'Ne',
        detailRuian: 'Detail v RÚIAN',

        vytisknout: 'Vytisknout',
        pripravujiTisk: 'Připravuji tisk…',
        idParcely: 'ID parcely v RÚIAN',
        mapaNadpis: 'Mapa',
        leteckySnimek: 'Letecký snímek',
        zdrojeTisku: 'Parcely a letecký snímek © ČÚZK (CC BY 4.0), mapa © přispěvatelé OpenStreetMap',
        vytisteno: (datum) => `Vytištěno ${datum}`
    },
    en: {
        titulek: 'Jičín land parcels',
        zobrazitMapu: 'Show map',
        cisloParcely: 'Parcel number',
        cisloPriklad: 'e.g. 1854/42 or st. 55',
        vymeraPole: 'Area (m²)',
        od: 'min',
        do: 'max',
        vymeraOd: 'Minimum area',
        vymeraDo: 'Maximum area',
        typParcely: 'Parcel type',
        typVsechny: 'All',
        typStavebni: 'Building (st.)',
        typPozemkove: 'Land',
        druhPozemku: 'Land type',
        vybratZemedelske: 'Select agricultural',
        katastralniUzemi: 'Cadastral area',
        jenOblibene: 'Favourites only',
        oblibeneParcely: 'Favourite parcels',
        zpetNaFiltry: 'Back to filters',
        zadneOblibene: 'You have no favourites yet. Add one with the star next to a parcel.',
        zrusitFiltry: 'Clear filters',
        nacitam: 'Loading…',
        razeni: 'Sort by',
        podleCisla: 'By number',
        odNejvetsi: 'Largest first',
        odNejmensi: 'Smallest first',
        ukazatNaMape: 'Show on map',
        stahnoutCsv: 'Download CSV',
        nacistDalsi: 'Load more',
        filtryAHledani: 'Filters and search',
        priblizit: 'Zoom in',
        priblizitMapu: 'Zoom in',
        oddalitMapu: 'Zoom out',
        zavrit: 'Close',

        parcelyZdroj: 'parcels',
        pridatOblibene: 'Add to favourites',
        odebratOblibene: 'Remove from favourites',
        maxOblibenych: (pocet) => `You can have at most ${pocet} favourites.`,
        priblizteMapu: 'Zoom in to see parcels',
        mocVysledku: 'Too many results, zoom in or narrow the filters',
        zkraceno: 'Not all parcels are shown, zoom in',
        chybaParcel: 'Could not load parcels',
        chybaVysledku: 'Could not load results, please try again',
        zadneVysledky: 'No parcels match the filters',
        pocetParcel: (pocet, text) => `${text} ${pocet === 1 ? 'parcel' : 'parcels'}`,
        souhrn: (pocet, vymera) => `${pocet}, ${vymera} in total`,
        popisParcely: (druh, uzemi) => `${druh}, ${uzemi}`,

        parcela: 'Parcel',
        typ: 'Type',
        stavebniParcela: 'Building parcel',
        pozemkovaParcela: 'Land parcel',
        vymera: 'Area',
        druh: 'Land type',
        zemedelskaKultura: 'Agricultural land',
        ano: 'Yes',
        ne: 'No',
        detailRuian: 'Details in RÚIAN (in Czech)',

        vytisknout: 'Print',
        pripravujiTisk: 'Preparing to print…',
        idParcely: 'Parcel ID in RÚIAN',
        mapaNadpis: 'Map',
        leteckySnimek: 'Aerial photo',
        zdrojeTisku: 'Parcels and aerial photo © ČÚZK (CC BY 4.0), map © OpenStreetMap contributors',
        vytisteno: (datum) => `Printed ${datum}`
    }
};

const KLIC_JAZYKA = 'jazyk';

// Přednost má jazyk z odkazu, pak dřívější volba uživatele a nakonec jazyk prohlížeče
function zjistiJazyk() {
    const zOdkazu = new URLSearchParams(location.hash.slice(1)).get('lang');
    let ulozeny = null;
    try {
        ulozeny = localStorage.getItem(KLIC_JAZYKA);
    } catch {
        // Úložiště může být v prohlížeči zakázané
    }
    const prohlizece = /^(cs|sk)/i.test(navigator.language) ? 'cs' : 'en';

    return [zOdkazu, ulozeny, prohlizece].find((kod) => Object.hasOwn(TEXTY, kod ?? ''));
}

const jazyk = zjistiJazyk();
const t = TEXTY[jazyk];

// Přeloží prvky v HTML: data-text je obsah, data-placeholder a data-popisek jsou atributy
function prelozStranku() {
    document.documentElement.lang = jazyk;
    document.title = t.titulek;

    document.querySelectorAll('[data-text]').forEach((prvek) => {
        prvek.textContent = t[prvek.dataset.text];
    });
    document.querySelectorAll('[data-placeholder]').forEach((prvek) => {
        prvek.placeholder = t[prvek.dataset.placeholder];
    });
    document.querySelectorAll('[data-popisek]').forEach((prvek) => {
        prvek.setAttribute('aria-label', t[prvek.dataset.popisek]);
    });
}

prelozStranku();

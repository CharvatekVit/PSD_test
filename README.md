# PSD Test – Elektroinstalace

Moderní, rychlá, mobile-first statická webová aplikace pro učení a zkoušení k předmětu **PSD (elektroinstalace)**.

**Živá aplikace (GitHub Pages):** [https://charvatekvit.github.io/PSD_test/](https://charvatekvit.github.io/PSD_test/)

## Funkce
- **Procvičování (Trénink):** filtrování podle kategorií, neprocvičených, chybných a uložených záložek; náhodné míchání otázek i odpovědí; okamžitá zpětná vazba se vzorci, poznámkami a štítky *Opraveno oproti původnímu testu* / *Sporný klíč*; klávesové zkratky `1–9` a `Enter` / `Mezerník`.
- **Zkouškový test (Simulace):** nastavitelný počet otázek (`15 / 25 / 40`), časomíra (`20 / 30 min`), hranice úspěšnosti (`50 % / 60 %`), rozbor chyb a tlačítko *Procvičit jen chyby z tohoto testu*.
- **Chytré opakování & Statistiky:** ukládání pokroku do `localStorage` pod prefixem `psd_test_`, dashboard s úspěšností po kategoriích, export a import progresu do JSON souboru a reset statistik.
- **Prohlížeč & Tahák:** okamžité fulltextové vyhledávání bez ohledu na diakritiku.
- **Vypínače & Sítě (SVG):** čisté inline SVG schématické značky dle ČSN (řazení spínačů `č. 1`, `č. 2`, `č. 3`, `č. 5`, `č. 6`, `č. 6+6`, `č. 7` a rozvodné sítě `TN-C`, `TN-S`, `TN-C-S`) + interaktivní mini-kvíz *Poznej značku*. U otázky `#150` se automaticky zobrazuje SVG značka trojpólového vypínače (`č. 3`).
- **PWA & Tmavý/Světlý režim:** tmavý režim jako výchozí s přepínačem na světlý režim, podpora přidání na plochu telefonu (`manifest.json`).

## Aktualizace otázek (`data.txt` → `data/questions.json`)

Zdrojový soubor `data.txt` zůstává v repozitáři jako archivní zdroj dat. Pokud v budoucnu upravíš otázky v `data.txt`, znovu vygeneruj `data/questions.json` spuštěním konverzního skriptu:

```bash
python3 scripts/build_questions.py
```

Skript:
1. Zparsuje `data.txt` (vynechá `#64`, označí `#105` a `#143` jako `archived: true`, vyřeší duplicitní číslování `178`/`179` i 3 nečíslované otázky na konci).
2. Opraví OCR překlepy a vyčistí poznámky se zachováním vzorců a pomůcek.
3. Aplikuje povinné opravy klíčů u otázek `16, 28, 46, 53, 56, 63, 80, 81, 141, 158, 162` a označí sporné klíče u `20` a `36`.
4. Validuje integritu dat a uloží výstup do `data/questions.json`.

## Lokální spuštění

Aplikace je čistě statická (HTML, CSS, modulární ES6 JS). Pro lokální testování stačí jakýkoliv statický HTTP server:

```bash
python3 -m http.server 8000
```

Poté otevři `http://localhost:8000/`.
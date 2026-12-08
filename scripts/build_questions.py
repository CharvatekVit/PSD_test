#!/usr/bin/env python3
"""
Convert data.txt into clean, structured data/questions.json for the PSD Test web app.

Usage:
    python3 scripts/build_questions.py
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
INPUT_PATH = ROOT_DIR / "data.txt"
OUTPUT_PATH = ROOT_DIR / "data" / "questions.json"

CATEGORIES = [
    "KNX & Chytré instalace",
    "Ochrany, sítě TN & jištění",
    "Bleskosvody & přepětí",
    "Osvětlení & výpočty",
    "Vypínače & domovní rozvody",
    "EPS, EZS & slaboproud",
    "Dokumentace, legislativa & CAD",
]

QUESTION_END_MARKER = ":0.0:0.0:0.1"

# Ordered OCR & typo corrections applied to question and option text
OCR_REPLACEMENTS: list[tuple[str, str]] = [
    # Prompt-specified OCR fixes
    ("madmum", "maximum"),
    ("vanabilních", "variabilních"),
    ("hvězdifcová", "hvězdicová"),
    ("eklektrické", "elektrické"),
    ("LSP 1", "LPS I"),
    ("přepíač", "přepínač"),
    ("Atmosféra přepětí", "Atmosférické přepětí"),
    (" tze ", " lze "),
    ("řidičích", "řídicích"),
    # Additional clear OCR / typography fixes in data.txt
    ("epřípojky", "el. přípojky"),
    ("Neexistuje Žádné", "Neexistuje žádné"),
    ("infomačnímu", "informačnímu"),
    ("patři se", "patří se"),
    ("Existuji dva", "Existují dva"),
    ("ktery řeší", "který řeší"),
    ("zařízeni nadproudové", "zařízení nadproudové"),
    ("dává povel k vypnuti", "dává povel k vypnutí"),
    ("Dává povel k vypnuti", "Dává povel k vypnutí"),
    ("doba vypnuti", "doba vypnutí"),
    ("poskytuji informace", "poskytují informace"),
    ("Jak Souvisí", "Jak souvisí"),
    ("hlavní část bleskosvodu", "hlavní části bleskosvodu"),
    ("systémových elektroinstalaci", "systémových elektroinstalací"),
    ("při použiti", "při použití"),
    ("v topologií", "v topologii"),
    ("v terminologií", "v terminologii"),
    ("řídící modulu", "řídicí modul"),
    ("řídících systémů", "řídicích systémů"),
    ("následovní typy", "následující typy"),
    ("Koupelnách muže být", "V koupelnách může být"),
    ("použit v sít TN-C", "použít v síti TN-C"),
    ("lnels Manager", "Inels Manager"),
    ("Světelné vývody", "světelné vývody"),
    ("Všeobecnou kategorií", "Všeobecnou kategorii"),
    ("Přistroj, který", "Přístroj, který"),
    ("kombinovaný přistroj", "kombinovaný přístroj"),
    ("připojit vice zásuvek", "připojit více zásuvek"),
    ("zbytých částí", "zbylých částí"),
    ("v inteligentní elektroinstalace", "v inteligentní elektroinstalaci"),
    ("Převážně přímá", "Převážně přímé"),
    ("ElProCAD Je graficko", "ElProCAD je graficko"),
    ("vnější Vlivy", "vnější vlivy"),
    ("poolling", "polling"),
    ("Účastníků", "účastníků"),
    ("dvěmi číslicemi", "dvěma číslicemi"),
    ("jakéhokoliv hledisky", "jakéhokoliv hlediska"),
    ("Uzemní řízení", "Územní řízení"),
    ("s Investorem", "s investorem"),
    ("0.6 kW.Napětí", "0,6 kW. Napětí"),
    ("1.7 KW", "1,7 kW"),
    ("6,9 a účiník", "6,9 A a účiník"),
    ("Sběrnicová. hvězdicová", "Sběrnicová, hvězdicová"),
    ("rychlost působení. výběrová", "rychlost působení, výběrová"),
    ("provozní teplotu. mechanickou", "provozní teplotu, mechanickou"),
    ("snímače. spínače", "snímače, spínače"),
    ("Ano. pokud", "Ano, pokud"),
    ("Výpočet rezistence", "Výpočet rezistance"),
    (
        "do dolního podprostoru příjme nad 80%, převážně příjme 60-80%, smíšené 40-60%, prevážně nepřijme 20-40%, nepřijme do 20%",
        "do dolního poloprostoru přímé nad 80 %, převážně přímé 60–80 %, smíšené 40–60 %, převážně nepřímé 20–40 %, nepřímé do 20 %",
    ),
    ("obslužní panel", "obslužný panel"),
    ("Přehledové schémata", "Přehledová schémata"),
    ("Svorkové schémata", "Svorková schémata"),
    ("jejiž první část", "jejíž první část"),
    ("složitějších instalaci", "složitějších instalací"),
    ("složitější instalaci", "složitější instalací"),
]

# Curated clean notes for specific questions where raw notes contain useful formulas/explanations
# (stripped of chatGPT / casio / Sichr / Diskord / TODO / XD junk)
CURATED_NOTES: dict[str, str] = {
    "q1": "Vzorec: E = Σ Eᵢ (intenzity osvětlení od jednotlivých zdrojů se sčítají).",
    "q11": "Př.: AA1 → 1. písmeno = kategorie vnějšího vlivu, 2. písmeno = povaha vlivu, číslice = třída vnějšího vlivu.",
    "q15": "Centralizovaný systém má centrální řídicí jednotku, decentralizovaný ji nemá – inteligenci nesou jednotlivé prvky.",
    "q19": "Př.: AA1 → 1. písmeno = kategorie vnějšího vlivu, 2. písmeno = povaha vlivu, číslice = třída vnějšího vlivu.",
    "q31": "Nadproudové relé vypíná nepřímo prostřednictvím stykače; před něj je nutné předřadit pojistku.",
    "q36": "",
    "q37": "Joulovo teplo: W = U · I · t = R · I² · t.",
    "q38": "Ampérova síla mezi dvěma rovnoběžnými vodiči je nepřímo úměrná jejich vzájemné vzdálenosti (F ∝ I₁ · I₂ / d).",
    "q47": "",
    "q48": "",
    "q51": "",
    "q54": "",
    "q60": "Na ústní zkoušce vyžadovány všechny 3 stupně (T1, T2, T3) pro ochranu elektroniky (PC, TV).",
    "q66": "Minimálně 2 svody (1 hlavní a 1 doplňkový/obvodový).",
    "q67": "Stačí 2 žíly (kroucený pár – napájení i datové telegramy jdou po jedné dvoulince).",
    "q68": "",
    "q72": "INELS je vhodný pro rodinné domy, byty, kanceláře, školy a menší budovy.",
    "q74": "Křížový přepínač č. 7 se používá pro ovládání ze 3 a více míst (vkládá se mezi dva přepínače č. 6).",
    "q76": "",
    "q82": "",
    "q85": "UGR = Unified Glare Rating (sjednocený činitel oslnění).",
    "q89": "SELPO-OCEP – program pro rozpočty a kalkulace elektroinstalací.",
    "q90": "ETS = Engineering Tool Software.",
    "q93": "Př.: AA1 → 1. písmeno = kategorie vnějšího vlivu, 2. písmeno = povaha vlivu, číslice = třída vnějšího vlivu.",
    "q97": "Kroucení zlepšuje odolnost proti rušení, ale uzavřený kruh způsobuje odrazy signálu a prudkou degradaci přenosu.",
    "q104": "Případně také iNELS CAD.",
    "q105": "Archivovaná (zakomentovaná) otázka z původních podkladů.",
    "q106": "",
    "q108": "Aktory = akční členy (relé, spínače, stmívače, spínací moduly).",
    "q114": "",
    "q115": "Tablo obsluhy EZS se umisťuje do vstupní haly nebo na chodbu u vstupu.",
    "q123": "1 linie v systému KNX = maximálně 64 účastníků (přístrojů).",
    "q125": "",
    "q127": "Př.: AA1 → 1. písmeno = kategorie vnějšího vlivu, 2. písmeno = povaha vlivu, číslice = třída vnějšího vlivu.",
    "q131": "Vzorec: R = ρ · l / S = 0,0178 · 40,7 / 4 ≈ 0,181 Ω.",
    "q132": "Vzorec: R = ρ · l / S = 0,0178 · 25,2 / 4 ≈ 0,112 Ω.",
    "q133": "Vzorec: R = ρ · l / S = 0,0178 · 16,0 / 4 = 0,0712 Ω.",
    "q134": "Vzorec (1f): ΔU = Z · I = Z · P / U = 0,2 · 600 / 230 ≈ 0,521 V.",
    "q135": "Vzorec (1f): ΔU = Z · I = Z · P / U = 0,2 · 1700 / 230 ≈ 1,478 V.",
    "q136": "Pozor na 3f soustavu! Vzorec: ΔU = Z · P / (U · cos φ) = 0,2 · 1100 / (400 · 0,8) = 0,688 V.",
    "q137": "Pozor na 3f soustavu! Vzorec: ΔU = Z · P / (U · cos φ) = 0,2 · 2000 / (400 · 0,8) = 1,25 V.",
    "q143": "Archivovaná (zakomentovaná) otázka z původních podkladů (původní poznámka: proč ne 5A).",
    "q148": "555 nm odpovídá žlutozelené barvě – maximum citlivosti lidského oka za denního vidění.",
    "q149": "Ochranný prvek bezprostředně nad místem poruchy (nejblíže k poruše).",
    "q151": "Vzorec: P = U · I · cos φ = 230 · 6,9 · 0,58 ≈ 920 W.",
    "q152": "Standardní jištění 1f zásuvkového obvodu (Cu 2,5 mm²) je 16 A.",
    "q156": "U/FTP: U = nestíněný plášť (Unshielded), FTP = jednotlivé páry stíněné fólií (Foiled Twisted Pair).",
    "q159": "",
    "q161": "Na jeden jednofázový zásuvkový obvod (16 A) se zapojuje max. 10 zásuvek (dvojzásuvka se počítá jako 1).",
    "q167": "",
    "q178": "Síť TN má jeden bod (zpravidla uzel zdroje) bezprostředně uzemněn a neživé části zařízení jsou spojeny s tímto bodem.",
    "q178_2": "Tip ke zkoušce: nauč se nakreslit schémata všech sítí (TN-C, TN-S, TN-C-S) – viz sekce Vypínače & Sítě.",
    "q_lemp": "Zdroje LEMP: přímý úder blesku, úder do rozvodů nn/vn/vvn nebo telekomunikačního vedení, nepřímý úder (blízký/vzdálený), výboj mezi mraky.",
    "q_semp": "Zdroje SEMP: spínací přepětí v sítích nn, vn a vvn, přepětí vzniklé vzájemným působením mezi systémy.",
}

# Explicit category mapping for every question ID so every single question is 100% accurately placed
CATEGORY_MAP: dict[str, str] = {
    # 1. KNX & Chytré instalace
    **{
        qid: "KNX & Chytré instalace"
        for qid in [
            "q4", "q7", "q12", "q13", "q14", "q15", "q22", "q24", "q27", "q28",
            "q29", "q33", "q35", "q44", "q48", "q52", "q53", "q56", "q58", "q59",
            "q62", "q63", "q65", "q67", "q72", "q82", "q90", "q95", "q103", "q104",
            "q105", "q106", "q108", "q111", "q112", "q114", "q116", "q118", "q119",
            "q121", "q123",
        ]
    },
    # 2. Ochrany, sítě TN & jištění
    **{
        qid: "Ochrany, sítě TN & jištění"
        for qid in [
            "q10", "q16", "q20", "q31", "q46", "q50", "q51", "q57", "q61", "q68",
            "q71", "q73", "q77", "q79", "q81", "q84", "q91", "q92", "q102", "q124",
            "q149", "q152", "q155", "q157", "q158", "q163", "q164", "q165",
            "q178", "q179", "q178_2",
        ]
    },
    # 3. Bleskosvody & přepětí
    **{
        qid: "Bleskosvody & přepětí"
        for qid in [
            "q43", "q47", "q55", "q60", "q66", "q80", "q144", "q172",
            "q179_2", "q180", "q181", "q182", "q_lemp", "q_semp",
        ]
    },
    # 4. Osvětlení & výpočty
    **{
        qid: "Osvětlení & výpočty"
        for qid in [
            "q1", "q8", "q30", "q32", "q36", "q37", "q38", "q75", "q85", "q94",
            "q110", "q126", "q131", "q132", "q133", "q134", "q135", "q136", "q137",
            "q141", "q148", "q151", "q168", "q170",
        ]
    },
    # 5. Vypínače & domovní rozvody
    **{
        qid: "Vypínače & domovní rozvody"
        for qid in [
            "q39", "q40", "q41", "q42", "q54", "q69", "q70", "q74", "q83", "q86",
            "q96", "q98", "q99", "q109", "q120", "q130", "q143", "q150", "q159",
            "q161", "q169", "q171",
        ]
    },
    # 6. EPS, EZS & slaboproud
    **{
        qid: "EPS, EZS & slaboproud"
        for qid in [
            "q2", "q3", "q9", "q18", "q21", "q76", "q97", "q100", "q101", "q107",
            "q115", "q122", "q125", "q139", "q140", "q154", "q156", "q173", "q_cat6",
        ]
    },
    # 7. Dokumentace, legislativa & CAD
    **{
        qid: "Dokumentace, legislativa & CAD"
        for qid in [
            "q5", "q6", "q11", "q17", "q19", "q23", "q25", "q26", "q34", "q45",
            "q78", "q87", "q88", "q89", "q93", "q113", "q117", "q127", "q128",
            "q129", "q138", "q162", "q167", "q174", "q175", "q176", "q177",
        ]
    },
}


def clean_text(text: str) -> str:
    """Apply OCR typo fixes and normalize spacing."""
    s = text.strip()
    for wrong, right in OCR_REPLACEMENTS:
        s = s.replace(wrong, right)
    # Collapse accidental double spaces
    s = re.sub(r"\s{2,}", " ", s)
    return s.strip()


def clean_fallback_note(raw_notes: list[str]) -> str:
    """Fallback cleaner for any newly added notes in future edits of data.txt."""
    junk_patterns = [
        r"(?i)chat\s*gpt\s*(approved|fail|\d+\+?\s*xd)?",
        r"(?i)casio\s*approved",
        r"(?i)sichr\s*approved",
        r"(?i)vut\s*paragraf\s*approved",
        r"(?i)diskord\s*approved",
        r"(?i)\bp\s+approved\b",
        r"(?i)učitel(\s+na\s+ústní)?\s*approved(\s*xd)?",
        r"(?i)^zkontrolovano$",
        r"(?i)^není potřeba vědět$",
        r"(?i)\btodo\b",
        r"(?i)\bxd\b",
        r"(?i)^lol,.*",
    ]
    cleaned: list[str] = []
    for line in raw_notes:
        s = line.lstrip("-").strip()
        for pat in junk_patterns:
            s = re.sub(pat, "", s).strip(" ,;+-")
        if s:
            cleaned.append(clean_text(s))
    return " ".join(cleaned)


def infer_category(question: str, options: list[str]) -> str:
    """Fallback heuristic categorizer if new questions are added to data.txt later."""
    blob = (question + " " + " ".join(options)).lower()
    if any(k in blob for k in ["knx", "eib", "inels", "ego-n", "egon", "bacnet", "sběrnic", "aktor", "senzor", "telegram", "inteligentní elektroinstal"]):
        return "KNX & Chytré instalace"
    if any(k in blob for k in ["lps", "blesk", "spd", "přepět", "svod", "lemp", "semp", "valící se koule", "jímač"]):
        return "Bleskosvody & přepětí"
    if any(k in blob for k in ["elprocad", "ocep", "verox", "dph", "kalkulac", "technická zpráva", "vnější vliv", "stavební povolení", "výkaz výměr", "dokumentac", "modul el"]):
        return "Dokumentace, legislativa & CAD"
    if any(k in blob for k in ["eps", "ezs", "požár", "ktpo", "oppo", "u/ftp", "cat6", "utp", "lan", "televize", "koaxiál", "počítačových sítí", "dvoulince"]):
        return "EPS, EZS & slaboproud"
    if any(k in blob for k in ["tn-c", "tn-s", "chránič", "jistič", "pojistk", "selv", "selektivit", "pe a pen", "pen ", "ochranný vodič", "nadproudové", "dimenzování", "doba vypnutí"]):
        return "Ochrany, sítě TN & jištění"
    if any(k in blob for k in ["svítidl", "světeln", "ugr", "osvětlen", "rezistanc", "úbytek napětí", "vlnová délka", "výkon", "ztráty", "efektivní hodnota", "teplo ve vodiči", "síla mezi dvěma"]):
        return "Osvětlení & výpočty"
    return "Vypínače & domovní rozvody"


def assign_id(orig_num: int | None, text: str, seen_nums: dict[int, int], unnumbered_idx: int) -> tuple[str, int]:
    """Generate a stable, unique ID even for duplicate numbers and unnumbered items."""
    if orig_num is not None:
        count = seen_nums.get(orig_num, 0) + 1
        seen_nums[orig_num] = count
        if count == 1:
            return f"q{orig_num}", unnumbered_idx
        return f"q{orig_num}_{count}", unnumbered_idx

    lower = text.lower()
    if "lemp" in lower:
        return "q_lemp", unnumbered_idx
    if "semp" in lower:
        return "q_semp", unnumbered_idx
    if "cat6" in lower:
        return "q_cat6", unnumbered_idx
    unnumbered_idx += 1
    return f"q_extra_{unnumbered_idx}", unnumbered_idx


def apply_mandatory_fixes(q: dict[str, Any]) -> None:
    """Apply the 11 mandatory answer key fixes and 2 disputed-key warnings."""
    qid = q["id"]

    if qid == "q16":
        q["correctIndex"] = 0
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: správná je 1. možnost, protože jako jediná obsahuje všech 6 základních "
            "kritérií dimenzování včetně „správné funkce ochrany“ (bez nesmyslné „barvy izolace“)."
        )

    elif qid == "q28":
        idx = next(i for i, o in enumerate(q["options"]) if "logická 0" in o.lower())
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: v systému KNX TP1 představuje impulz (pokles napětí) logickou 0, "
            "zatímco klidový stav odpovídá logické 1."
        )

    elif qid == "q46":
        idx = next(i for i, o in enumerate(q["options"]) if "30 °c" in o.lower())
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: pro kabely uložené ve vzduchu je referenční teplota 30 °C "
            "(20 °C platí pro uložení v zemi)."
        )

    elif qid == "q53":
        idx = next(i for i, o in enumerate(q["options"]) if o.strip() == "15")
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: ověřeno ze zkoušky – v topologii KNX může být maximálně 15 oddílů (oblastí)."
        )

    elif qid == "q56":
        if not any("21–29" in o or "21-29" in o for o in q["options"]):
            q["options"].append("21–29 V")
        idx = next(i for i, o in enumerate(q["options"]) if "21–29" in o or "21-29" in o)
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: přidána možnost 21–29 V jako jediná správná "
            "(na zkoušce je správně rozsah 21–29 V DC, nikoli pouze 24 V)."
        )

    elif qid == "q63":
        idx = next(
            i for i, o in enumerate(q["options"])
            if "rozdělování telegramů do jednotlivých oddílů" in o.lower()
        )
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: výběrová (filtrační) tabulka v liniových a oblastních spojkách "
            "slouží k rozdělování telegramů do jednotlivých oddílů a linií."
        )

    elif qid == "q80":
        idx = next(i for i, o in enumerate(q["options"]) if o.strip().lower() == "ne")
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: samostatná přepěťová ochrana T3 (D) bez předřazených stupňů T1 a T2 "
            "počítač neochrání (v souladu s otázkou č. 60)."
        )

    elif qid == "q81":
        idx = next(
            i for i, o in enumerate(q["options"])
            if "samostatný zpětný vodič" in o.lower()
        )
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: ochranný vodič PE nesmí vést pracovní ani zpětný proud."
        )

    elif qid == "q141":
        idx = next(i for i, o in enumerate(q["options"]) if o.strip().lower() == "4x")
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: ztrátový výkon roste s druhou mocninou proudu (Pz = R · I²), "
            "při dvojnásobném proudu tedy ztráty vzrostou 4×."
        )

    elif qid == "q158":
        idx = next(i for i, o in enumerate(q["options"]) if "0,4" in o)
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: správná odpověď zůstává 0,4 s; z poznámky byla odstraněna "
            "matoucí zmínka o 5 s (pro ruční spotřebiče v síti 230 V platí maximální doba vypnutí 0,4 s)."
        )

    elif qid == "q162":
        idx = next(i for i, o in enumerate(q["options"]) if "21%" in o)
        q["correctIndex"] = idx
        q["fixed"] = True
        q["note"] = (
            "Opraveno oproti původnímu testu: ověřeno z ústní zkoušky – opravy a údržba stávajících zařízení "
            "po kolaudaci podléhají základní sazbě DPH 21 %."
        )

    # Disputed keys (preserve original answer, add warning flag)
    elif qid == "q20":
        q["warning"] = (
            "Pozor: sporný klíč (u č. 20 je HOP technicky součást ochrany před přepětím / pospojování; "
            "u č. 36 záleží na uvažovaném modelu zdroje)."
        )
    elif qid == "q36":
        q["warning"] = (
            "Pozor: sporný klíč (u č. 20 je HOP technicky součást ochrany před přepětím / pospojování; "
            "u č. 36 záleží na uvažovaném modelu zdroje)."
        )


def parse_data(raw_text: str) -> list[dict[str, Any]]:
    lines = raw_text.splitlines()
    blocks: list[tuple[bool, list[str]]] = []

    current_lines: list[str] = []
    current_commented = False

    def flush_block() -> None:
        nonlocal current_lines, current_commented
        if current_lines:
            blocks.append((current_commented, current_lines))
        current_lines = []
        current_commented = False

    for raw_line in lines:
        stripped = raw_line.strip()
        if not stripped:
            flush_block()
            continue

        # Check if this is a question header (either active or commented)
        is_comment_line = stripped.startswith("#")
        uncommented = stripped[1:].strip() if is_comment_line else stripped

        if uncommented.endswith(QUESTION_END_MARKER):
            flush_block()
            current_commented = is_comment_line
            current_lines = [uncommented]
        elif current_lines:
            if current_commented:
                if is_comment_line:
                    current_lines.append(uncommented)
                else:
                    # Commented block ended without blank line
                    flush_block()
                    if stripped.endswith(QUESTION_END_MARKER):
                        current_lines = [stripped]
            else:
                if is_comment_line:
                    # Non-question comment separator like '#next otázky'
                    flush_block()
                else:
                    current_lines.append(stripped)
        else:
            # Skip standalone header/comment lines
            continue

    flush_block()

    questions: list[dict[str, Any]] = []
    seen_nums: dict[int, int] = {}
    unnumbered_idx = 0

    for is_archived, blk in blocks:
        header = blk[0]
        assert header.endswith(QUESTION_END_MARKER)
        q_body = header[: -len(QUESTION_END_MARKER)].strip()

        num_match = re.match(r"^(\d+)\.\s*(.+)$", q_body)
        if num_match:
            orig_num: int | None = int(num_match.group(1))
            q_text_raw = num_match.group(2).strip()
        else:
            orig_num = None
            q_text_raw = q_body

        # Skip commented question #64 (no correct answer)
        if is_archived and orig_num == 64:
            continue

        options: list[str] = []
        correct_index: int | None = None
        raw_notes: list[str] = []

        for line in blk[1:]:
            if line.startswith("-"):
                raw_notes.append(line)
            else:
                is_correct = line.endswith(":1")
                opt_text = line[:-2].strip() if is_correct else line.strip()
                opt_text = clean_text(opt_text)
                if is_correct:
                    correct_index = len(options)
                options.append(opt_text)

        if correct_index is None:
            raise ValueError(f"Question missing correct answer (:1): orig_num={orig_num}, text={q_text_raw}")

        qid, unnumbered_idx = assign_id(orig_num, q_text_raw, seen_nums, unnumbered_idx)
        q_text = clean_text(q_text_raw)

        # Ensure first letter is capitalized if it started lowercase (e.g., #170 'světlo, svítidlo')
        if q_text and q_text[0].islower():
            q_text = q_text[0].upper() + q_text[1:]

        note = CURATED_NOTES.get(qid, clean_fallback_note(raw_notes))
        category = CATEGORY_MAP.get(qid, infer_category(q_text, options))

        if category not in CATEGORIES:
            raise ValueError(f"Unknown category {category!r} for {qid}")

        record: dict[str, Any] = {
            "id": qid,
            "originalNumber": orig_num,
            "question": q_text,
            "options": options,
            "correctIndex": correct_index,
            "category": category,
            "note": note,
            "fixed": False,
            "archived": is_archived,
        }

        if qid == "q150":
            record["diagram"] = "switch-3"

        apply_mandatory_fixes(record)
        questions.append(record)

    return questions


def validate(questions: list[dict[str, Any]]) -> None:
    ids = [q["id"] for q in questions]
    if len(ids) != len(set(ids)):
        raise AssertionError("Duplicate IDs found!")

    # Verify #64 excluded
    assert all(q["originalNumber"] != 64 for q in questions), "#64 must be excluded"

    # Verify #105 and #143 archived
    by_id = {q["id"]: q for q in questions}
    assert by_id["q105"]["archived"] is True, "#105 must be archived"
    assert by_id["q143"]["archived"] is True, "#143 must be archived"
    archived_ids = [q["id"] for q in questions if q["archived"]]
    assert set(archived_ids) == {"q105", "q143"}, f"Unexpected archived IDs: {archived_ids}"

    # Verify duplicates 178 & 179 and 3 unnumbered questions exist with unique IDs
    assert "q178" in by_id and "q178_2" in by_id
    assert "q179" in by_id and "q179_2" in by_id
    assert "q_lemp" in by_id and "q_semp" in by_id and "q_cat6" in by_id

    # Verify all 11 mandatory fixes
    expected_fixed = {
        "q16": "Hospodárný průřez vodiče, dovolený úbytek napětí, dovolenou provozní teplotu, správnou funkci ochrany, mechanickou pevnost, dynamickou a tepelnou odolnost vůči zkratovým proudům.",
        "q28": "logická 0",
        "q46": "30 °C",
        "q53": "15",
        "q56": "21–29 V",
        "q63": "rozdělování telegramů do jednotlivých oddílů",
        "q80": "Ne",
        "q81": "Samostatný zpětný vodič",
        "q141": "4x",
        "q158": "0,4s",
        "q162": "21%",
    }
    for qid, expected_answer in expected_fixed.items():
        q = by_id[qid]
        actual = q["options"][q["correctIndex"]]
        assert q["fixed"] is True, f"{qid} should have fixed=True"
        assert actual == expected_answer, f"{qid}: expected {expected_answer!r}, got {actual!r}"
        assert q["note"], f"{qid} must have a reason in note"

    # Verify q158 note does NOT confuse with 5 s (mentions removal clearly or no 5s claim)
    assert "gG" not in by_id["q158"]["note"]

    # Verify warnings on q20 and q36
    assert "warning" in by_id["q20"] and "sporný klíč" in by_id["q20"]["warning"]
    assert "warning" in by_id["q36"] and "sporný klíč" in by_id["q36"]["warning"]

    # Verify every question has valid correctIndex and non-empty options
    for q in questions:
        assert 0 <= q["correctIndex"] < len(q["options"]), f"Invalid correctIndex for {q['id']}"
        assert len(q["options"]) >= 2, f"Too few options for {q['id']}"
        assert q["category"] in CATEGORIES, f"Invalid category for {q['id']}"


def main() -> int:
    if not INPUT_PATH.exists():
        print(f"Error: {INPUT_PATH} not found.", file=sys.stderr)
        return 1

    raw = INPUT_PATH.read_text(encoding="utf-8")
    questions = parse_data(raw)
    validate(questions)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "meta": {
            "source": "data.txt",
            "total": len(questions),
            "activeCount": sum(1 for q in questions if not q["archived"]),
            "archivedCount": sum(1 for q in questions if q["archived"]),
            "fixedCount": sum(1 for q in questions if q["fixed"]),
            "categories": CATEGORIES,
        },
        "questions": questions,
    }
    OUTPUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Generated {OUTPUT_PATH}")
    print(f"  Total:    {payload['meta']['total']}")
    print(f"  Active:   {payload['meta']['activeCount']}")
    print(f"  Archived: {payload['meta']['archivedCount']}")
    print(f"  Fixed:    {payload['meta']['fixedCount']}")
    print("  By category:")
    for cat in CATEGORIES:
        cnt = sum(1 for q in questions if q["category"] == cat and not q["archived"])
        arch = sum(1 for q in questions if q["category"] == cat and q["archived"])
        extra = f" (+{arch} archiv.)" if arch else ""
        print(f"    - {cat}: {cnt}{extra}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

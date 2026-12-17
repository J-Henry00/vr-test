# Plán: Escape Křižík 2

## 1. Cíl
Temná horrorová VR hra: stojíš u tabule v učebně na katedře a učitel sedí vedle tebe.
Na tabuli naskakují příklady s možnostmi A/B/C, na odpověď je čím dál méně času.
Vyhraješ po 20 správných odpovědích, máš 3 životy; když prohraješ, jdeš s učitelem na záchody.

## 2. Scéna
- Hráč u 0 -0.4 0, dívá se k -Z; podlaha a stěny tmavě šedé (#1a1a1d), strop #0d0d0f, mlha a nebe #050505.
- Tabule: box 3.2×1.6 m na 0 1.7 -2.5, barva #0f1a14; na ní a-text s příkladem (výška 1.9), pod ním řádek možností "A: 12  B: 15  C: 9", vpravo nahoře "Příklad 3/20".
- Časový pruh: červený plochý box pod tabulí (0 0.85 -2.45), zkracuje se. Životy: 3 červené koule vlevo nahoře na tabuli (-1.3 2.3 -2.45).
- Lavice (hnědý box 1×0.8×0.4 na 0 0.4 -0.55) s tlačítky A, B, C (žluté válce na x -0.25 / 0 / 0.25, y 0.835, z -0.5) a písmeny nad nimi.
- Učitel sedí na židli na 1.1 0 -0.4: černé kozačky, extra úzké tmavě modré nohy (#1b2433), růžové triko (#e75480), pleťová hlava, černé krátké vlasy, dlouhé černé vousy (protáhlý box).
- Model `modely/uciteluv_predmet.glb` drží v pravé ruce na 0.85 1.0 -0.5 a mlátí s ním do levé dlaně.
- Nad hlavou blikající lampa (malý žlutý box, 0 3 -1.5), jinak tma.

## 3. Interakce
- Hráč se prstem dotkne (nebo paprskem štípne) tlačítka A, B nebo C (`tlacitko`, událost `dotyk`).
- Správně: příklad se vymění za těžší, čítač se zvýší. Špatně nebo vypršel čas: ztratí život, tabule bliká červeně.
- Po 20 správných: zelený text "Prošel jsi". Po ztrátě 3 životů: učitel se přisune, text "Jdeš na záchody…".

## 4. Komponenty (js/main.js)
- `zkouseni` – řídí hru: generuje příklady, obtížnost, časovač, životy, skóre a konec, přepisuje texty na tabuli.
- `odpoved` – tlačítko A/B/C: při události `dotyk` pošle volbu komponentě `zkouseni`.
- `ucitel` – animuje učitele: houpe předmětem do dlaně, při prohře ho posune ke hráči.
- `blikani` – náhodně bliká lampou a při špatné odpovědi červeně zablikne tabulí.

## 5. Kroky implementace
1. V `index.html` (část SCÉNA) postavit místnost, tabuli, lavici, tlačítka A/B/C a texty.
2. Postavit učitele z primitiv a přidat `gltf-model` předmětu ze složky `modely/`.
3. Napsat `odpoved` a `blikani`.
4. Napsat `zkouseni`: generátor příkladů (pásma obtížnosti), časovač, životy, vyhodnocení odpovědi.
5. Napsat `ucitel` (houpání předmětu, přiblížení po prohře) a navázat ho na konec hry.
6. Ručně projít celou hru (výhra i prohra) na PC kliknutím myší.

## 6. Předpoklady
- Obtížnost: příklady 1–5 sčítání do 20, 6–10 odčítání a malé násobení, 11–15 větší násobení, 16–20 dvě operace.
- Čas na odpověď klesá lineárně z 12 s na 5 s.
- Špatné možnosti jsou náhodné čísla blízko správného výsledku; správná odpověď je na náhodném písmenu.
- Po konci hry se nic nerestartuje (stačí obnovit stránku). Zvuk se nepoužívá.
- Učitel je statický z primitiv, animuje se jen předmět a přisunutí.

## 7. Mimo rozsah
- Zvuky, hudba, jump scare, skutečné záchody jako nová scéna.
- Restart hry, ukládání skóre, více úrovní, animace chůze.
- Chytání objektů (`grabbable`) a vlastní textury.

## Dodatek (později přidáno)
- Tlačítka START a RESTART na lavici (komponenta `ovladani`), hra čeká na START.
- Po prohře obraz zčerná (komponenta `zacerneni`) a zazní tleskání a řev vyrobené přes Web Audio.

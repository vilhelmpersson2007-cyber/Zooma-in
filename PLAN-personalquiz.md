# 🎄 Personalquiz – plan

Quiz om skolans personal för eleverna på julavslutningen.
Byggs som ett **eget läge** i samma app som Zooma In! (Zooma In! finns kvar som förut).

## Beslut

- [x] Spelsätt: storbild (projektor/TV) + elevernas mobiler via QR-kod
- [x] Frågetyper: *Barndomsbild – vem är det?* och *Vem sa/gjorde detta?*
- [x] Omfattning: en klass, **18 frågor**: 9 barndomsbilder + 9 påståenden (ett av varje per personal). Ca 20–25 min.
- [x] Innehåll läggs in via en enkel adminsida
- [x] Eleverna svarar med **knappar med lärarnamn** (4 alternativ), ingen fritext
- [x] Zooma In! behålls – personalquizet blir ett eget läge

- [x] Personal: **9 st**
- [x] Målgrupp: **årskurs 1–4 på anpassat gymnasium**

## Anpassningar för målgruppen
- **Bild + namn på svarsknapparna** (lärarens foto idag), så att den som läser långsamt kan svara med hjälp av bilden.
- **Stor text, enkel svenska**, korta påståenden (helst en rad).
- **Lugnt tempo**: längre svarstid (ca 30 s per fråga, 15 s per zoomsteg), ingen stressig nedräkning med ljud.
- **Snäll återkoppling**: fel svar visar "Nästan! Prova igen vid nästa bild" – aldrig rött kryss eller "FEL".
- **Ingen blir nolla**: alla får 1 poäng för att de svarat, så alla syns på topplistan.
- **Läraren styr tempot**: knapp för "nästa fråga" i stället för att allt rullar på automatiskt, så att man kan prata och skratta mellan frågorna.
- Tydliga färger och stora knappar (fungerar även för den som har svårt med finmotorik).

## Frågetyper

### 1. 👶 Barndomsbild – vem är det?
- Barndomsbild visas inzoomad och zoomar ut stegvis (ca 15 s per steg, 4 steg) – samma mekanik som Zooma In!.
- Eleven väljer bland 4 namnknappar. En gissning per zoomnivå (fel → vänta på nästa zoom).
- Poäng efter zoomnivå: 10 / 7 / 4 / 2 (+1 för att man svarat).
- Avslöjande: barndomsbilden visas bredvid bild på läraren idag.

### 2. 🤔 Vem sa/gjorde detta?
- Ett påstående visas, t.ex. *"Har sjungit i ett dansband"*.
- Eleven väljer bland 4 namnknappar (bild + namn). En gissning.
- Rätt svar = 5 poäng (ingen tidsbonus, för att undvika stress) – kan ändras.
- Avslöjande: rätt lärare visas med bild.

## Spelflöde
1. Lobby med QR-kod – eleverna skriver in sitt namn.
2. 18 frågor, varvade typer (bild, påstående, bild …). Samma person får inte komma två frågor i rad.
3. Topplista efter var 3:e fråga (topp 5 + "alla har poäng").
4. Final med prispall och konfetti (finns redan).
5. Julig design: snöfall, röda/gröna färger.

## Adminsida
- [x] **Ett kort per personal**: namn, bild idag, barndomsbild och ett påstående. Frågorna skapas automatiskt från korten.
- [x] Felalternativ (3 st) slumpas bland övrig personal.
- [x] Förhandsgranska zoomstegen, ta bort. (Ordningen slumpas automatiskt – varvad, samma person aldrig två i rad.)
- [x] Skyddad med kod (eleverna ska inte se facit).
- [x] **Exportera/importera** hela quizet (frågor + bilder) som en fil.

## Att tänka på
- **Render (gratis) sparar inte uppladdade filer** vid omstart → använd export/import, eller kör lokalt via START-filerna.
- **Integritet**: fråga personalen om lov innan barndomsbilder används. Bilderna ska bara visas under pågående quiz, inte ligga öppet på nätet.

## Byggordning
1. [x] Datamodell för personal (namn, bild idag, barndomsbild, påstående) + lagring på servern
2. [x] Adminsida (personalkort, kodskydd, export/import)
3. [x] Spellogik för personalquiz-läget i servern
4. [x] TV-vy: frågor, zoom, avslöjande, topplista
5. [x] Mobilvy: namnknappar
6. [x] Julig design
7. [x] Eget läge på egna adresser (/jul, /jul/tv, /jul/ledare, /jul/admin) + länk från Zooma In!-ledaren
8. [x] Testa med ~15 simulerade spelare, både mobil och projektor

## Status
Byggt och testat (december 2026): helt quiz med 9 testpersoner, 15 elever (14 simulerade + 1 mobil), alla 18 frågor,
topplistor och final. Export/import och kodskydd testade.

## Ändring: en bild per person
Varje person har bara **en bild** (t.ex. barndomsbild). Svarsknapparna visar bara namn (med färg + form).
Påståendefrågornas svar visar ingen bild, så att en bildfråga som kommer senare inte avslöjas.

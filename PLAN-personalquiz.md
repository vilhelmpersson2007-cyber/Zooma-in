# 🎄 Personalquiz – plan

Quiz om skolans personal för eleverna på julavslutningen.
Byggs som ett **eget läge** i samma app som Zooma In! (Zooma In! finns kvar som förut).

## Beslut

- [x] Spelsätt: storbild (projektor/TV) + elevernas mobiler via QR-kod
- [x] Frågetyper: *Barndomsbild – vem är det?* och *Vem sa/gjorde detta?*
- [x] Omfattning: en klass (~25–30 elever), 15–20 min, 12–15 frågor
- [x] Innehåll läggs in via en enkel adminsida
- [x] Eleverna svarar med **knappar med lärarnamn** (4 alternativ), ingen fritext
- [x] Zooma In! behålls – personalquizet blir ett eget läge

## Öppna frågor

- [ ] Ungefär hur många i personalen är med? (påverkar val av felalternativ)
- [ ] Vilken årskurs? (påverkar textstorlek och svårighetsgrad)

## Frågetyper

### 1. 👶 Barndomsbild – vem är det?
- Barndomsbild visas inzoomad och zoomar ut stegvis (t.ex. var 10:e sekund) – samma mekanik som Zooma In!.
- Eleven väljer bland 4 namnknappar. En gissning per zoomnivå (fel → vänta på nästa zoom).
- Poäng efter zoomnivå: 10 / 8 / 6 / 4 / 2.
- Avslöjande: barndomsbilden visas bredvid bild på läraren idag.

### 2. 🤔 Vem sa/gjorde detta?
- Ett påstående visas, t.ex. *"Har sjungit i ett dansband"*.
- Eleven väljer bland 4 namnknappar. En gissning.
- Poäng efter svarstid (snabbare rätt svar = fler poäng).
- Avslöjande: rätt lärare visas med bild.

## Spelflöde
1. Lobby med QR-kod – eleverna skriver in sitt namn.
2. 12–15 frågor, blandade typer.
3. Topplista efter var 3:e fråga.
4. Final med prispall och konfetti (finns redan).
5. Julig design: snöfall, röda/gröna färger.

## Adminsida
- [ ] **Personal**: namn, bild idag, barndomsbild.
- [ ] **Frågor**: skriv påstående + välj rätt lärare. Felalternativ slumpas automatiskt bland övrig personal.
- [ ] Ändra ordning, förhandsgranska, ta bort.
- [ ] Skyddad med kod (eleverna ska inte se facit).
- [ ] **Exportera/importera** hela quizet (frågor + bilder) som en fil.

## Att tänka på
- **Render (gratis) sparar inte uppladdade filer** vid omstart → använd export/import, eller kör lokalt via START-filerna.
- **Integritet**: fråga personalen om lov innan barndomsbilder används. Bilderna ska bara visas under pågående quiz, inte ligga öppet på nätet.

## Byggordning
1. [ ] Datamodell för personal och frågor + lagring på servern
2. [ ] Adminsida (personal, frågor, kodskydd, export/import)
3. [ ] Spellogik för personalquiz-läget i servern
4. [ ] TV-vy: frågor, zoom, avslöjande, topplista
5. [ ] Mobilvy: namnknappar
6. [ ] Julig design
7. [ ] Val av läge (Zooma In! / Personalquiz) i ledarvyn
8. [ ] Testa med ~30 simulerade spelare

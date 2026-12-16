# 🔍 Zooma In!

Partyspel för TV + mobiler. TV:n visar en extremt inzoomad bild på ett vardagsföremål.
Alla gissar på mobilen. Var 15:e sekund zoomar bilden ut lite mer.

| Zoom | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| Poäng för rätt svar | 10 | 8 | 6 | 4 | 2 |

* Man får **en gissning per zoomnivå** (fel svar → vänta på nästa zoom).
* Rundan slutar när alla har svarat rätt eller efter sista zoomen.
* Stavfel godkänns ("glodlampa", "tärnig", "en sax" osv.).
* 15 bilder per spel, i slumpad ordning. Vinnaren koras på en prispall med konfetti 🏆

## Lägg upp spelet på nätet (ingen dator behövs) – gör detta en gång

Då öppnar smart-TV:n spelet i sin webbläsare och du styr allt från din mobil.
Det tar ca 15 minuter och är gratis.

**1. Lägg filerna på GitHub**
1. Skapa ett konto på https://github.com (gratis).
2. Klicka på **+** uppe till höger → **New repository**. Namn: `zooma-in`. Klicka **Create repository**.
3. Klicka på länken **uploading an existing file**.
4. Packa upp zip-filen. Öppna mappen `zoomquiz` och dra **allt som ligger i den**
   (mappen `public`, mappen `tools`, `server.js`, `render.yaml`, `package.json` osv.) till webbsidan.
   Viktigt: `server.js` och `render.yaml` ska ligga direkt i repot, inte i en undermapp.
5. Klicka **Commit changes**.

**2. Starta spelet på Render**
1. Gå till https://render.com och klicka **Get Started** → logga in med ditt GitHub-konto.
2. Klicka **New +** → **Blueprint** och välj repot `zooma-in` (ge Render tillgång till det om den frågar).
3. Render frågar efter **HOST_CODE** – hitta på en ledarkod, t.ex. `7391`. Det är den du loggar in med på mobilen.
4. Klicka **Deploy Blueprint / Apply** och vänta några minuter tills det står **Live**.
5. Klicka på tjänsten `zooma-in` – högst upp står din adress, t.ex. `https://zooma-in-ab12.onrender.com`.

**3. Spela**
* **TV:n:** öppna webbläsaren och gå till huvudadressen (t.ex. `zooma-in-ab12.onrender.com`) – smart-TV:n skickas automatiskt till TV-sidan. Fungerar det inte, lägg till `/t`. Spara som bokmärke eller fäst på TV:ns startskärm!
* **Din mobil:** gå till `https://zooma-in-ab12.onrender.com/ledare` och skriv ledarkoden. Spara som bokmärke.
  Här startar du spelet, hoppar till nästa bild, pausar och tar bort spelare.
* **Ungdomarna:** skannar QR-koden på TV:n. Vill du spela själv öppnar du spelarsidan i en annan flik.

**Bra att veta om gratisvarianten:** servern somnar när ingen har använt den på en kvart.
Öppna TV-sidan en minut innan ni ska spela – första gången kan det ta upp till en minut
innan den laddar. Startar servern om försvinner spelarna och poängen, så låt TV-sidan vara öppen
under hela spelet (den håller servern vaken). Vill du byta ledarkod: Render → zooma-in → Environment.

## 🎄 Personalquiz (julavslutning)

Ett eget läge i samma app: eleverna gissar vem i personalen en **barndomsbild** föreställer
och vem ett **påstående** gäller ("Har sjungit i ett dansband"). De svarar genom att trycka på
knappar med lärarens bild och namn – inget behöver skrivas.

| Sida | Adress | Till vem |
|------|--------|----------|
| Projektorn | `/jul/tv` (kortadress `/j`) | Visas på tavlan |
| Eleverna | `/jul` (QR-koden på tavlan) | Elevernas mobiler |
| Ledare | `/jul/ledare` | Din mobil – starta, nästa fråga, ta bort elever |
| Admin | `/jul/admin` | Lägg in personalen (ledarkoden krävs) |

**Förbered (en gång):** Öppna `/jul/admin`. Fyll i ett kort per person: namn, bild idag, barndomsbild
och ett kort påstående. Klicka på barndomsbilden för att välja vad som syns när den är inzoomad.
Med 9 personer blir det 18 frågor (9 barndomsbilder + 9 påståenden), varvade, och samma person kommer aldrig två gånger i rad.

**Spela:** Öppna `/jul/tv` på projektorn och `/jul/ledare` på mobilen. Du styr tempot – inget går vidare
av sig självt efter att svaret visats. Topplistan visas efter fråga 6 och 12, vinnaren på slutet.

* Barndomsbild: zoomar ut i 4 steg (15 s per steg). 10 / 7 / 4 / 2 poäng. Fel svar → "Nästan!" och nytt försök vid nästa bild.
* Påstående: 30 s, rätt svar = 5 poäng (ingen tidsbonus).
* Alla som svarar får 1 poäng – ingen blir nolla.

**⚠️ Spara en kopia!** Render (gratis) tappar uppladdade bilder när servern startar om eller somnar.
Klicka **💾 Spara quizet som fil** på adminsidan när allt är inlagt. Webbläsaren du använde sparar också
en kopia automatiskt och erbjuder att återställa den. Kör du på en egen dator sparas allt i mappen `data/`.

**Integritet:** Fråga personalen om lov innan du använder deras barndomsbilder. Bilderna visas bara medan
quizet pågår (barndomsbilden först när dess fråga kommer), och de läggs aldrig upp på GitHub.

Tider går att ändra med miljövariablerna `JUL_STAGE_SECONDS` och `JUL_STATEMENT_SECONDS`.

## Köra på en egen dator i stället

1. Installera **Node.js** (LTS) från https://nodejs.org – en gång.
2. Koppla datorn till TV:n (HDMI) och till **samma wifi** som ungdomarnas mobiler.
3. Dubbelklicka på **START-Windows.bat** (Windows) eller **START-Mac.command** (Mac).
   Eller i en terminal: `node server.js`
4. TV-sidan öppnas: `http://localhost:3000/tv`. Tryck **F** för helskärm.
5. Ungdomarna skannar QR-koden (eller skriver adressen) och skriver sitt namn.
6. Tryck **Starta spelet**.

Ledarkoden visas i fönstret när servern startar – med den kan du styra från mobilen via `/ledare` även här.

**Tangenter på TV-datorn:** Mellanslag/Enter = starta / visa svaret / nästa bild ·
P = pausa efter ett svar · F = helskärm. Klicka på en spelare i lobbyn för att ta bort den.

## Om mobilerna inte kommer åt sidan

* Kolla att mobilerna är på **samma wifi** som datorn (inte 4G/5G).
* Gästnät blockerar ibland trafik mellan enheter – testa ett annat nät eller
  dela internet från datorn / en mobil som hotspot.
* Windows frågar första gången om brandväggen ska släppa igenom Node.js – välj **Tillåt**
  (kryssa i "Privata nätverk").
* Visar QR-koden fel adress? Starta med rätt adress:
  `PUBLIC_URL=http://192.168.1.50:3000 node server.js`

## Egna bilder

Lägg foton i `public/egna-bilder/` och skriv in dem i `egna.json` – se
`public/egna-bilder/LÄS-MIG.txt`. Kul idé: fota saker på fritidsgården!

## Inställningar

Överst i `server.js`: tid per zoom, poäng, antal bilder (`MAX_ROUNDS`) m.m.
De inbyggda bilderna är ritade (SVG) och genereras av `tools/generate-art.js`.

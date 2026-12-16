# Verktyg för fotona

1. `python3 flickr.py nyckel="sökord" ...` – söker fritt licensierade foton på Flickr (CC BY, CC BY-SA, CC0, PDM) → `flickr.json`
2. `python3 fsheet.py nyckel1,nyckel2 ut.png` – kontaktark för att välja bild
3. Skriv valen i `pick.json` (nyckel → index), kör `python3 big.py` → laddar ner till `orig/` och skriver `val.json`
4. Sätt fokuspunkter i `build.py` och kör `python3 build.py` → `public/photos/` och `public/objects.json`

Svenska svar och synonymer ligger i `answers.json`.

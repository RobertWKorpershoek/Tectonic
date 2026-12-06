# Puzzels

Logische puzzels voor op de telefoon, met niveaus 1–9 zoals in de Denksport-boekjes: Tectonic (Suguru), Binair, Hashi, Hanjie, Lingo, de Letterbijenkorf, de Codekraker en Zeeslag.

- Speel: https://robertwkorpershoek.github.io/puzzels/
- Boekjes: kies niveau (bv. 5–7), soort (gemengd of één spel) en 12 of 20 bladzijdes. Een boekje is helemaal bepaald door zijn code (bv. `57M12-48213`), dus met dezelfde code speel je samen hetzelfde boekje. Code in `booklet.js`, overzicht in `boekje.html`.
- Werkt offline: open de site één keer met internet en zet hem op je beginscherm.
- `index.html` is het beginscherm, elk spel heeft een eigen `.html` (en vaak een `-engine.js` die de puzzels maakt); `shell.js`/`shell.css` zijn gedeeld; `sw.js` bewaart alles voor offline gebruik (verhoog `VERSION` bij elke wijziging).

## Bronnen

- Lingo-, Letterbijenkorf- en Codekraker-woorden: [OpenTaal-woordenlijst](https://github.com/OpenTaal/opentaal-wordlist) (BSD / CC BY 3.0).
- Keuze van Lingo-oplossingen en gewone bijenkorfwoorden op basis van [FrequencyWords](https://github.com/hermitdave/FrequencyWords) van Hermit Dave (CC BY-SA 4.0).

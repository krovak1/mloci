# Mloci: Válka po sto letech

Realtimová strategie na motivy Čapkovy Války s mloky. Rok 2036, sto let po první válce, se moře znovu hýbe.

- **Kampaň:** 18 misí ve třech dějstvích, postupně za všechny tři národy, tři obtížnosti.
- **Bitva proti počítači:** 21 míst ze skutečného světa, mapa se pokaždé vygeneruje jinak. Čtyři velikosti, čtyři obtížnosti.
- **Hra po síti:** hostitel založí hru, ostatní ji uvidí v seznamu nebo zadají jeho adresu.
- **Tři národy:** Aliance, Mloci, Zahradníci. Dohromady 36 jednotek a 30 budov, každý národ má tři speciální zbraně.

## Spuštění

| | Fedora, Linux | Windows |
|---|---|---|
| Hrát hned v prohlížeči | `./spustit.sh` | `spustit.bat` |
| Namluvit dabing | `./dabing.sh` | `dabing.bat` |
| Sestavit balíčky | `./electron/sestav.sh` (rpm, deb) | `electron\sestav.bat` (exe) |
| Nahrát na GitHub a vydat verzi | `./nahraj-na-git.sh` | `nahraj-na-git.bat` |

Hra po síti potřebuje [Node.js](https://nodejs.org), nebo nainstalovaný balíček, který má server v sobě.

Dabing se namlouvá jednou, potřebuje internet a Python 3. Bez něj mluví český hlas systému, a když žádný není, zůstanou titulky. Balíčky z GitHubu si dabing namluví samy.

## Hra po síti

Hostitel musí mít ve firewallu otevřený port 27960 (TCP) a 27961 (UDP). Na Fedoře:

```
sudo firewall-cmd --add-port=27960/tcp --add-port=27961/udp
```

Kdo hru nemá, může se připojit i prohlížečem na adresu hostitele, například `http://192.168.1.10:27960`. Když někdo odejde, dohraje za něj počítač.

## Ovládání

| Co | Jak |
|---|---|
| Vybrat, rámeček | levé tlačítko |
| Povel podle cíle | pravé tlačítko |
| Více povelů za sebou | Shift |
| Povely a stavby | Podle kláves na kartě vpravo dole |
| Uložit skupinu, vyvolat | Ctrl+1, 1 |
| Speciální zbraně | F5, F6, F7 |
| Nečinný dělník, armáda, hrdina | F1, F2, F3 |
| Posun kamery | WASD nebo kurzor u okraje obrazovky |
| Otočení a přiblížení | Insert a Delete, kolečko |
| Pauza, rychlost | P, plus a mínus |
| Rychlé uložení | F9 |

Když se hra seká, sniž v Nastavení kvalitu obrazu.

Zdroje hudby, zvuků a textur jsou v [ZDROJE.md](ZDROJE.md).

## Filmové předěly

Na začátku každé mise se objeví krátký zápis z deníku. Poté zazní rozhovor s titulky. Při důležitých událostech se kamera znovu přiblíží k jednotkám. Během scény stojí boj i odpočty. Mezerník posune scénu o repliku, Esc ji přeskočí celou. V Nastavení lze předěly vypnout a nechat rozhovory v běžném herním panelu.

Režim **Ultra · 2K krajina** používá detailnější povrchy pláží, skal, trávy a džungle i pobřežní skaliska. Podklady fungují offline. Na pomalejší grafice zvol Vysokou nebo nižší kvalitu.

Kontrolu úvodů kampaně a dostupnosti souborů dabingu spustíš příkazem `node test/film.mjs`.

## Čeština / English

V hlavní nabídce přepneš jazyk tlačítkem **English** nebo **Čeština** vpravo nahoře. Hra si volbu zapamatuje. Uložené pozice i postup kampaní jsou pro oba jazyky společné.

Select **English** at the top right of the main menu for English menus, objectives, subtitles and voices. Both voice packs are included for offline play. Use WASD or move the pointer to the screen edges to pan. Press Space for the next line or Esc to skip a cinematic.

# Mloci: Válka po sto letech

Realtimová strategie na motivy Čapkovy Války s mloky. Rok 2036, sto let po první válce, se moře znovu hýbe.

[Hrát v prohlížeči](https://krovak1.github.io/mloci/hrat/) · [Průvodce a LAN](https://krovak1.github.io/mloci/pruvodce.html) · [Atlas](https://krovak1.github.io/mloci/atlas.html)

Kampaň otevírá dvouminutový prolog. Od verze 1.4.0 mají prolog i epilog českého a anglického vypravěče. Epilog následuje po vítězství na Tana Mase v poslední misi. Scény lze přeskočit klávesou Esc nebo tlačítkem na obrazovce.

- **Kampaň:** 18 misí ve třech dějstvích, postupně za všechny tři národy, tři obtížnosti.
- **Bitva proti počítači:** 24 bojišť, mapa se pokaždé vygeneruje jinak. Sedm velikostí, čtyři obtížnosti. Deathmatch pro šest hráčů, Team Deathmatch až 3 na 3, vlastní týmy a volitelný sdílený výhled. Tlačítko Doplnit počítačem obsadí všechna prázdná místa.
- **Hra po síti:** hostitel založí hru, ostatní vyberou hru v seznamu nebo zadají adresu. Na telefonu lze načíst QR kód vedle adresy v předsálí hostitele a připojit se v prohlížeči.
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
| Posun kamery | WASD nebo šipky podle schématu, případně kurzor u okraje |
| Útok při přesunu | H nebo Alt+A při WASD, A nebo H při šipkách, pak klik na cíl |
| Zrušit výrobu | Klik na konkrétní ikonu ve frontě |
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

Select **English** at the top right of the main menu for English menus, objectives, subtitles and voices. Both voice packs are included for offline play. Use WASD or arrows depending on the selected scheme, or move the pointer to the screen edges to pan. Press Space for the next line or Esc to skip a cinematic.

## Android a Google Play

Android verze obsahuje offline kampaň a bitvy proti počítači, české i anglické hlasy. Vyžaduje aktuální Android System WebView s WebGL 2. Síťová hra je dostupná na počítači.

Klepnutím vybereš vlastní jednotku, dalším klepnutím na mapu nebo nepřítele vydáš rozkaz. Pro rozkaz na vlastní budovu podrž prst alespoň 0,45 sekundy. Tažením posouváš kameru, dvěma prsty měníš přiblížení. Tlačítko × ruší rozkaz nebo výběr.

Pro sestavení na Linuxu použij JDK 17, Android SDK 36, Build Tools 36.0.0, zip a unzip. Nastav ANDROID_HOME a spusť `./android/build.sh`. Pro podepsané výstupy nastav KEYSTORE na absolutní cestu k souboru PKCS12 s aliasem mloci a PASSFILE na absolutní cestu k souboru s heslem. Oba soubory uchovávej mimo repozitář. V adresáři android/build vznikne AAB pro Play Console a univerzální APK pro přímou instalaci.

V GitHub Actions lze použít tajné hodnoty PODPIS_P12 (base64) a PODPIS_HESLO. Bez nich se spustí jen kontrolní sestavení. Při další aktualizaci zvyš versionCode v android/AndroidManifest.xml a sjednoť versionName s js/verze.js.

# STANJE — Barkod za uplatu RC Varaždin

*Ažurirano: 08.12.2026.*

Statična stranica koja izrađuje HUB-3 barkod (PDF417) za uplate na račune Rotary kluba Varaždin. Sve se računa u pregledniku; nema servera, baze, prijave ni analitike. Stranica ne učitava ništa s vanjskih adresa.

## Adrese

| Što | Adresa |
|---|---|
| Aplikacija | https://nikolafajfar-commits.github.io/rc-barkod/ |
| Repozitorij | https://github.com/nikolafajfar-commits/rc-barkod |

## Objava

1. Testovi: `cd tests && npm install && node test.js` — svi moraju proći.
2. `git push origin main` i `git push origin main:gh-pages`.
3. GitHub Pages objavljuje iz grane `gh-pages`; nova verzija je na adresi za oko 40 s.

## Struktura

| Fajl | Sadržaj |
|---|---|
| `index.html` | cijela aplikacija (HTML, CSS, JS) |
| `lib/pdf417.js` | pdf417-generator 1.1.1 s npm-a, nepromijenjen; licenca u `lib/pdf417-LICENSE.txt` (paket: MIT, zaglavlje fajla: LGPLv3, port iz TCPDF-a) |
| `tests/test.js` | Playwright + ZXing: izradi barkod u Chromiumu i pročita ga natrag bajt po bajt; 20 provjera |

## Računi (primatelj uvijek `RC VARAŽDIN`)

| Račun | IBAN |
|---|---|
| Račun kluba | HR8123600001102296727 |
| Donacijski | HR9823600001501175844 |

Oba prolaze kontrolu mod 97. Članarina: 70,00 EUR mjesečno.

## Pravila barkoda

- 14 polja odvojenih LF, bez LF na kraju, UTF-8: `HRVHUB30`, `EUR`, iznos u centima (15 znamenaka), platitelj ×3 prazno, `RC VARAŽDIN`, adresa i mjesto primatelja prazno, IBAN, model, poziv, šifra namjene prazno, opis.
- PDF417, 9 stupaca podataka, razina ispravljanja 4, omjer visine retka 3:1.
- Opis: najviše 35 znakova; brojke, hrvatska slova i Q W X Y, razmak, `, . : - + ? ' / ( )`.
- Modeli samo HR00 (poziv: 1–3 skupine brojki do 12 znamenaka, ukupno do 22 znaka) i HR99 (bez poziva).
- Poziv na broj: članarina `MMGGGG`, donacija `GGGGMM` (prijedlog, klub ga nije potvrdio).
- Izvor: HUB, specifikacija 2D barkoda za HUB-3A (`hub.hr/sites/default/files/inline-files/2DBK_EUR_Uputa_1.pdf`); HUB/FINA pregled modela poziva na broj.

## Tehničke zamke

- Biblioteka čita znak po znak kao bajt: tekst se prije crtanja pretvara u UTF-8 (`TextEncoder`), inače Ž Č Š Đ Ć daju krivi barkod. Test to hvata.
- Biblioteka nema parametar za broj stupaca; kod traži omjer stranica koji daje točno 9.
- iPhone: stranica ne smije sama pisati u Fotografije; put je sustavski izbornik → „Spremi sliku”.
- Ostatak koda za Claudeov okvir (`claude.use("downloads")`) izvan Claudea se ne izvršava.

## Status

`predloženo → izrađeno → provjereno kod AI-ja → provjereno u stvarnom sustavu → u upotrebi → ostvaruje cilj`

| Dio | Status |
|---|---|
| Izrada barkoda i sadržaj | provjereno kod AI-ja (20 testova) |
| Bez vanjskih ovisnosti (commit `41a466d`) | provjereno u stvarnom sustavu (iPhone, 08.12.) |
| Dijeljenje u Viber, spremanje u galeriju, iPhone | provjereno u stvarnom sustavu |
| Skeniranje barkoda iz aplikacije u mobilnom bankarstvu | nije izričito potvrđeno |
| Android | nije provjereno |
| Stvarna uplata potvrđena na izvatku kluba | nije napravljeno |

## Odluke

| Odluka | Razlog |
|---|---|
| Jedna statična stranica | nema podataka za čuvanje; 0 € |
| Samo HR00 i HR99 | ostali modeli imaju kontrolne znamenke, lako se pogriješi |
| GitHub Pages | radi bez prijave i dopušta dijeljenje i preuzimanje |
| Na mobitelu jedan gumb „Podijeli sliku” | na iPhoneu su „Spremi” i „Podijeli” otvarali isti izbornik |
| PDF417, ne QR | HUB-3 propisuje PDF417 |
| Biblioteka u repozitoriju, sistemski font | radi i kad CDN padne, nitko treći ne podmeće kod, IP posjetitelja ne ide Googleu |

**Odbijeno, ne predlagati ponovno:** praćenje tko je platio (tablica s uvozom izvatka); Netlify i Replit kao hosting.

## Otvoreno

- Skenirati barkod iz aplikacije u banci do koraka potvrde (po mogućnosti dvije banke).
- Jedna stvarna uplata po računu, potvrđena na izvatku.
- Klub treba potvrditi konvenciju poziva na broj.

## Ideje

| Prijedlog | Cijena / rizik | Status | Datum |
|---|---|---|---|
| Android: vratiti gumb „Spremi sliku” samo na Androidu | mala izmjena; nije provjereno na Android uređaju | predloženo | 08.12.2026. |
| Plaćanje više mjeseci članarine odjednom | srednja izmjena (opis, poziv, iznos) | kasnije | 08.12.2026. |
| Manifest i ikona za početni zaslon | mala izmjena | kasnije | 08.12.2026. |

## Pouke

1. Za alat koji koriste drugi: prije preporuke gdje će živjeti provjeriti kako radi njima (bez prijave, na mobitelu) i koje račune vlasnik već ima. Gdje će aplikacija i podaci živjeti odlučuje se na početku.
2. Kad ograničenje otkriveno u izradi mijenja preporuku, reći odmah, ne upisati pod ideje.
3. Stranica u Claudeu: nema dijeljenja, posjetitelji ne mogu preuzimati datoteke, a može tražiti registraciju.
4. iPhone: do Fotografija samo kroz sustavski izbornik.
5. Test treba provjeriti i da hvata grešku (namjerno pokvaren UTF-8 → 5 provjera pada).

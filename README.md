# Bigbank/Kalev — mängukalender

Privaatne eelvaade on aadressil https://mangupaev.desulg.ee. Pärast sisselogimist avaneb klubi haldus. Fännivaate saab avada aadressilt `/bigbank-kalev/` või `/index.html?club=kalev`. Ka fännivaade vajab eelvaate seanssi.

## Klubi haldus

- Lisa, muuda ja kustuta mänge. Mängule saab valida võistlussarja, teavitusaja, piletihinna, piletimüügi lingi ja lisainfo.
- Ava „Võistlussarjad” või mänguvormil „Halda sarju”. Sarja saab lisada, ümber nimetada, peita ja taastada. Nime muutmine rakendub kõigile seotud mängudele. Peitmine säilitab senised seosed.
- Võistkonna seadetes saab muuta nime, värve ja logo. [Klubi logo allikas](https://bckalev.ee/wp-content/uploads/2026/08/bigbank-kalev-logo.svg).

## Kalender

Nimekirjas ja kuuvaates saab filtreerida mänge aja ning kodu- või võõrsilmängu järgi. Mängu pealkiri avab detailid koos kaardilingiga. Valitud mängud saab alla laadida .ics-failina Eesti ajavööndi ja mängupäeva teavitusega (vaikimisi kell 10.00).

Näidismängud on illustratiivsed. Mängud, sarjad ja kujundus säilivad ainult sama brauseri localStorage’is. Kalendrifail on ühekordne eksport. Ühist andmebaasi ja automaatset sünkroonimist veel pole.

## Kohalik kontroll

Käivita `node tests/calendar.cjs` ja `node tests/accounts.cjs`. Kasutajaliidese kohalikuks katsetamiseks saab käivitada `python3 -m http.server 8000 --bind 127.0.0.1`. Staatiline server ei käivita Verceli ligipääsukontrolli ega väljalogimist.

## Private project preview

The entire Vercel deployment is now protected by a server-side shared demo account. `/login` is public; project pages, assets and APIs require a signed HttpOnly session cookie. The exact authentication endpoint is `/api/demo-auth`. Set `DEMO_USERNAME`, `DEMO_PASSWORD_HASH` and `DEMO_SESSION_SECRET` as server-only Vercel Secrets. Passwords are hashed with scrypt. Login mutations require the same Origin. Direct private asset requests return 401.

The new domain is https://mangupaev.desulg.ee. DNS is configured at Zone. The original GitHub Pages site has been disabled to prevent bypassing this gate.

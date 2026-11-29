# ACM OS

Din versiunea 1.0, MacBook-ul pornește direct în **ecranul copilului**: patru butoane mari (Desene = YouTube Kids cu AdBlock,
Mașina rapidă, Racheta, Orașul), totul din săgeți. Al doilea jucător intră de pe alt laptop din același Wi-Fi:
`http://macbook-copii.local:7070/doi`. Pentru adult: Ctrl+Alt+P (setări), Ctrl+Alt+F2 (terminal),
`sudo acm-copii oprit` (înapoi la desktopul KDE). Codul ecranului: `copii/`; proba pe Debian 13: tag `test-copii-*`.

Sistem de operare în stil Apple pentru MacBook Pro 13" 2010 (MacBookPro7,1), construit peste Debian 13.

- Design: `docs/2026-11-16-acm-os-design.md`, machete în `design/v2/`
- Instalare: Debian 13 oficial (disc Btrfs), apoi `curl -fsSL https://raw.githubusercontent.com/mandrutaniel5-gif/acm-os/main/install.sh | sudo bash`
- Actualizări: `acm-update check | apply | rollback`. O versiune nouă = un tag `vX.Y.Z` pe `main`.
- Teste: `bash tests/test_common.sh`

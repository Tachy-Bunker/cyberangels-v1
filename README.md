# CyberAngels · Tales of the Dark Sinners

One private project for the public bounty hunt and the four artists’ working studio. The public website runs on conventional PHP hosting. Hellnet can run offline on Windows, from a portable HTML file or behind a hosted operator sign-in.

Start with the [roadmap](docs/ROADMAP.md), [design principles](docs/DESIGN.md), [booking notes](docs/BOOKING.md), [source credits](docs/ASSETS.md), [identity studies](docs/IDENTITY.md) and [operating guide](docs/OPERATIONS.md). The [warrants](lore/warrants.md) and [story drafts](lore/dispatches.md) are English Markdown. They inform the project without creating any real gig or sending any mail.

## Local build

Use Node 22.12 or newer, npm, PHP 8.2+ with its CGI executable and PDO SQLite, and Chrome or Chromium for tests. The Windows build uses the installed .NET Framework 4 compiler and Edge. No Docker or external service is needed to rehearse.

```powershell
npm ci
npm test
npm run rehearsal
```

Open [the local warrant](http://127.0.0.1:8787/) or [the operator desk](http://127.0.0.1:8787/hellnet/). The first start writes four private rehearsal keys to `tmp/local/operator-keys.json`. Copy the relevant value into the sign-in form. The local worker captures HTML in `tmp/local/outbox/` every five seconds. It never uses the production database or sends mail. Stop it with Ctrl+C. If Chrome is installed at a custom path, set the CHROME environment variable to its executable before running tests.

## Outputs after npm run build

| Location | Purpose |
| --- | --- |
| dist/windows/CyberAngel Hellnet.exe | Unsigned Windows launcher with the offline studio embedded. It opens Edge in app mode or the default browser. |
| dist/windows/Hellnet.html | Self-contained edition, no server needed. Local browser storage is specific to the device and profile. |
| dist/public/index.html | The floating warrant with wide and narrow scene plates, evidence prints and receiver. Use PHP for Minitel, calendar, RSS, signup and schedules. |
| apps/site/site.json | Current editorial site file. Hellnet exports this format, plus any attached assets when requested. |
| apps/site/site.template.json | Complete editable website template, also downloadable in Hellnet. |
| dist/hostinger.zip | Public deployment files only. Do not upload the source root. |
| dist/type-proof.html | Historical comparison of the last four candidates, separate from the product. |
| brand/ | Reusable two wordmarks, two symbols, headline texture and full road artwork. |

The only two typefaces in the products are Firebunker and VT323. The three other Fontsource families belong solely to the comparison. The Windows executable opens an embedded web application and uses the browser’s local storage and download location. It is not a native Android, macOS or Linux package.

## Release boundaries

The private **main** branch carries both applications and the managed Node deployment. The build command is `npm run build` and the entry file is `scripts/local.mjs`, also used by `npm start`. It listens on the hosting port and serves `dist/public`. The **hostinger** branch carries the separate PHP website package. Run `npm run branch:hostinger` to update that branch from the tested public ZIP without switching checkouts or changing the source index.

Use [the operating guide](docs/OPERATIONS.md) before the first deployment. No credentials, real subscribers, booking records, release vault or captures belong in the public deployment. Treat exported .hellnet files as private. Publication, artist signoff and production email checks remain separate steps.

# Hellnet operating guide

## Before a campaign

**Design.** Pick a preset or enter both pixel dimensions. The project keeps one common format for every carousel page. Use any aspect ratio within 64–16,384 pixels per side and 48 megapixels total. Browser memory or codec limits may be lower. Edit the charge, line, details, stamp and type. Pan by dragging or use the position controls, zoom and shade. Choose a still, push or scan. A page lasts 1–60 seconds.

Use local photos or a browser-decodable video. A MOV container is no guarantee of support. Convert incompatible footage to H.264 MP4 or WebM. A separate soundtrack plays from the beginning and loops across the export. Original clip audio stays muted. Export a PNG, numbered ZIP of all PNGs, a WebM page or a WebM sequence. Video renders in real time. Leave the window visible. A3 is a pixel preset. Confirm physical dimensions and bleed with the printer.

**Open and export.** Browser storage autosaves a single active project. Export a .hellnet file before replacing it or changing devices. The file includes imported media, the soundtrack, pages, Markdown, drafts, posts, show listings and private booking leads. Stock assets ship with the application. Operator keys and subscriber addresses never go into the project. Give promoters exported media only. Large videos use extra memory during transfer. Keep the originals.

**Lore.** Load multiple Markdown files, edit or download their source and search headings and lines. Send a line to the active design or newsletter. Replace any braces with verified facts. Story copy is a proposal until the artists sign off. A lore change in Hellnet changes the working library. The source copy for a future build lives in the repository.

**Shared desk.** On the hosted edition, use one operator key per artist. Click your name, pull the latest team records, make changes, then push. Push shares records including lore, bookings, shows, social logs and drafts. It also updates the public listings. Art and media travel through private project files. A conflict blocks an outdated push. Export local work, pull the current records, reconcile the changes and push again. Pull replaces the local team records. Use a private browser profile because disconnecting ends access but keeps local records. No simultaneous document editing.

**Shows and bookings.** Keep prospects under Bookings. Only push a confirmed date as public when the venue clears the announcement. Use an IANA zone such as Europe/Paris. Shows leave the public list four hours after their start. The calendar exposes the start time only, since no set duration was provided. Updates retain a stable event identifier. A downloaded single event does not update automatically. Recheck calendar subscriptions after changes or cancellations.

**Newsletters.** A story enters a permanent sequence, in the order queued. Queue approved stories in order. A confirmed subscriber starts at the beginning and receives at most one chapter per 24 hours. Broadcasts go only to readers already confirmed at queue time. Never use a story for an expiring ticket announcement. Review subject, body, link, template and the public RSS checkbox. Queuing a checked issue exposes its content in RSS immediately. No draft or recipient metadata is published. Editing a queued draft does not change the immutable delivery copy. Start a new draft for a correction. The HTML proof has no active unsubscribe token. Live messages get a personal link.

**Timeline.** Log actual platform, date, caption and URL. Connect to include server-issued newsletters and their accepted and review counts. Acceptance means the mail transport took the message. It does not confirm inbox receipt.

## Rehearsal and production

1. Build and test locally. The managed Node app deploys the private **main** branch with `npm run build` and the existing entry file `scripts/local.mjs`. It listens on the hosting port immediately, serves the compiled warrant with audio byte ranges, and calls PHP CGI for the operator desk, Minitel, signup, calendar and feed. Keep `php-cgi` on the runtime path or set `PHP_CGI_BINARY` to its absolute path. Enable PDO_SQLite and set `HELLNET_HOME` to a persistent private directory outside the release. For a PHP website deployment, use the **hostinger** branch or the public ZIP as the document root. [Hostinger Node deployment](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)
2. With the same `HELLNET_HOME` used for requests, run `php dist/public/setup.php` for the Node app or `php setup.php` from the PHP document root. Use the hosting CLI or a one-time PHP cron job. The script refuses web requests and existing configs. The private directory must be writable by PHP and inaccessible by HTTP. Store the generated keys privately, distribute one to each operator, then remove the plaintext key file after handover. Only their SHA-256 digests are needed. Rotate a key by generating a new random 32-byte value and replacing the matching digest. Use separate private directories for staging and production.
3. Set the canonical HTTPS origin without a trailing slash in the private config. The production default is cyberangels.run. Initial mail mode is **off** and chat is closed. Test **capture** mode on private staging with controlled addresses. Verify confirmation, a second signup, the story order, refusal of outdated pushes, RSS visibility, calendar imports and removal. Captures contain bearer links. Keep them private and remove staging data after rehearsal. Capture mode counts a handoff and writes real queue state, so use a fresh database for production.
4. Schedule `worker.php` once a minute through [Hostinger cron](https://www.hostinger.com/support/1583465-how-to-set-up-a-cron-job-at-hostinger/). It must use the same private directory as the public PHP scripts. The worker reserves at most ten attempts per minute and 100 per rolling 24 hours, including confirmations and failures. Mail waits when capacity runs out. The limit covers this app only. Check any other mail using the same hosting allowance. The worker cleans expired chat messages even with email switched off.
5. The current transport is PHP mail() with darksynth@cyberangels.run as From. There is no stored mailbox password. Verify sender authorization, SPF, DKIM, DMARC, privacy wording and the host’s actual limits before enabling **mail**. Test a controlled inbox before any campaign. [Hostinger’s built-in sending limits](https://www.hostinger.com/support/11393648-php-mail-limitation-explained-how-to-improve-email-delivery-with-smtp/) differ from authenticated mailbox plans. An SMTP adapter can replace the worker transport if needed. The promotion client is outbound only. Ordinary replies stay in the mailbox.
6. Review failed or stuck sending rows against the provider log. An interrupted or uncertain send stays on hold to avoid automatic duplicates. After checking, an operator with private database access can mark that delivery sent at the true handoff time or set it pending only if it never left. A failed earlier chapter blocks later ones for that reader. Take an access-controlled SQLite backup before intervention and test the restore on a separate private copy. Keep the config and vault in the backup too.

## Website copy and assets

In Hellnet, open **Website**. Import the current site.json to make revisions, or download the complete template and start from it. Sections include copy on the warrant, credits, dates, booking, signup, Minitel, composer hints and rotating CRT dispatches. Four artist records bind each station to a portrait, a dossier clip and an optional track. Choose M4A, AAC, Opus or Ogg for streaming. Full volume is the starting setting after deliberate power-on.

- **Source branch.** Put exported site.json at apps/site/site.json. Extract any new media/ or brand/ files at the repository root so the stored paths resolve. Run the tests and rebuild the deployment branch. Static labels, snapshot metadata and offline preview are then updated together.
- **Deployment branch.** A copy-only edit can be made by replacing site.json beside index.html and committing any attached media there. A served page reads that file on load. The next source build will use apps/site/site.json, so carry the revision into main too. The downloadable ZIP from the editor contains only the website JSON and the bound files attached in the editor.
- **Artwork.** The wide and tall assets live inside the torn warrant window. The narrow layout uses a closer crop at 760 CSS pixels and below. Retain the CRT and receiver control positions when replacing either device. Run node scripts/warrant-art.mjs to rebuild the supplied composites.

| Direct link | Opens |
| --- | --- |
| #earthquakes | Warrant terms and shows with ICS |
| #chat/lobby or #chat/music | Minitel channel |
| #chat/music/42 | Message 42 in music, if it exists and is still within retention |
| #badge | Hunter card and camera |
| #nw | Newsletter signup |
| #bk | Investigation slip and booking email |
| #nw-bk | Booking and newsletter signup |
| #files, #signal/I through #signal/IV, #credits, #evidence | Artist files, credits and original photo prints |

The signup form also lives below the Minitel composer. A successful request shows a confirmation prompt and hides the form until the page reloads. The email link must still be confirmed to start delivery.

## Hell Police Minitel

Set chat to true in the private config to open the two rooms. A reader can post immediately. On the first post, the server assigns the next available Guest number and remembers it for a year in that browser. Guest numbers are never reissued. A browser without that cookie gets a new number. Registered users have a separate account. A recruit types /signup [nickname] [password] to register and immediately join, or /login [nickname] [password] to return. Omit the brackets. Nicknames are unique regardless of capitalization. Use 2–20 ASCII letters, digits, hyphens or underscores. Passwords are 8–72 bytes and are masked as soon as the composer reaches the password. Cookies expire after 30 days. /reset asks once before deleting the account, sessions and posts. The nickname is immediately reusable. /mute [nickname] and /unmute affect only this browser.

Anyone can use /next for the next Earthquake or /earthquakes for all published current and upcoming dates. /music uses the public collective link. Set it in Hellnet → Shows and push team records. Replies to commands are private to the person asking. The line above the composer explains recognized commands. Complete a partial command with Tab or Space.

The terminal starts at the latest thirty messages. Go to the top to fetch the previous thirty. The copy control copies only the message text. The arrow opens a permanent fragment while that message remains in history. Posts remain available for up to seven days. The worker clears expired rows. Operators can copy, remove or mute from their protected desk. The public composer has no reporting queue. Each network is limited to five posts per thirty seconds and sixty per hour.

## Archived ARG · operator spoilers

The reel and report are hidden in the current release. The PHP vault is off by default. The earlier artist files included a short RX sentence. Read the channels highest first. Use the Roman numeral beside RX as a one-based index into the letters of the sentence and extract that letter and the next. The four resulting pairs form a passphrase. The test now checks that the public route stays closed. The server verifies its digest and serves the private note and media only after a match. There is no client-side answer check.

The rehearsal prize is the six-second Firebunker test and a note on its design. For a live drop, copy an approved MP4, WebM, MP3 or Ogg into the private directory and update the puzzle file, note and title in the private config. The default name is preview.mp4. The example in extras stays on the private source branch. To rotate the puzzle, change the four traces, adjust the instructions if necessary, replace the uppercase answer’s SHA-256 digest in the live config and the setup template, then rerun the end-to-end test. Replacing the reward alone requires no site rebuild. A recipient can copy or share a solved reward. Use a teaser cleared for fans.

## Public endpoints

- The calendar lives at /calendar.php and serves an ICS subscription. An id query selects one public show. Events use UTC, stable identifiers and folded UTF-8 lines following [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545).
- The public newsletter archive at /feed.php serves the 100 most recent syndicated issues with a stable item identifier following the [RSS 2.0 specification](https://www.rssboard.org/rss-specification).
- /hellnet/ serves the protected operator desk. Directories with private files, credentials and test artifacts never belong in the public release.

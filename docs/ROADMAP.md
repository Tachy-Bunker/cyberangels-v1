# Tales of the Dark Sinners · working roadmap

Updated 16 December 2026. One private source project, two release rhythms. The public notice board at cyberangels.run can change slowly. The four artists should be able to make a post, log a venue reply or add a chapter in Hellnet without rebuilding that site.

## Decisions and open questions

- The live bill is zombyKlr, DuskDriver.xo, HYSTEN and Tachy Bunker. Preserve spelling. Treat the extra collaborator in the June planning file as historical until the collective says otherwise.
- **Hell’s Most Wanted** is the campaign. **Tales of the Dark Sinners** is the act. **CyberAngels** issue the notices. **CyberAngel Hellnet** is the private studio. English leads. Keep useful French copy for local promoters.
- Hostinger managed Node deployment with HTTPS, PHP CGI and SQLite with a scheduled worker. The separate deployment branch also supports a conventional PHP website. No VPS dependency. The existing Exomusica site is a separate Docker deployment.
- The booking address is darksynth@cyberangels.run. Keep passwords, consent records, private working files and subscribers outside Git and outside the web root. No public admin keys.
- Use the Lyon leap-day date only as an example. No real shows, ticket links, fees, durations or subscriber counts are known.
- Proposed story chapters and logo proofs need the four artists’ approval. Confirm the use of the Karakht adaptation, individual photo credits, clip/audio clearance and Firebunker embedding rights before release.

## Direction log · 15 December

- Keep the whole public experience on one page. The CyberAngels are Hell’s police and the audience are bounty hunters. The warrant is dead only. Each new recruit unintentionally helps fill the show.
- Limit typography to Firebunker and VT323 across the page, the studio, artwork and badge.
- Build the primary interaction into the artwork. Four radio signals open the artist dossiers. Collect all four to read the sealed memo and print a bounty badge. See [the design notes](DESIGN.md) for future experiments.
- Source belongs in the private [Tachy-Bunker/cyberangels-v1 repository](https://github.com/Tachy-Bunker/cyberangels-v1). Keep deployment separate from the source branch.

- Add calendar downloads, an opt-in newsletter feed and a short-lived text chat for the crowd. Make a reward for close reading separate from the basic badge. Keep unreleased media outside the site.
- The collective chose VT323 after comparing two rounds of alternatives. Keep the comparison sheet outside the product.

## Delivery sequence

### 01 · Identity and story

- [x] Review the western posters, smoke typography, Firebunker, four CRT loops, title and promo cuts, group photographs, press selects and production notes.
- [x] Draw paired marks, publish a size proof, write the English copy bank and reconcile the stage notes.
- [x] Prepare twelve CyberAngels and twelve Dark Sinners concepts with symbol and wordmark SVGs. [Compare the logo studies](../brand/choices.html).
- [x] Refine CA-01 and CA-02 with floating halos, and expand DS-01, DS-04 and DS-12 with three optional four-artist layouts. [Compare the refined shortlist](../brand/refinements.html).
- [x] Apply CA-19 Rotary halo and DS-19 Four outlaws to the warrant, hunter card and Hellnet artwork.
- [ ] Have each artist check their bio, credits and preferred portrait. Decide whether 2333 belongs in the story.

### 02 · Public case file

- [x] Make the first screen identify the act, play the promo on request and lead to four interactive files.
- [x] Link confirmed shows, mailing-list consent, story signup and a clear booking route.
- [x] Check small screens, keyboard use, still-image fallback and reduced motion.
- [ ] Collect official listening and social links, an approved live reel, validated rider and downloadable press kit.

- [x] One-page warrant, four radio channels, optional synthesized call signs, private alias badge and a separate ARG with a server-side media reward.
- [x] ICS for confirmed shows and individual dates. RSS for approved public issues. Test calendar time conversion, privacy boundaries and the puzzle with local fixtures.
- [x] Public text chat, case-insensitive nickname registration, immediate sign-in, /login, /help, /?, /logout, account deletion and immediate nickname reuse, lobby and music, deletion, temporary muting, time limits and retention cleanup.
- [x] Add /next, /earthquakes and /music for guests and signed-in recruits. Keep the music link editable from Hellnet.
- [ ] Enter the collective listening link after release.
- [ ] Approve the four fictional signal assignments, decide on the first private tape and assign chat moderation coverage before opening the room.

### Porch revision

- [x] Sketch the wide and portrait compositions. Keep the sketches in the design record. Build a stock-photo prototype. After reviewing it, switch the environment to two generated plates. Mask the original Karakht photo into both, matching the light and retaining the original grain.
- [x] Move the desktop terminal below the poster. Keep the road and burning town open to the right, with the stairs off the deck and a short rail. Place the CRT, radio and papers on the vertical tabletop in portrait.
- [x] Set warrant No. DCLXVI and a fictional bounty of DCLXVI Cinders. Add the minted flame, hunter card download, and booking and signup links.
- [x] Add rotating dispatches, drag tuning, CRT portraits, thirty-message history and direct links. Remove public account tags and replace the report action with text copy. Assign Guest numbers on first post.
- [x] Add the Website editor, full JSON template and attached media export.
- [ ] Choose the patrol’s appearance from the lore concepts.
- [x] Shift the palette from orange to charcoal, bone and deep red. Angle both devices, rebuild the application and contact slips, and break up the button outlines.

### Floating warrant revision

- [x] Remove the porch, wall and evidence player. Bring back large warrant typography and give CyberAngels an issuer line.
- [x] Frame the original band photo in a torn window over a burning ghost town. Increase red flames, heavy fog and magenta neon. Use the same light on the paper, CRT preview and dialog borders.
- [x] Turn Karakht’s photos into clickable Evidence prints. Build a larger parabolic radio with brighter controls and power-on through tuning.
- [x] Remove public reel, case and report links and chat commands. Place RSS beside the newsletter titles and keep the composer clear above the sender.
- [x] Master and bind the four artist-supplied radio tracks. Seed independent random offsets and keep each station on a loop.
- [ ] Listen to the four public streams together during a rehearsal.

### 03 · Working studio

- [x] Windows build and portable workspace. Custom formats, multi-page artwork, photo, soundtrack and video import, motion, still and clip export.
- [x] Animate the CA-19 halo dots in motion previews, WebM clips and full movies.
- [x] Search Markdown lore, reuse lines, compose newsletter designs, log social posts, track bookings and manage confirmed shows.
- [x] Shared access for four operators, revision checks and queue reporting. Keep full-size working media portable.
- [ ] Test handoffs on macOS, Linux and Android. Evaluate native packaging, collaborative media storage and an MP4 render path after sample projects.

### 04 · Mail, rehearsal and launch

- [x] Confirm addresses, support opt-out, send one-off issues and replay story chapters in sequence. Enforce rolling caps across all messages and test without external mail.
- [ ] Verify Hostinger plan, PHP extensions and cron. Rehearse on a private staging copy with four separate accounts. Check mail authentication, sender identity and data handling with the owner.
- [ ] Test delivery to controlled inboxes only after approval. Verify unsubscribe and recovery from backups. Finalize the privacy notice and retention plan.
- [x] Select the private Tachy-Bunker repository and a dedicated hostinger deployment branch.
- [x] Connect Hostinger to GitHub auto-deploy and give the configured Node entry point a production listener.
- [x] Verify the live warrant, four seekable radio streams, calendar, RSS and Hellnet sign-in on Hostinger.
- [ ] Configure the persistent PHP workspace on Hostinger. The live team API reports that its workspace has not been configured.
- [ ] Switch on live mail after rehearsal. Log first real booking, release and subscriber journey.

## Each campaign

1. **Hold** — owner records venue, city, time zone, offer, technical needs and next follow-up. Obtain written confirmation and the announcement embargo.
2. **Announce** — publish the confirmed listing with local time and ticket URL. Make the wanted poster, portrait carousel and vertical clip. Check every crop and credit.
3. **Remind** — log the actual social URL and time. Send time-sensitive news as a broadcast. Reserve story slots for evergreen material.
4. **Report** — file a witness photo and incident report after the set. Record permissions, attendance if known, next lead and lessons. Never backfill an expired ticket call into a new subscriber’s story.

Keep this list current with each release. An implementation check means tested locally. Approval, production delivery and deployment have their own checks.

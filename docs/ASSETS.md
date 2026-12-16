# Media ledger

The project carries media selected for publication, source textures and the editable composition script. Do not commit the reference mood boards, old PDF, contacts, unedited archive or mailbox credentials.

| Source | Working material | Use |
| --- | --- | --- |
| Karakht 1000030713 | media/713.webp and brand/road.png | Original group still and masked silhouettes in the fictional road artwork. Credit Karakht. |
| Karakht 1000030716 and 1000030718 | media/716.webp and media/718.webp | Group stills for alternate layouts. The separately named low-angle photo repeats 718. |
| Press Photos 2512, 2462, 2559, 2497 | media/artist | DuskDriver.xo, HYSTEN, Tachy Bunker, zombyKlr respectively. Confirm credit. |
| IMG_2526, hysten logo crt, IMG_2601, zombyKlr logo | media/artist | Five-second silent loops from one second in. |
| tlds promo test1 | media/transmission.mp4 | Original short promo cut with sound, compressed for the web. Keep it labelled as a test until cleared. |
| eeev | extras/preview.mp4 | First private ARG reward. Copy to the private directory only. |
| country wanted posters rough inspo, type in hell inspo | Reference only | Title pacing, print hierarchy, smoke and negative space. |
| Firebunker-Regular.ttf | media | User-supplied original. Wordmark outlines are generated locally. |
| Performance design, 29 June 2026 | docs/BOOKING.md | Internal historical leads and technical questions. |

## Porch plates and working files

| Source | Use |
| --- | --- |
| [Campfire Flames](https://commons.wikimedia.org/wiki/File:Campfire_Flames.jpg), Free Nature Stock, CC0 | Flame plates masked and repeated around the tower bases. |
| [Weathered Planks](https://polyhaven.com/a/weathered_planks), Dimitrios Savva and Dario Barresi, CC0 | Reoriented and tinted for the siding, deck, roof, steps and rails. |
| [Rock Face](https://polyhaven.com/a/rock_face), Greg Zaal and Dario Barresi, CC0 | Stone color and grain on ground, paper and dialog edges. |
| [Bodie church](https://www.loc.gov/pictures/item/2013632944/), Carol M. Highsmith via the Library of Congress | Masked, recolored and scaled into the burning town. No known restrictions on publication per the collection record. |
| [Sunset after the Witch Creek Fire](https://commons.wikimedia.org/wiki/File:Firesunset2edit.jpg), Durova, public domain | Smoke and clouds in the hand-composited alternate road plate. |
| [Minitel 1](https://commons.wikimedia.org/wiki/File:Minitel_1.JPG), Mikaël Restoux, [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) | Cropped, colored and angled in the photographic porch prototype. |
| [Older AMFM radio](https://commons.wikimedia.org/wiki/File:Older_AMFM_radio.jpg), Dsw4 | Grille crop, tinted and overlaid in the radio body. Released into the public domain by the photographer. |

The first two built-in ImageGen [composition sketches and prompts](sketches/README.md) remain in documentation. After reviewing the stock prototype, the collective opened up ImageGen for the final setting. The two empty [production plate prompts](sketches/PRODUCTION.md) reproduce the direction for the environment. The four people were cut from the original Karakht 713 JPEG. The compositing script retains the same photographed figures, tonal detail and grain, adding matched direction of light, fog and shadows. Source plates and the original stay in brand/sources/ on the private branch.

Run node scripts/porch-composite.mjs to rebuild the final wide and portrait WebPs. The earlier node scripts/porch.mjs makes the separate studio road artwork and two working porch prototypes. The layout uses the final composites underneath HTML for the labels, screen and controls. The Hostinger archive carries the resulting WebPs.

For another production pass, shoot the monitor, keyboard and tabletop from a consistent eye position and a single warm source from the street side. A practical set photo can replace the illustrated props in the base plates. Keep dates and case copy out of the picture and retain the keyboard and radio face positions so their controls line up. Use a dark paper cutout as a reference mask for the four figures and follow their feet when rebuilding the shadows.

## Radio masters

The four artist-supplied station files in `extras/` are working inputs. Run `node scripts/master-radio.mjs` with FFmpeg on the path to rebuild the streaming copies. The script applies a loudness-matching gain and a peak limiter, then measures the decoded 128 kb/s Opus copies. The website and Hellnet Website template reference the streaming copies.

| Station | Public stream | Integrated loudness | True peak |
| --- | --- | ---: | ---: |
| I · zombyKlr | media/radio/zomby.opus | −11.0 LUFS | −3.1 dBTP |
| II · Tachy Bunker | media/radio/tachy.opus | −11.1 LUFS | −1.2 dBTP |
| III · HYSTEN | media/radio/hysten.opus | −11.2 LUFS | −1.7 dBTP |
| IV · DuskDriver.xo | media/radio/dusk.opus | −11.2 LUFS | −1.1 dBTP |


## Floating warrant

The current site uses a separate burning-town plate and a transparent receiver made with built-in ImageGen. The original source group photo is preserved in the compositing script, shared with the earlier porch plate. The screen and keyboard are a masked crop of the earlier Minitel. Both Evidence prints use Karakht’s supplied photos.

Run node scripts/warrant-art.mjs to rebuild media/warrant-wide.webp, media/warrant-tall.webp, media/minitel.webp and media/receiver.webp. Source images remain in brand/sources/ and are excluded from the deploy archive. The CSS applies print grain, neon edges and phosphor to the live interface. The full [generation prompts](sketches/WARRANT.md) are recorded separately. The playable tape remains in the source archive.

# Photo brief for purpose-made images (#156)

Two briefs. The **new-photo brief** is proposed, not agreed (the owner has not yet said where purpose-made images come from). The **found-photo brief** (below) was agreed on 2026-12-17 (decision 0060) for photos that already exist on iNaturalist. Use them when a quantity has no image in the pool that passes `selection.json`, so an image has to be made for the measurement. Written for Douglas-fir `branch-insertion` first; the same rules serve any architecture angle (bracken `pinna-insertion` after its protocol exists, #51).

## Why photos, not sheets
Identification photos and herbarium sheets are made to name a plant, not to show its 3D architecture. A pressed shoot is flattened, often folded back on itself (decisions 0024, 0054), and a whorl of branches lies in one plane only after pressing. Of 111 Douglas-fir pool images, 0 passed (MEASUREMENT-SPECIES.md). So the protocol below fixes the image to fit the measurement; see FINDINGS 2026-12-16 (#156).

## Brief (Douglas-fir `branch-insertion`)
1. **Subject:** a young tree, or the top of a crown, with the leader and at least 3 first-order branch bases clear. Leader not forked or broken. One tree per image. Say in the note if it is a planted or wild tree.
2. **View:** camera level with the whorl, side-on, so branches leave the stem to the left and right. From below, angles are foreshortened. Where a whorl hides a branch, take a second image after turning 90 degrees round the stem (same tree, same `occurrence`).
3. **Background:** sky, a plain sheet, or a cloth held behind the leader. No other trees through the crown.
4. **Scale and level:** a ruler or a 30 cm stick laid against the stem, plus a plumb line or a level phone visible in frame, so the stem's true vertical can be set. Angles are measured from the leader, so a tilted stem is corrected, not rejected.
5. **Size:** at least 2000 px on the long side, in focus, the proximal third of each branch unobstructed.
6. **Record with each image:** date, place (coordinates or a named site), height of the leader if known, photographer, and the licence.
7. **Licence:** CC0 or CC BY 4.0 only, as for every image here. Upload to iNaturalist (it joins the GBIF pool and gets an occurrence id) or put it in a repo folder with a rights line.

For a pressed or cut shoot instead of a living tree, the model is the Weichselia reticulata study (Blanco-Moreno et al. 2019, PLoS ONE 14(6), PMC6597107, CC BY 4.0): frond or pinna photographed with a ruler in frame, then angles read in ImageJ from scale-calibrated images. That paper is a protocol model and a rough range cross-check only: it measures a fossil fern and living fern pinnae, not conifers, and reports pinnule insertion angles that fall from about 130-100 degrees at the base to 60-50 at the apex. Nothing from it becomes a token value. The figures above come from the paper's text; its supplement tables were not read.

## Brief for found photos (iNaturalist, agreed 2026-12-17, decision 0060)
Purpose-made photos take time the owner may not have, so existing CC0 or CC BY iNaturalist photos are screened first. A found photo was not taken for this measurement, so the brief drops what only a photographer can supply and keeps what the image itself must show. A photo passes only if all hold:
1. **Leader visible**, not forked or broken, and the stem near-vertical in frame (a lean of about 10 degrees is read off the stem, not rejected).
2. **Side-on**: branches leave the stem to its left and right, camera roughly level with the crown, not looking steeply up or down.
3. **3 or more clear branch bases**, each with its proximal third unobstructed (same counting rule as below).
4. **One tree, one species** (Pseudotsuga menziesii as far as the image shows), CC0 or CC BY.
5. Large enough that a branch base spans at least about 30 px at 1024 px width.

Dropped for found photos: the ruler or stick, the plumb line, the plain background and the second view. Without scale the image gives angles only, never lengths; without a plumb line the vertical is the stem itself (the measurement is relative to the leader, see item 4 above). Nothing else in `selection.json` changes, and the new-photo brief above is unchanged.

### Screening result (2026-12-17)
Pool: 104 observations (172 photos, first two of each) of Pseudotsuga menziesii (taxon 48256), licence cc0 or cc-by, not captive, found by tag or description words (sapling, seedling, young, juvenile, branches, planted, regeneration, tree form), after the 111 images of #51 were set aside. Screened by eye at `large` (1024 px) in contact sheets. About 12 of 172 looked usable and 6 looked likely, so roughly 3-7 percent, matching the 5 percent seen earlier. Most images are cones, needles, bark, ground-level seedlings or tangled stands. Needs a closer look at full size before any landmarking; none has been measured.

| Likelihood | Photo | Observation | Licence | Note |
|---|---|---|---|---|
| likely | [231070709](https://inaturalist-open-data.s3.amazonaws.com/photos/231070709/large.jpg) | [135476324](https://www.inaturalist.org/observations/135476324) | CC0 | tree top against sky, whorls side-on, West Vancouver BC |
| likely | [231070730](https://inaturalist-open-data.s3.amazonaws.com/photos/231070730/large.jpg) | 135476324 | CC0 | same tree, second view, taller crop |
| likely | [504131047](https://inaturalist-open-data.s3.amazonaws.com/photos/504131047/large.jpg) | [280677857](https://www.inaturalist.org/observations/280677857) | CC BY | open-grown tree, leader and whorls side-on, Wyoming; research grade not reached (needs_id) |
| likely | [696631178](https://inaturalist-open-data.s3.amazonaws.com/photos/696631178/large.jpg) | [380764591](https://www.inaturalist.org/observations/380764591) | CC BY | young sapling, leader, few branch pairs, Czechia |
| likely | [2378091](https://inaturalist-open-data.s3.amazonaws.com/photos/2378091/large.jpg) | [1939774](https://www.inaturalist.org/observations/1939774) | CC0 | young tree, leader, side-on, Hood Mountain CA |
| likely | [28632176](https://inaturalist-open-data.s3.amazonaws.com/photos/28632176/large.jpg) | [18699789](https://www.inaturalist.org/observations/18699789) | CC BY | wilding sapling on a rock, leader and side branches, New Zealand |
| maybe | [504131022](https://inaturalist-open-data.s3.amazonaws.com/photos/504131022/large.jpg) | 280677857 | CC BY | same tree as above, wider; branch bases small |
| maybe | [91227048](https://inaturalist-open-data.s3.amazonaws.com/photos/91227048/large.jpg) | [57204745](https://www.inaturalist.org/observations/57204745) | CC BY | close view of a leader with one whorl; few bases |
| maybe | [148948584](https://inaturalist-open-data.s3.amazonaws.com/photos/148948584/large.jpg) | [90146521](https://www.inaturalist.org/observations/90146521) | CC BY | young tree, foliage hides some bases |
| maybe | [109588490](https://inaturalist-open-data.s3.amazonaws.com/photos/109588490/large.jpg) | [67773989](https://www.inaturalist.org/observations/67773989) | CC BY | trunk with 2-3 branch bases, leader out of frame |
| maybe | [14903674](https://inaturalist-open-data.s3.amazonaws.com/photos/14903674/large.jpg) | [10675249](https://www.inaturalist.org/observations/10675249) | CC BY | small sapling on rock, 1-2 branch pairs |
| maybe | [8088028](https://inaturalist-open-data.s3.amazonaws.com/photos/8088028/large.jpg) | [6411127](https://www.inaturalist.org/observations/6411127) | CC0 | small tree in open, crown mostly foliage |

That is 6 likely photos on 5 trees and 6 maybes on 5 trees: not yet the 10-15 distinct trees wanted. The two views of one tree count once toward the "5 images" of #156 unless a protocol says otherwise. Next step to reach 10-15: widen the pool (more tag words, annotations, or a second page of the same queries) and screen again; that needs the owner's go-ahead for further downloads.

## Which branches count
Whorled branches overlap in a side view. Count a branch only if its base is on the near or far side of the stem (not hidden behind it) and its proximal third is unobstructed; at most the 3 clearest per whorl; name the whorl (counted from the leader) in the note.

## Not covered
Needle insertion (3D, MEASUREMENT-SPECIES.md). A landmark protocol with unit tests, which waits on the first agreed image.

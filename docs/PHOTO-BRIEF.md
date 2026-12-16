# Photo brief for purpose-made images (#156)

Proposed, not agreed: the owner has not yet said where images come from. Use it when a quantity has no image in the pool that passes `selection.json`, so an image has to be made for the measurement. Written for Douglas-fir `branch-insertion` first; the same rules serve any architecture angle (bracken `pinna-insertion` after its protocol exists, #51).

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

## Which branches count
Whorled branches overlap in a side view. Count a branch only if its base is on the near or far side of the stem (not hidden behind it) and its proximal third is unobstructed; at most the 3 clearest per whorl; name the whorl (counted from the leader) in the note.

## Not covered
Needle insertion (3D, MEASUREMENT-SPECIES.md). A landmark protocol with unit tests, which waits on the first agreed image.

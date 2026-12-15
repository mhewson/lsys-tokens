# Releasing and archiving on Zenodo

Each tagged GitHub release is archived on Zenodo, which mints a DOI. Zenodo reads `.zenodo.json` (it wins over `CITATION.cff`), so keep the title, creators, licence and keywords there equal to `CITATION.cff`.

## One-time (owner, already done 2026-12-15)
1. Sign in at zenodo.org with GitHub, open Account > GitHub, and switch on `mhewson/lsys-tokens`.

## Each release
1. Bump `version` and `date-released` in `CITATION.cff` (and `package.json` if it moves), and add the `docs/CHANGELOG.md` entry. Merge to `main`; `npm run all` must pass.
2. **Owner:** on GitHub, Releases > Draft a new release, new tag `vX.Y.Z` on `main`, title and notes from the changelog, Publish. Claude does not create releases.
3. Zenodo archives the release within a few minutes. **Owner:** open the new record on Zenodo and check title, creators, licence and files.
4. **First release only:** Zenodo shows two DOIs. The *concept DOI* always resolves to the latest version; each release also has its own *version DOI*. Tell Claude the concept DOI. A follow-up PR then:
   - adds `identifiers: [{type: doi, value: 10.5281/zenodo.NNNN}]` to `CITATION.cff` and `doi:` at the top level,
   - replaces the "no DOI yet" text in `docs/START-HERE.md` and the badge placeholder in `README.md` with the DOI badge and citation (`https://doi.org/10.5281/zenodo.NNNN`),
   - adds the DOI to the `LICENCE-AND-CITATION.txt` text in the tables target (a dist change, so a schema bump).
5. Later releases need no DOI edits: cite the concept DOI, or the version DOI for an exact version.

Never write a DOI into the repo before Zenodo has minted it.

"""External Darwin Core archive adapter: someone else's DwC-A -> occurrence records.

The archive is saved byte for byte in sources/dwca/. normalize() keeps only rows of the
taxa we model and copies every Darwin Core field we carry (dwc.USED) unchanged. A row's taxon is
resolved by name (resolve()): the archive's acceptedNameUsage when it has one, so a synonym of our
species counts and a name the herbarium files under another species does not; scientificName only
when no accepted name is given. normalize() prints the names it could not resolve, conflicts,
synonyms and near-miss spellings instead of skipping them silently (docs/DECISIONS.md 0031). Every other
term in the archive must be listed in NOT_CARRIED, so nothing is dropped silently: a new
term in a refreshed archive stops normalize until someone decides what to do with it.
check/dwca_roundtrip.py compares the input rows with our darwin-core export."""
import csv, difflib, io, json, re, xml.etree.ElementTree as ET, zipfile
from .common import SOURCES, http_get, manifest, now, record, ref, write_manifest
from .dwc import USED as DWC_USED
from .gbif import SPECIES, slug

NAME, CODE = "dwca", "uwb"
URL = "https://ipt.pnwherbaria.org/archive.do?r=uwb"
FILE = "dwca-uwb.zip"
NS = {"t": "http://rs.tdwg.org/dwc/text/"}
# Terms in the archive we do not carry, by local name. Decided per term; see docs/DECISIONS.md 0013.
NOT_CARRIED = [
    "type", "modified", "language", "license", "rightsHolder", "institutionID", "collectionID",
    "collectionCode", "ownerInstitutionCode", "informationWithheld", "dataGeneralizations",
    "dynamicProperties", "catalogNumber", "recordNumber", "recordedBy", "reproductiveCondition",
    "establishmentMeans", "otherCatalogNumbers", "occurrenceRemarks", "fieldNumber",
    "startDayOfYear", "endDayOfYear", "year", "month", "day", "verbatimEventDate", "habitat",
    "higherGeography", "country", "county", "locality", "minimumElevationInMeters",
    "maximumElevationInMeters", "verbatimElevation", "minimumDepthInMeters", "maximumDepthInMeters",
    "verbatimDepth", "geodeticDatum", "coordinateUncertaintyInMeters", "verbatimCoordinates",
    "georeferencedBy", "georeferenceSources", "georeferenceRemarks", "identificationQualifier",
    "typeStatus", "identifiedBy", "dateIdentified", "identificationReferences",
    "identificationRemarks", "acceptedNameUsage", "higherClassification", "phylum", "class",
    "order", "specificEpithet", "infraspecificEpithet", "scientificNameAuthorship",
    "vernacularName", "nomenclaturalCode",
]


def local(term):
    return re.split(r"[/#]", term)[-1]


def read_archive(path):
    """Core rows of a DwC-A as dicts keyed by term local name (plus 'id' for the core id),
    following its meta.xml. Also used by the round-trip check."""
    z = zipfile.ZipFile(path)
    core = ET.fromstring(z.read("meta.xml")).find("t:core", NS)
    delim = core.get("fieldsTerminatedBy", ",").replace("\\t", "\t")
    quote = core.get("fieldsEnclosedBy", "")
    reader = csv.reader(io.StringIO(z.read(core.find("t:files/t:location", NS).text.strip()).decode(core.get("encoding", "UTF-8")), newline=""),
                        delimiter=delim, quotechar=quote or None, quoting=csv.QUOTE_MINIMAL if quote else csv.QUOTE_NONE)
    rows = list(reader)[int(core.get("ignoreHeaderLines", "0")):]
    cols = {int(core.find("t:id", NS).get("index")): "id"}
    cols |= {int(f.get("index")): local(f.get("term")) for f in core.findall("t:field", NS) if f.get("index")}
    return list(cols.values()), [{n: r[i] if i < len(r) else "" for i, n in cols.items()} for r in rows if r]


def binomial(name):
    """'Genus epithet' of a scientific name (authorship, rank and infraspecific parts dropped), or None
    for a blank, genus-only or cultivar-style name."""
    w = name.replace("\u00d7", "").split()
    return f"{w[0]} {w[1]}" if len(w) >= 2 and w[0][:1].isupper() and re.fullmatch(r"[a-z]+(-[a-z]+)*", w[1]) else None


def resolve(row):
    """(species or None, how) for one archive row. how is 'acceptedNameUsage', 'scientificName'
    (no accepted name given), or None when the row has no usable name at all."""
    accepted = binomial(row.get("acceptedNameUsage", ""))
    if accepted:
        return (accepted if accepted in SPECIES else None), "acceptedNameUsage"
    sci = binomial(row.get("scientificName", ""))
    return ((sci if sci in SPECIES else None), "scientificName") if sci else (None, None)


def species_of(row):
    return resolve(row)[0]


def report(rows):
    """Lines about names a reader should look at: imported synonyms and infraspecific names, our names
    the archive files elsewhere, names with no accepted name, and spellings close to ours."""
    lines, seen = [], {}
    for r in rows:
        sci, acc = r.get("scientificName", ""), r.get("acceptedNameUsage", "")
        seen.setdefault((sci, acc), resolve(r))
    def add(title, items):
        if items:
            lines.append(f"  {title} ({len(items)}): " + "; ".join(sorted(items)))
    add("imported via accepted name, scientificName differs", [f"{s} -> {a}" for (s, a), (sp, how) in seen.items()
        if sp and how == "acceptedNameUsage" and binomial(s) != sp])
    add("imported below species (counted as the species)", [s for (s, a), (sp, _) in seen.items()
        if sp and len((a or s).split()) > 2 and binomial(a or s) == sp and (a or s) != sp])
    add("our species name, but the archive accepts another (not imported)", [f"{s} -> {a}" for (s, a), (sp, how) in seen.items()
        if not sp and binomial(s) in SPECIES])
    add("no accepted name, scientificName not ours (unresolved, not imported)", [s or "(blank)" for (s, a), (sp, how) in seen.items()
        if not sp and not binomial(a) and binomial(s) not in SPECIES])
    near = set()
    for (s, a), (sp, _) in seen.items():
        for n in {binomial(s), binomial(a)} - {None} if not sp else ():
            close = difflib.get_close_matches(n, SPECIES, n=1, cutoff=0.85)
            if close and close[0] != n:
                near.add(f"{s or a} (close to {close[0]})")
    add("spelled close to one of our species (not imported; check for a misspelling)", near)
    return lines


def gbif_keys():
    """GBIF backbone key of each of our species, from the gbif snapshot's species/match responses."""
    d = SOURCES / "gbif"
    return {s: str(json.load(open(d / f"match_{slug(s)}.json", encoding="utf-8"))["usageKey"]) for s in SPECIES}


def fetch():
    d = SOURCES / NAME
    d.mkdir(parents=True, exist_ok=True)
    http_get(URL, d / FILE)
    eml = ET.fromstring(zipfile.ZipFile(d / FILE).read("eml.xml"))
    text = lambda path: " ".join((eml.findtext(path) or "").split()) or None
    rights, citation = eml.find(".//intellectualRights//ulink"), text(".//additionalMetadata//citation")
    version = re.search(r"Version ([0-9]+(?:\.[0-9]+)*)", citation or "")
    write_manifest(NAME, url=URL, iss=text(".//dataset/title"), version=f"{CODE} v{version.group(1)}" if version else CODE,
                   retrieved=now(), files=[FILE], license=rights.get("url") if rights is not None else None,
                   citation=citation)


def normalize():
    m = manifest(NAME)
    cols, rows = read_archive(SOURCES / NAME / m["files"][0])
    unknown = [c for c in cols if c != "id" and c not in DWC_USED and c not in NOT_CARRIED]
    if unknown:
        raise SystemExit(f"dwca: terms neither carried nor listed in NOT_CARRIED: {unknown}")
    out, keys = [], gbif_keys()
    for r in rows:
        s, how = resolve(r)
        if not s:
            continue
        dwc = {k: r.get(k, "") for k in DWC_USED}
        out.append(record(f"occurrence.dwca-{CODE}-{r['id']}", f"{s} {dwc['eventDate'][:10]}".strip(),
            "occurrence", value=dwc["occurrenceID"] or r["id"], vtype="dwc-occurrence",
            sources=[{"system": "DwC-A", "id": r["id"], "iri": m["url"]}],
            iss=dwc["institutionCode"] or m["iss"], iat=(r.get("modified") or m["retrieved"])[:10],
            retrieved=m["retrieved"], context={"taxon": ref("taxon." + s.lower().replace(" ", "-")), "gbifTaxonKey": keys[s],
                     "taxonMatch": {"by": how, "name": r.get(how, "")}, "dwc": dwc}))
    print(f"dwca: {len(out)} of {len(rows)} rows resolved to our taxa by name")
    for line in report(rows):
        print(line)
    return out

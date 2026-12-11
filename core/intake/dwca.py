"""External Darwin Core archive adapter: someone else's DwC-A -> occurrence records.

The archive is saved byte for byte in sources/dwca/. normalize() keeps only rows of the
taxa we model and copies every Darwin Core field we carry (dwc.USED) unchanged. Every other
term in the archive must be listed in NOT_CARRIED, so nothing is dropped silently: a new
term in a refreshed archive stops normalize until someone decides what to do with it.
check/dwca_roundtrip.py compares the input rows with our darwin-core export."""
import csv, io, re, xml.etree.ElementTree as ET, zipfile
from .common import SOURCES, http_get, manifest, now, record, ref, write_manifest
from .dwc import USED as DWC_USED
from .gbif import SPECIES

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


def species_of(row):
    name = row.get("scientificName", "")
    return next((s for s in SPECIES if name == s or name.startswith(s + " ")), None)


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
    out = []
    for r in rows:
        s = species_of(r)
        if not s:
            continue
        dwc = {k: r.get(k, "") for k in DWC_USED}
        out.append(record(f"occurrence.dwca-{CODE}-{r['id']}", f"{s} {dwc['eventDate'][:10]}".strip(),
            "occurrence", value=dwc["occurrenceID"] or r["id"], vtype="dwc-occurrence",
            sources=[{"system": "DwC-A", "id": r["id"], "iri": m["url"]}],
            iss=dwc["institutionCode"] or m["iss"], iat=(r.get("modified") or m["retrieved"])[:10],
            retrieved=m["retrieved"], context={"taxon": ref("taxon." + s.lower().replace(" ", "-")), "dwc": dwc}))
    return out

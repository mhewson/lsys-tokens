"""Darwin Core adapter: TDWG term list (CSV) -> field records for the terms we use."""
import csv
from .common import SOURCES, http_get, manifest, now, record, write_manifest

NAME = "dwc"
URL = "https://raw.githubusercontent.com/tdwg/dwc/master/vocabulary/term_versions.csv"
ISS = "tdwg/dwc"
# Terms our occurrence records carry, in export column order (occurrenceID first: it is the row id).
USED = ["occurrenceID", "basisOfRecord", "scientificName", "taxonID", "taxonRank", "kingdom",
        "family", "genus", "countryCode", "stateProvince", "decimalLatitude",
        "decimalLongitude", "eventDate", "institutionCode",
        # Rights travel with each record (#36): dcterms terms, in the DwC term list as recommended.
        "license", "rightsHolder", "bibliographicCitation"]


def fetch():
    http_get(URL, SOURCES / NAME / "dwc_terms.csv")
    write_manifest(NAME, url=URL, iss=ISS, version="term_versions.csv @ master", retrieved=now(),
                   files=["dwc_terms.csv"])


def normalize():
    m = manifest(NAME)
    rows = {r["term_localName"]: r for r in csv.DictReader(open(SOURCES / NAME / m["files"][0], encoding="utf-8"))
            if r["status"] == "recommended"}
    return [record(f"field.dwc.{n}", rows[n]["label"], "field", value=rows[n]["term_iri"], vtype="iri",
                   definition=rows[n]["definition"], sources=[{"system": "DwC", "id": n, "iri": rows[n]["term_iri"]}],
                   iss=ISS, iat=rows[n]["issued"], retrieved=m["retrieved"], context={"column": i})
            for i, n in enumerate(USED)]

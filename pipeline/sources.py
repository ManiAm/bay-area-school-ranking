"""Pinned release inputs. Update URLs and reporting years when CDE releases new files."""
from urllib.parse import urlencode
CDE = "https://www3.cde.ca.gov/demo-downloads/"
DASH = "https://www3.cde.ca.gov/researchfiles/cadashboard/"
CAASPP = "https://caaspp-elpac.ets.org/caaspp/researchfiles/"
PRIVATE_EXPORT = "https://sd.cde.ca.gov/schooldirectory/Export?" + urlencode({
    "exportType":"ADVS","format":"T","tab":"0",
    "reqURL":"/schooldirectory/ExportSelect?simpleSearch=N&search=2&status=1%2C2&order=1&qsc=3205&qdc=3205&sax=true",
    "sax":"true", **{f"sd{i}":"on" for i in (1,4,5,6,7,15,17,18,23,24,25,26,50,51,52)}
})
FILES = {
    "directory.txt":"https://sd.cde.ca.gov/schooldirectory/report?rid=dl1&tp=txt",
    "private-directory.txt":PRIVATE_EXPORT,
    "private26.xlsx":"https://www.cde.ca.gov/ds/si/ps/documents/privateschooldata2526.xlsx",
    "staff26.txt":CDE+"staff/strat2526.txt",
    "tamo25.txt":CDE+"tamo/tamo2425.txt",
    "college24.txt":CDE+"cgr/cgr12mo24.txt",
    **{f"caaspp{y}.zip":CAASPP+f"sb_ca20{y}_1_csv_v1.zip" for y in (24,25,26)},
    **{f"cci{y}.txt":DASH+f"ccidownload20{y}.txt" for y in (24,25,26)},
    **{f"science{y}.txt":DASH+f"sciencedownload20{y}.txt" for y in (25,26)},
    **{f"suspension{y}.txt":CDE+"discipline/"+f"suspension{y}"+("-v2" if y==25 else "")+".txt" for y in (24,25,26)},
    **{f"abs{y}.txt":CDE+"attendance/"+f"chronicabsenteeism{y}"+("-v2" if y in (25,26) else "")+".txt" for y in (24,25,26)},
    **{f"grad{y}.txt":CDE+"acgr/"+f"acgr{y}"+("-v2" if y==26 else "")+".txt" for y in (24,25,26)}
}
SOURCES = {
 "directory": ["CDE Public Schools Directory","https://www.cde.ca.gov/ds/si/ds/pubschls.asp"],
 "private": ["CDE Private School Affidavits and directory","https://www.cde.ca.gov/ds/si/ps/"],
 "caaspp": ["CAASPP Research Files (Smarter Balanced, all students)","https://caaspp-elpac.ets.org/caaspp/ResearchFileListSB?lstCounty=00&lstDistrict=00000&lstTestType=B&lstTestYear=2026"],
 "science": ["California School Dashboard Science Indicator","https://www.cde.ca.gov/ta/ac/cm/sciencedatafiles.asp"],
 "cci": ["California School Dashboard College/Career Indicator","https://www.cde.ca.gov/ta/ac/cm/ccidatafiles.asp"],
 "college": ["CDE 12-month College-Going Rate","https://www.cde.ca.gov/ds/ad/filescgr12.asp"],
 "abs": ["CDE Chronic Absenteeism Data (K–12)","https://www.cde.ca.gov/ds/ad/filesabd.asp"],
 "suspension": ["CDE Suspension Data","https://www.cde.ca.gov/ds/ad/filessd.asp"],
 "grad": ["CDE Four-Year Adjusted Cohort Graduation Data","https://www.cde.ca.gov/ds/ad/filesacgr.asp"],
 "staff": ["CDE Student/Staff Ratios","https://www.cde.ca.gov/ds/ad/filesstrat.asp"],
 "tamo": ["CDE Teaching Assignment Monitoring Outcomes","https://www.cde.ca.gov/ds/ad/filestamo.asp"],
}

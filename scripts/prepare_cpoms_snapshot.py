#!/usr/bin/env python3
"""Prepare a private dashboard snapshot from a CPOMS Full Export workbook.
Never commit input or output; run locally or within an access-controlled environment.
Requires openpyxl. Set CPOMS_LEARNER_KEY_SECRET to a stable private random secret.
"""
import argparse, collections, datetime, hashlib, hmac, json, os, re, unicodedata
from pathlib import Path
from openpyxl import load_workbook

TOP = {"Behaviour": ("Behavior ES", "Behavior SEC"), "SEL": ("Social Emotional ES", "Social Emotional Concerns SEC")}
TAX = {
    "Behaviour": ["Classroom (Behavior)", "Home (Behavior)", "Inappropriate Use of Technology (ES)", "Online (Behavior)", "Other (Behavior)", "Peer on Peer Physical (ES)", "Peer on Peer Verbal (ES)", "Recess (Behavior)", "Discriminatory or identity harm", "Disrespectful Behaviour", "Ignoring / Exclusion", "Inappropriate use of technology", "Peer on Peer Physical", "Peer on Peer Verbal", "Possession of alcohol, tobacco, drugs, weapons (or replicas) or vaping paraphernalia", "Profanity", "Sleeping in Class", "Unsafe or threatening behaviour", "Disrupting Learning", "Skipping Class", "Skipping class"],
    "SEL": ["Classroom (SE)", "Emotional Regulation (ES)", "Home (SE)", "Online (SE)", "Other (SE)", "Recess (SE)", "Anxiety/Depressive behaviors", "Concerning Comments/Behavior", "Emotional Regulation", "Noticeable change in behavior/actions", "Other", "Presentation/Hygiene"]
}
GRADES = {"P3":"PK3","P4":"PK4","0K":"K","K":"K", **{"Grade "+str(n):"G"+str(n) for n in range(1,13)}}
FIELDS = ["Student Name","Categories","Date Time","Created By","Linked Student Names","Student Class","Incident Status"]
def norm(value):
    return " ".join(unicodedata.normalize("NFKC",str(value or "")).casefold().split())
def contains(cell,tag):
    return bool(re.search(r"(?:^|,\s*)"+re.escape(tag)+r"(?=,\s*|$)",cell))
def key(name,secret):
    return hmac.new(secret,norm(name).encode(),hashlib.sha256).hexdigest()
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("input",type=Path)
    ap.add_argument("output",type=Path)
    ap.add_argument("--as-of",required=True,type=datetime.date.fromisoformat)
    ap.add_argument("--coverage-start",help="Verified first fully covered month, YYYY-MM; omit if uncertain")
    ap.add_argument("--context",type=Path,help="Optional private JSON with verified enrolment and instructionalDays")
    a=ap.parse_args()
    secret=os.environ.get("CPOMS_LEARNER_KEY_SECRET","").encode()
    if len(secret)<32: ap.error("Set CPOMS_LEARNER_KEY_SECRET to a stable secret of at least 32 characters.")
    if a.coverage_start and (not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])",a.coverage_start) or a.coverage_start>str(a.as_of)[:7]): ap.error("Invalid coverage start")
    if a.input.resolve()==a.output.resolve(): ap.error("Use a separate output path")
    wb=load_workbook(a.input,read_only=True,data_only=True)
    ws=wb["Full Export"] if "Full Export" in wb.sheetnames else wb.active
    ws.reset_dimensions()
    it=iter(ws.values); cols=None
    for _ in range(15):
        row=next(it,())
        if all(x in row for x in FIELDS):
            cols={x:row.index(x) for x in FIELDS};break
    if cols is None: ap.error("CPOMS Full Export headers not recognised")
    counts=collections.Counter(); records=[]
    for row in it:
        def get(k): return row[cols[k]] if len(row)>cols[k] else None
        raw=str(get("Categories") or "").strip()
        if not raw: continue
        counts["source_rows"]+=1
        if "child protection" in raw.casefold():
            counts["safeguarding_excluded"]+=1;continue
        domains={}
        for domain,tops in TOP.items():
            if any(contains(raw,t) for t in tops):
                domains[domain]=[t for t in TAX[domain] if contains(raw,t)] or ["Unspecified"]
        if not domains: counts["out_of_scope"]+=1;continue
        g=GRADES.get(str(get("Student Class") or "").strip())
        if not g: counts["missing_grade"]+=1;continue
        try: dt=datetime.date.fromisoformat(str(get("Date Time"))[:10])
        except ValueError: counts["invalid_date"]+=1;continue
        if dt>a.as_of: counts["future_date"]+=1;continue
        names=[get("Student Name")]+re.split(r"[,;\n]+",str(get("Linked Student Names") or ""))
        ids=sorted({key(n,secret) for n in names if norm(n)})
        if not ids: counts["unlinked"]+=1
        status=str(get("Incident Status") or "Unknown").strip()
        if status not in {"Active","Closed","No Further Action","Unknown"}: status="Unknown"
        faculty=str(get("Created By") or "Unknown").strip()
        if len(faculty)>150 or len(ids)>100: counts["invalid_record"]+=1;continue
        division="Secondary" if g.startswith("G") and int(g[1:])>=6 else "Elementary"
        records.append(dict(division=division,grade=g,month=str(dt)[:7],faculty=faculty,status=status,categories=domains,learnerIds=ids))
    wb.close()
    payload=dict(schema="aisg-cpoms-private-v3",asOf=str(a.as_of),records=records)
    if a.coverage_start: payload["coverageStart"]=a.coverage_start
    if a.context:
        context=json.loads(a.context.read_text(encoding="utf-8"))
        for k in ("enrolment","instructionalDays"):
            if k in context: payload[k]=context[k]
    a.output.write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(json.dumps(dict(counts,retained=len(records))))
    print("Private snapshot only. Name-derived learner keys are provisional; identical names may merge. Replace with stable SIS IDs when available.")
if __name__=="__main__":main()

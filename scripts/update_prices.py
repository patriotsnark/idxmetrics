"""Update prices.json and history.json for every share listed in data/core.js.

Standard library only. Source: Yahoo Finance, about 10 minutes behind the exchange.

The exchange itself decides whether there is anything to do. The script reads when the
Jakarta Composite last traded. A weekend or exchange holiday shows no new session, so
nothing is changed. That also means a late or repeated run is harmless.

Timetable, Monday to Friday: 09:10 opening prices, 16:10 closing prices. Runs at 09:25 and
16:25 repeat them, to catch a slow source and trades reported up to 16:15.

Prints changed=true or changed=false for the workflow. Exit code 1 means too few quotes came back.
"""
import datetime as dt
import json
import os
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(os.environ.get("SITE_ROOT", pathlib.Path(__file__).resolve().parent.parent))
HOSTS = os.environ.get("QUOTE_HOSTS", "https://query1.finance.yahoo.com https://query2.finance.yahoo.com").split()
WIB = dt.timezone(dt.timedelta(hours=7))
CLOSE = dt.time(15, 45)      # an index tick at or after this belongs to the closing session
ENOUGH = dt.time(16, 5)      # from here on the clock says the closing auction is over
SETTLE = dt.time(16, 20)     # and from here on late reported trades are in too, so the figures are final
MONTHS = 60
MIN_SHARE = 0.85             # share of tickers that must arrive
LIMIT = 36                   # IDX stops a share at 35% a day, so a bigger move is an error in the source


def get(symbols, rng, interval):
    q = urllib.parse.urlencode({"symbols": ",".join(symbols), "range": rng, "interval": interval})
    error = None
    for attempt in range(4):
        for host in HOSTS:
            try:
                req = urllib.request.Request(f"{host}/v7/finance/spark?{q}", headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
                with urllib.request.urlopen(req, timeout=25) as r:
                    return {x["symbol"]: x["response"][0] for x in json.load(r)["spark"]["result"] or [] if x.get("response")}
            except Exception as e:
                error = e
        time.sleep(3 * (attempt + 1))
    raise RuntimeError(error)


def num(v):
    v = round(v, 2)
    return int(v) if v == int(v) else v


def series(d):
    """Month to last close. The running month can appear twice, the later value wins."""
    out = {}
    for t, c in zip(d.get("timestamp") or [], d["indicators"]["quote"][0].get("close") or []):
        if c:
            out[dt.datetime.fromtimestamp(t, WIB).strftime("%Y-%m")] = c
    return out


def recheck(codes, rows):
    """Work out the daily change again from the closing prices of the last few days."""
    for i in range(0, len(codes), 20):
        part = codes[i:i + 20]
        try:
            got = get([c + ".JK" for c in part], "5d", "1d")
        except RuntimeError:
            got = {}
        for c in part:
            price, was, t = rows[c][:3]
            today = dt.datetime.fromtimestamp(t, WIB).date()
            d = got.get(c + ".JK") or {"indicators": {"quote": [{}]}}
            closes = zip(d.get("timestamp") or [], d["indicators"]["quote"][0].get("close") or [])
            before = [p for x, p in closes if p and dt.datetime.fromtimestamp(x, WIB).date() < today]
            new = round((price / before[-1] - 1) * 100, 2) if before else None
            rows[c][1] = new if new is not None and abs(new) <= LIMIT else None
            print(f"{c}: change of {was}% is not possible, now {rows[c][1]}")


def stage(day, last, now):
    """0 opening, 1 closing price, 2 closing price that is final."""
    if now.date() > day:
        return 2
    if last < CLOSE or now.time() < ENOUGH:
        return 0
    return 2 if now.time() >= SETTLE else 1


def expected(now):
    """What a run at the fixed times should find. None at any other time."""
    if now.weekday() < 5 and dt.time(9, 5) <= now.time() < dt.time(9, 20):
        return now.date(), 0
    if now.weekday() < 5 and ENOUGH <= now.time() < SETTLE:
        return now.date(), 1
    return None


def output(changed):
    print(f"changed={str(changed).lower()}")


def main():
    old = json.loads((ROOT / "prices.json").read_text())
    hist = json.loads((ROOT / "history.json").read_text())
    for wait in range(6):        # the source can lag a little, so give it up to four minutes
        index = get(["^JKSE"], "5y", "1mo")["^JKSE"]
        tick = dt.datetime.fromtimestamp(index["meta"]["regularMarketTime"], WIB)
        now = dt.datetime.fromtimestamp(float(os.environ.get("NOW", time.time())), WIB)
        found = stage(tick.date(), tick.time(), now)
        want = expected(now)
        if not want or (tick.date(), found) >= want or wait == 5:
            break
        time.sleep(float(os.environ.get("PAUSE", 48)))
    day = tick.date().isoformat()
    session = "close" if found else "open"
    before = dt.datetime.fromtimestamp(old["fetched"], WIB)
    settled = before.date().isoformat() > old["day"] or before.time() >= SETTLE
    have = (old["day"], 0 if old["session"] == "open" else 2 if settled else 1)
    if not any(len(r) > 3 for r in old["rows"].values()):
        have = ("", 0)           # saved before trading volume was added, so fetch once more
    if (day, found) <= have:
        print(f"Already have {old['day']} {old['session']}. Last trade on the exchange: {tick:%Y-%m-%d %H:%M} WIB.")
        output(False)
        return 0

    codes = re.findall(r'\{"c":"([A-Z0-9]+)"', (ROOT / "data" / "core.js").read_text())
    rows, months, problems = dict(old["rows"]), {}, []
    good = 0
    for i in range(0, len(codes), 20):
        part = codes[i:i + 20]
        try:
            got = get([c + ".JK" for c in part], "5y", "1mo")
        except RuntimeError as e:
            problems.append(f"{part[0]} to {part[-1]}: {e}")
            if len(problems) >= 3:   # the source is down, so stop early and leave the site as it is
                break
            continue
        for c in part:
            d = got.get(c + ".JK")
            p = d and d["meta"].get("regularMarketPrice")
            if not p or p <= 0:
                continue
            m = d["meta"]
            rows[c] = [num(p), round(m.get("regularMarketChangePercent") or 0, 2), int(m["regularMarketTime"]), int(m.get("regularMarketVolume") or 0)]
            s = series(d)
            s[dt.datetime.fromtimestamp(m["regularMarketTime"], WIB).strftime("%Y-%m")] = p
            months[c] = s
            good += 1
        time.sleep(0.3)
    for p in problems:
        print("::warning::" + p)
    if good < MIN_SHARE * len(old["rows"]):
        print(f"::error::Only {good} of {len(old['rows'])} quotes arrived. Keeping the previous prices.")
        output(False)
        return 1

    recheck([c for c in months if abs(rows[c][1]) > LIMIT], rows)

    idx = series(index)
    idx[day[:7]] = index["meta"]["regularMarketPrice"]
    labels = sorted(set(hist["m"]) | set(idx))[-MONTHS:]
    lines = [f'{{"m":{json.dumps(labels, separators=(",", ":"))}']
    keep = {k: dict(zip(hist["m"], v)) for k, v in hist.items() if k != "m"}
    keep["^JKSE"] = {**keep.get("^JKSE", {}), **{k: round(v) for k, v in idx.items()}}
    for c, s in months.items():
        # A fresh series replaces the old one whole, so splits stay consistent. A thin reply does not.
        keep[c] = s if len(s) >= len([v for v in keep.get(c, {}).values() if v]) * 0.8 else {**keep[c], **{day[:7]: s.get(day[:7])}}
    for k in sorted(keep):
        v = [None if keep[k].get(x) is None else num(keep[k][x]) for x in labels]
        lines.append(f"{json.dumps(k)}:{json.dumps(v, separators=(',', ':'))}")
    im = index["meta"]
    new = {"source": "Yahoo Finance", "day": day, "session": session, "fetched": int(now.timestamp()),
           "index": [num(im["regularMarketPrice"]), round(im.get("regularMarketChangePercent") or 0, 3), int(im["regularMarketTime"])], "rows": rows}
    (ROOT / "history.json").write_text(",\n".join(lines) + "}\n")
    (ROOT / "prices.json").write_text(json.dumps(new, separators=(",", ":")) + "\n")
    print(f"{day} {session}: {good} of {len(codes)} shares updated.")
    output(True)
    return 0


if __name__ == "__main__":
    sys.exit(main())

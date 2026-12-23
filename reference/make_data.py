"""
Makes the INVENTED demo sessions and the expected results for the tests.
  python3 reference/make_data.py            writes data/ and tests/fixtures/
  python3 reference/make_data.py fuzz N F   writes N random sessions with their Python reports to file F
"""
import json, os, random, sys
from tactics_core import ZONES, analyse, demo_rows, load_session, write_csv

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
# (week, seed, bias of the player, bias of the partner). Seeds were picked by hand so that a believable trend appears.
WEEKS = [(1, 2, 0.30, 0.45), (2, 3, 0.40, 0.45), (3, 7, 0.60, 0.45), (4, 12, 0.75, 0.45), (5, 5, 0.90, 0.45)]


def fuzz(n, seed=1):
    r, zs, out = random.Random(seed), list(ZONES), []
    while len(out) < n:
        secs, gap, stay = r.choice([1, 2, 7, 29, 34, 61, 90, 200, 400]), r.choice([0, .05, .3, .8]), r.choice([1, 2, 4, 15])
        def one():
            s = []
            while len(s) < secs:
                z = r.choice(zs)
                s += [None if r.random() < gap else z for _ in range(r.randint(1, stay))]
            return s[:secs]
        ses = {"zone": one()}
        if r.random() < .7:
            ses["zone2"] = one()
        if any(ses["zone"]):
            out.append({"session": ses, "report": analyse(ses)})
    return out


if __name__ == "__main__":
    if sys.argv[1:2] == ["fuzz"]:
        json.dump(fuzz(int(sys.argv[2]), 99), open(sys.argv[3], "w"))
        raise SystemExit
    sessions, reports = [], {}
    for week, seed, b1, b2 in WEEKS:
        path = os.path.join(ROOT, "data", f"week{week}.csv")
        write_csv(path, *demo_rows(seed, b1, b2))
        s = load_session(path)
        sessions.append({"id": f"week{week}", "week": week, "invented": True, "zone": s["zone"], "zone2": s["zone2"]})
        reports[f"week{week}"] = r = analyse(s)
        print(week, r["positional_attack_pct"], r["net_approaches"], r["retreats"], r["longest_attack_s"],
              r["longest_defend_s"], r["avg_distance_from_net_m"], r["left_side_pct"], r["middle_lanes_pct"], r["verdict"][:9])
    json.dump(sessions, open(os.path.join(ROOT, "data", "sessions.json"), "w"), separators=(",", ":"))
    fx = os.path.join(ROOT, "tests", "fixtures")
    json.dump(reports, open(os.path.join(fx, "weekly_reports.json"), "w"), indent=1)
    json.dump(fuzz(40), open(os.path.join(fx, "random_sessions.json"), "w"), separators=(",", ":"))

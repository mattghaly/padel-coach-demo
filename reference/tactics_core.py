"""
Copy of the ANALYSIS part of tactics.py (plus ZONES from field.py), used only to check the TypeScript version.
The functions are unchanged. Left out: live recording, printing, the language-model call.
demo_rows() is demo() from tactics.py with the seed and the two biases as parameters.
"""
import csv, random
from collections import Counter

_XS = [0.0, 2.5, 5.0, 7.5, 10.0]
ZONES = {}
for _c in range(4):
    ZONES[f"B{_c + 1}"] = (_XS[_c], _XS[_c + 1], 5.0, 10.0)
    ZONES[f"F{_c + 1}"] = (_XS[_c], _XS[_c + 1], 2.5, 5.0)
    ZONES[f"F{_c + 5}"] = (_XS[_c], _XS[_c + 1], 0.0, 2.5)

SMOOTH_S = 3
MIN_DWELL_S = 2
TRANSITION_S = 3
PHASE_S = 30
ATTACK_PCT = 60
DEFEND_PCT = 40


def zinfo(z):
    x0, x1, y0, y1 = ZONES[z]
    return {"half": "F" if y1 <= 5.0 else "B",
            "row": "NET" if y1 <= 2.5 else ("FWD" if y1 <= 5.0 else "BACK"),
            "x": (x0 + x1) / 2, "y": (y0 + y1) / 2,
            "side": "LEFT" if (x0 + x1) / 2 < 5.0 else "RIGHT",
            "middle": 2.5 <= (x0 + x1) / 2 <= 7.5}


def load_session(path):
    rows = list(csv.DictReader(open(path, newline="")))
    if not rows or "zone" not in rows[0]:
        raise SystemExit(f"{path}: needs the columns t,zone (and optionally zone2)")
    players = ["zone"] + (["zone2"] if "zone2" in rows[0] else [])
    n = int(max(float(r["t"]) for r in rows)) + 1
    out = {}
    for col in players:
        per = [[] for _ in range(n)]
        for r in rows:
            if r[col] in ZONES:
                per[int(float(r["t"]))].append(r[col])
        out[col] = [Counter(p).most_common(1)[0][0] if p else None for p in per]
    return out


def smooth(seq):
    out = []
    for i in range(len(seq)):
        win = [z for z in seq[max(0, i - SMOOTH_S + 1): i + 1] if z]
        out.append(Counter(win).most_common(1)[0][0] if win and seq[i] else None)
    return out


def label_player(seq):
    z = smooth(seq)
    half = [zinfo(a)["half"] if a else None for a in z]
    cur, labels, events, last_switch, direction = None, [], [], None, None
    for i, h in enumerate(half):
        if h is not None and cur is None:
            cur = h
        elif h is not None and h != cur and all(half[j] == h for j in range(i, min(i + MIN_DWELL_S, len(half)))) \
                and i + MIN_DWELL_S <= len(half):
            cur, last_switch = h, i
            direction = "GOING TO THE NET" if h == "F" else "RETREATING"
            events.append((i, direction))
        if cur is None or z[i] is None:
            labels.append({"zone": None, "half": None, "state": None})
            continue
        state = "ATTACK" if cur == "F" else "DEFEND"
        if last_switch is not None and i - last_switch < TRANSITION_S:
            state = "TRANSITION"
        labels.append({"zone": z[i], "half": cur, "state": state, "dir": direction if state == "TRANSITION" else None})
    return labels, events


def runs(flags):
    best = cur = 0
    for f in flags:
        cur = cur + 1 if f else 0
        best = max(best, cur)
    return best


def analyse(session):
    labels, events = label_player(session["zone"])
    n = len(labels)
    known = [l for l in labels if l["zone"]]
    if not known:
        raise SystemExit("No usable zone readings in this session.")
    k = len(known)
    pct = lambda c: round(100 * c / k, 1)
    info = [zinfo(l["zone"]) for l in known]
    pos_attack = pct(sum(l["half"] == "F" for l in known))
    if pos_attack >= ATTACK_PCT:
        verdict = "ATTACKING (net-dominant)"
    elif pos_attack <= DEFEND_PCT:
        verdict = "DEFENDING (baseline-dominant)"
    else:
        verdict = "MIXED / BALANCED (the player moves between net and baseline)"
    minutes = max(n / 60, 1e-9)
    phases = []
    for s in range(0, n, PHASE_S):
        w = [l for l in labels[s: s + PHASE_S] if l["zone"]]
        if len(w) < 5:
            continue
        a = 100 * sum(l["half"] == "F" for l in w) / len(w)
        phases.append({"from_s": s, "to_s": min(s + PHASE_S, n), "attack_pct": round(a),
                       "label": "ATTACKING phase" if a >= ATTACK_PCT else
                                "DEFENDING phase" if a <= DEFEND_PCT else "MIXED phase"})
    rep = {
        "duration_s": n, "zone_coverage_pct": round(100 * k / n, 1),
        "verdict": verdict, "positional_attack_pct": pos_attack,
        "time_pct": {s: pct(sum(l["state"] == s for l in known)) for s in ("ATTACK", "DEFEND", "TRANSITION")},
        "row_pct": {r: pct(sum(i["row"] == r for i in info)) for r in ("NET", "FWD", "BACK")},
        "avg_distance_from_net_m": round(sum(i["y"] for i in info) / k, 2),
        "net_approaches": sum(d == "GOING TO THE NET" for _, d in events),
        "retreats": sum(d == "RETREATING" for _, d in events),
        "switches_per_min": round(len(events) / minutes, 1),
        "longest_attack_s": runs([l["half"] == "F" for l in labels]),
        "longest_defend_s": runs([l["half"] == "B" for l in labels]),
        "left_side_pct": pct(sum(i["side"] == "LEFT" for i in info)),
        "middle_lanes_pct": pct(sum(i["middle"] for i in info)),
        "top_zones": [(z, round(100 * c / k, 1)) for z, c in Counter(l["zone"] for l in known).most_common(3)],
        "phases": phases, "bar": bar(labels),
    }
    if "zone2" in session:
        l2, e2 = label_player(session["zone2"])
        both = [(a["half"], b["half"]) for a, b in zip(labels, l2) if a["half"] and b["half"]]
        if both:
            m = len(both)
            forms = ["ATTACK formation (both at the net)" if a == b == "F" else
                     "DEFEND formation (both back)" if a == b == "B" else
                     "SPLIT formation (one up, one back)" for a, b in both]
            rep["team"] = {"seconds_with_both_players": m,
                           **{f: round(100 * c / m, 1) for f, c in Counter(forms).items()},
                           "longest_split_s": runs([f.startswith("SPLIT") for f in forms]),
                           "split_periods": sum(1 for i, f in enumerate(forms)
                                                if f.startswith("SPLIT") and (i == 0 or not forms[i - 1].startswith("SPLIT")))}
            rep["team_verdict"] = max(("ATTACK", "DEFEND", "SPLIT"),
                                      key=lambda w: sum(f.startswith(w) for f in forms))
    return rep


def bar(labels, step=5):
    ch = {"ATTACK": "A", "DEFEND": "D", "TRANSITION": "~", None: "."}
    out = ""
    for i in range(0, len(labels), step):
        c = Counter(ch[l["state"]] for l in labels[i: i + step]).most_common(1)[0][0]
        out += c
    return out


def demo_rows(seed=7, bias1=0.6, bias2=0.45, seconds=600):
    rnd = random.Random(seed)
    front, back = [f"F{i}" for i in range(1, 9)], [f"B{i}" for i in range(1, 5)]

    def player(bias):
        seq, half = [], rnd.choice("FB")
        while len(seq) < seconds:
            half = "F" if (rnd.random() < bias if half == "B" else rnd.random() > 0.5) else "B"
            z = rnd.choice(front if half == "F" else back)
            for _ in range(rnd.randint(5, 25)):
                zz = z if rnd.random() > 0.12 else rnd.choice(front + back)
                seq.append(None if rnd.random() < 0.05 else zz)
        return seq[:seconds]
    a, b = player(bias1), player(bias2)
    return a, b


def write_csv(path, a, b=None):
    with open(path, "w", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["t", "zone"] + (["zone2"] if b else []))
        for t in range(len(a)):
            w.writerow([t, a[t] or ""] + ([b[t] or ""] if b else []))

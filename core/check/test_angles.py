"""Unit tests for intake/angles.py and intake/landmarks.py on synthetic shapes of known angle (#22).
python3 -m check.test_angles (from core/); part of `npm run check`."""
import math, unittest
from intake import angles, landmarks
from intake.angles import ProtocolError, POSITIONS, SIDES


def polar(c, deg, r=100):
    return (c[0] + r * math.cos(math.radians(deg)), c[1] + r * math.sin(math.radians(deg)))


def fern(insertion, curved=False, flip=False, positions=POSITIONS, drop=()):
    """A synthetic frond: rachis base -> apex along +y (optionally a gentle arc), each pinna at `insertion`
    degrees from the apex direction, on both sides. Returns TPS-shaped landmarks."""
    n = 50
    def at(t):
        return (30 * math.sin(t * math.pi / 2) if curved else 0.0, 1000 * t)
    rachis = [at(i / n) for i in range(n + 1)]
    pts = []
    for pos in positions:
        for sgn, side in zip((1, -1), SIDES):
            if (pos, side) in drop: pts += [None, None]; continue
            # tangent at the base toward the apex
            (x0, y0), (x1, y1) = at(pos), at(min(1, pos + 1e-6))
            ang = math.degrees(math.atan2(y1 - y0, x1 - x0)) - sgn * insertion
            pts += [at(pos), polar(at(pos), ang, 80)]
    lm = {"landmarks": pts, "curves": [rachis]}
    if flip:  # TPS y-up vs image y-down: a reflection
        lm = {"landmarks": [None if p is None else (p[0], -p[1]) for p in pts],
              "curves": [[(x, -y) for x, y in rachis]]}
    return lm


class Basics(unittest.TestCase):
    def test_between(self):
        self.assertAlmostEqual(angles.between((1, 0), (0, 1)), 90)
        self.assertAlmostEqual(angles.between((1, 0), (-1, 0)), 180)
        self.assertAlmostEqual(angles.between((1, 1), (1, 0)), 45)

    def test_project(self):
        at, tan = angles.project([(0, 0), (0, 10), (10, 10)], (1, 5))
        self.assertAlmostEqual(at, 0.25); self.assertEqual(tan, (0, 10))


class FrondSpread(unittest.TestCase):
    def test_even_crown(self):
        c = (200, 200)
        for k in (6, 12, 15):
            lm = {"landmarks": [c] + [polar(c, i * 360 / k + 7) for i in range(k)], "curves": []}
            self.assertAlmostEqual(angles.compute("frond-spread", lm)["value"], round(360 / k, 1))

    def test_order_and_reflection_do_not_matter(self):
        c, degs = (0, 0), [0, 20, 50, 90, 150, 200, 260, 300]
        a = angles.frond_spread(c, [polar(c, d) for d in degs])[0]
        b = angles.frond_spread(c, [(x, -y) for x, y in (polar(c, d) for d in reversed(degs))])[0]
        self.assertAlmostEqual(a, b)
        self.assertAlmostEqual(a, 45)  # gaps 20 30 40 60 50 60 40 60 -> median 45

    def test_too_few(self):
        with self.assertRaises(ProtocolError): angles.frond_spread((0, 0), [(1, 0)] * 5)


class PinnaInsertion(unittest.TestCase):
    def test_known_angle(self):
        for a in (35, 60, 90, 110):
            for curved in (False, True):
                for flip in (False, True):
                    got = angles.compute("pinna-insertion", fern(a, curved, flip))
                    self.assertAlmostEqual(got["value"], a, places=1)
                    self.assertEqual(len(got["parts"]), 10)

    def test_missing_pinnae(self):
        got = angles.compute("pinna-insertion", fern(70, drop={(0.1, "a"), (0.9, "b")}))
        self.assertEqual(len(got["parts"]), 8); self.assertAlmostEqual(got["value"], 70, places=1)

    def test_rachis_direction_matters(self):
        lm = fern(60); lm["curves"] = [lm["curves"][0][::-1]]  # traced apex -> base: positions no longer match
        with self.assertRaises(ProtocolError): angles.compute("pinna-insertion", lm)

    def test_off_position(self):
        with self.assertRaises(ProtocolError):
            angles.compute("pinna-insertion", fern(60, positions=(0.1, 0.3, 0.5, 0.7, 0.8)))

    def test_too_few(self):
        drop = {(p, s) for p in POSITIONS[1:] for s in SIDES}
        with self.assertRaises(ProtocolError): angles.compute("pinna-insertion", fern(60, drop=drop))


class Aggregate(unittest.TestCase):
    def test_per_image_then_across(self):
        got = angles.aggregate({"a": [10, 12], "b": [20], "c": [30], "d": [40], "e": [100]})
        self.assertEqual(got, {"value": 30, "n": 5, "min": 11, "max": 100, "q1": 20, "q3": 40, "iqr": 20})

    def test_no_quartiles_below_five(self):
        got = angles.aggregate({"a": [10, 12], "b": [20], "c": [30], "d": [40]})
        self.assertEqual(got, {"value": 25, "n": 4, "min": 11, "max": 40})

    def test_uncertainty(self):
        self.assertEqual(angles.uncertainty([10, 20, 30, 40, 50]), 10)  # q1 20, q3 40
        self.assertEqual(angles.uncertainty({"0.1a": 10, "0.3a": 20, "0.5a": 30, "0.7a": 40, "0.9a": 500}), 10)

    def test_agreement(self):
        self.assertIsNone(angles.agreement({"a": [1], "b": [2]}))
        self.assertEqual(angles.agreement({"a": [10, 14], "b": [5, 6, 8], "c": [1]}),
                         {"images": 2, "medianRange": 3.5, "maxRange": 4})


class TPS(unittest.TestCase):
    def test_round_trip(self):
        lm = fern(60, drop={(0.5, "a")})
        text = landmarks.write(lm["landmarks"], lm["curves"], image="x.jpg", id="x.claude", comment="test")
        back = landmarks.parse(text)
        self.assertEqual(back["id"], "x.claude")
        self.assertEqual(back["landmarks"].count(None), 2)
        self.assertAlmostEqual(angles.compute("pinna-insertion", back)["value"], 60, places=1)

    def test_pixels(self):
        self.assertEqual(landmarks.from_pixels([(3, 10), None], 100), [(3, 90), None])


if __name__ == "__main__":
    unittest.main(verbosity=1)

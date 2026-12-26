# builds every level: python3 build.py (from anywhere)
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import gen_world
from levels_regular import regular
from levels_bonus import bonus
import hub, re, pathlib
hub.hub_signs()                                          # the hub's signs come first (yaw 0, 1, ...)
levels = [hub.build_hub()] + regular() + bonus()
gen_world.write(levels[1:], hub=levels[0])
js = pathlib.Path(__file__).resolve().parents[2] / 'main.js'
js.write_text(re.sub(r"// >>> hub events\n.*?// <<< hub events\n", lambda m: "// >>> hub events\n" + hub.hub_events_js() + "\n// <<< hub events\n", js.read_text(), flags=re.S))
print("wrote", len(levels), "levels;", len(gen_world.SIGNS), "signs")

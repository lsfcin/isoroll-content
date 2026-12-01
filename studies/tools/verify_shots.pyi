import http.server
from _typeshed import Incomplete

STUDIES: Incomplete
GOLDEN: Incomplete
PC: Incomplete
MOBILE: Incomplete
FREEZE: str
TOON: str
ILLUS: str
SHOTS: Incomplete
MAX_MEAN: Incomplete
MAX_FRAC: Incomplete
PIXEL_STEP: Incomplete
LOCAL_ONLY: str

class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args) -> None: ...

def start_server(): ...
def is_local_only(url): ...

CANVAS_JS: str

def half(png_bytes): ...
def capture(page): ...
def diff_stats(img, golden): ...
def within_tolerance(mean, frac): ...

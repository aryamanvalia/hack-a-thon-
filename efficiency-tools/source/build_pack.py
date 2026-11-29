# -*- coding: utf-8 -*-
"""Best Way to Pack It, lifted out of its own standalone page and into the platform."""
import io, os
HERE = os.path.dirname(os.path.abspath(__file__))
def _r(n): return io.open(os.path.join(HERE, n), encoding="utf-8").read()
BODY = _r("pack_body.html")
STYLE = _r("pack_css.css")
ENGINE = _r("pack_engine.js")
UI = _r("pack_ui.js")

from typing import List, Dict, Any


def make_chart_point(name: str, value: float, extra: Dict[str, Any] | None = None) -> Dict[str, Any]:
    d = {"name": name, "value": value}
    if extra:
        d.update(extra)
    return d

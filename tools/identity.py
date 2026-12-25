"""Stable installation identity without exposing filesystem path over HTTP."""
import hashlib,os
from pathlib import Path
def installation_id(root):
    return hashlib.sha256(os.path.normcase(str(Path(root).resolve())).encode("utf-8")).hexdigest()[:20]

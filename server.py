"""Backward-compatible server entry point. Implementation: backend/server.py."""
from backend import server as _server

if __name__ == '__main__':
    _server.main()
else:
    import sys
    sys.modules[__name__] = _server

"""Backward-compatible optional embedding index command."""
from backend import server, rag_v7

if __name__ == '__main__':
    rag_v7.build(server.CAT)
    print('Index built:',len(server.CAT),'documents')

else:
    import sys
    sys.modules[__name__] = rag_v7

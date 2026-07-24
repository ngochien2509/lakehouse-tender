FROM apache/superset:6.1.0

USER root

# fastmcp   -> MCP service built-in cua Superset 6.1 (superset mcp run)
# trino     -> driver ket noi Trino lakehouse (192.168.26.3:8443)
# psycopg2  -> driver PostgreSQL (metadata DB + lh-postgres)
RUN set -e; \
    PY="$(command -v python)"; \
    if ! "$PY" -m pip --version >/dev/null 2>&1; then "$PY" -m ensurepip --upgrade; fi; \
    "$PY" -m pip install --no-cache-dir \
        "fastmcp>=3.1.0,<4.0" \
        "trino" \
        "psycopg2-binary"

USER superset

# Overlay frontend assets build tu source 6.1.0 + plugin Newtecons BarBreaks
COPY custom-assets/ /app/superset/static/assets/

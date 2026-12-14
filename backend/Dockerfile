# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: Builder — install CPU-only runtime & ML deps into an isolated venv
# ==============================================================================
FROM python:3.12-slim AS builder

WORKDIR /build

ENV PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt ./

# Install core runtime deps, CPU-only PyTorch, and minimal NLI stack without bytecode/cache bloat
RUN pip install --no-compile -r requirements.txt aiohttp && \
    pip install --no-compile --index-url https://download.pytorch.org/whl/cpu torch && \
    pip install --no-compile transformers sentencepiece safetensors tokenizers && \
    pip uninstall -y pip wheel && \
    find /opt/venv -type d -name "__pycache__" -prune -exec rm -rf {} + && \
    find /opt/venv -type f \( -name "*.pyc" -o -name "*.pyo" -o -name "*.a" \) -delete && \
    rm -rf /opt/venv/include \
           /opt/venv/lib/python3.12/site-packages/torch/include \
           /opt/venv/lib/python3.12/site-packages/torch/share \
           /opt/venv/lib/python3.12/site-packages/torch/test \
           /opt/venv/lib/python3.12/site-packages/pandas/tests \
           /opt/venv/lib/python3.12/site-packages/numpy/tests \
           /opt/venv/lib/python3.12/site-packages/scipy/*/tests \
           /opt/venv/lib/python3.12/site-packages/sklearn/tests

# ==============================================================================
# Stage 2: Runtime — minimal non-root production image
# ==============================================================================
FROM python:3.12-slim AS runtime

LABEL org.opencontainers.image.title="AegisRAG Backend" \
      org.opencontainers.image.description="AegisRAG Security & Grounded Verification API"

WORKDIR /app

# Only OpenMP runtime library needed by PyTorch CPU / SciPy / scikit-learn
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/* && \
    groupadd -g 1001 aegisrag && \
    useradd -m -u 1001 -g aegisrag -s /usr/sbin/nologin aegisrag && \
    mkdir -p /app/data /app/models /app/logs /app/configs/backups && \
    chown -R 1001:1001 /app

COPY --from=builder --chown=1001:1001 /opt/venv /opt/venv
COPY --chown=1001:1001 src/ /app/src/
COPY --chown=1001:1001 configs/ /app/configs/
COPY --chown=1001:1001 pyproject.toml /app/pyproject.toml

ENV PATH="/opt/venv/bin:$PATH" \
    PYTHONPATH=/app/src \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    OMP_NUM_THREADS=2 \
    TOKENIZERS_PARALLELISM=false \
    HF_HUB_OFFLINE=1 \
    TRUSTRAG_HOST=0.0.0.0 \
    TRUSTRAG_PORT=8000 \
    TRUSTRAG_AUDIT_LOG=/app/logs/audit_events.jsonl

USER 1001:1001

EXPOSE 8000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"]

CMD ["python", "-m", "trustrag.api.server", "--host", "0.0.0.0", "--port", "8000"]

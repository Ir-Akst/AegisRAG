# AegisRAG Backend Makefile (run inside backend/)

.PHONY: install test lint type serve ci

install:
	pip install -r requirements.txt -r requirements-dev.txt

test:
	PYTHONPATH=src:. pytest --cov=src --cov-report=term-missing

lint:
	ruff check src tests

type:
	mypy src

serve:
	PYTHONPATH=src python -m trustrag.api.server --host 127.0.0.1 --port 8000 --frontend-dir ../frontend

ci: install lint type test

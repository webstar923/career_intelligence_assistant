.PHONY: run-backend run-frontend test build-frontend docker

run-backend:
	uvicorn backend.app.main:app --reload --port 8000

run-frontend:
	cd frontend && npm ci && npm run dev

test:
	pytest -q

build-frontend:
	cd frontend && npm ci && npm run build

docker:
	docker compose up --build

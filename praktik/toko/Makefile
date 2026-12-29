.PHONY: test up smoke down

test:
	npm ci
	npm run migrate
	npm test

up:
	docker compose up -d --build --wait web

smoke:
	./scripts/smoke.sh http://localhost:8088

down:
	docker compose down

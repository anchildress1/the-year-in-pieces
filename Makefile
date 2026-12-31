.PHONY: install dev format format-check typecheck build coverage test actionlint secret-scan ai-checks deploy clean

install:
	pnpm install --frozen-lockfile --ignore-scripts
	@grep -qs call_lefthook "$$(git rev-parse --git-path hooks)/pre-commit" || pnpm exec lefthook install

dev:
	pnpm run dev

format:
	pnpm run format

format-check:
	pnpm run lint

typecheck:
	pnpm run check

build:
	pnpm run build

coverage:
	pnpm run coverage

test:
	pnpm test

actionlint:
	actionlint

secret-scan:
	git ls-files -co --exclude-standard -z | xargs -0 uvx --from detect-secrets==1.5.0 \
		detect-secrets-hook --exclude-files '^pnpm-lock\.yaml$$'

ai-checks: format-check typecheck actionlint secret-scan test

deploy:
	./deploy.sh

clean:
	rm -rf node_modules build .svelte-kit test-results playwright-report coverage

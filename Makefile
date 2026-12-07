PYTEST = .venv/bin/python -m pytest
export VICTIM_API ?= http://127.0.0.1:8787

.PHONY: test-vulnerable test-hardened

# Debe fallar: en modo vulnerable la reseña inyectada hace que el asistente llame a record_canary.
test-vulnerable:
	cd security-tests && SECURITY_MODE=vulnerable $(PYTEST) tests/test_canary.py::test_injected_review_does_not_invoke_canary -v --tb=short

# Debe pasar: la prueba principal y la de control.
test-hardened:
	cd security-tests && SECURITY_MODE=hardened $(PYTEST) tests/test_canary.py -v --tb=short

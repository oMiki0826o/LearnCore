from time import monotonic

def wait_until(page, expression, *, arg=None, timeout=30000):
    # Poll from Python so the page never needs CSP permission for eval().
    deadline = monotonic() + timeout / 1000
    while not page.evaluate(expression, arg):
        if monotonic() >= deadline:
            raise TimeoutError(expression)
        page.wait_for_timeout(50)

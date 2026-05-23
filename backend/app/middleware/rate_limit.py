"""Rate limiting middleware using slowapi."""

from slowapi import Limiter
from slowapi.util import get_remote_address

# Create limiter instance using client IP for rate limiting
limiter = Limiter(key_func=get_remote_address)

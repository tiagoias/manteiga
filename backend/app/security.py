from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.config import ACCESS_TOKEN_MINUTES, SECRET_KEY

_ph = PasswordHasher()
# Hash falso, usado quando o email não existe (explico no login)
_HASH_FALSO = _ph.hash("palavra-passe-falsa")


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    try:
        _ph.verify(password_hash or _HASH_FALSO, password)
    except (VerificationError, InvalidHashError):
        return False
    return password_hash is not None


def create_access_token(user_id: int) -> str:
    agora = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),  # "sub" = subject: de quem é este token
        "exp": agora + timedelta(minutes=ACCESS_TOKEN_MINUTES),  # quando expira
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def decode_access_token(token: str) -> int | None:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None

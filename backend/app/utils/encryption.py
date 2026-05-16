import base64
import os
import hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
from app.config import settings

_AAD = b"ai-creation-platform-api-key-encryption"
_INFO = b"ai-creation-platform-aes256-key"


def _derive_key() -> bytes:
    raw = settings.MASTER_KEY.encode("utf-8")
    hkdf = HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=None,
        info=_INFO,
    )
    return hkdf.derive(raw)


def encrypt_api_key(plain_key: str) -> tuple[str, str]:
    key = _derive_key()
    iv = os.urandom(12)
    aesgcm = AESGCM(key)
    encrypted = aesgcm.encrypt(iv, plain_key.encode("utf-8"), _AAD)
    return base64.b64encode(encrypted).decode("utf-8"), base64.b64encode(iv).decode("utf-8")


def decrypt_api_key(encrypted_key_b64: str, iv_b64: str) -> str:
    key = _derive_key()
    iv = base64.b64decode(iv_b64)
    encrypted = base64.b64decode(encrypted_key_b64)
    aesgcm = AESGCM(key)
    decrypted = aesgcm.decrypt(iv, encrypted, _AAD)
    return decrypted.decode("utf-8")


def mask_api_key(api_key: str) -> str:
    if len(api_key) <= 8:
        return "****"
    return api_key[:4] + "****" + api_key[-4:]

import os
import hmac
import hashlib
import base64
from .config import settings

def _derive_keys(salt: bytes) -> tuple[bytes, bytes]:
    master = settings.SECRET_KEY.encode("utf-8")
    enc_key = hashlib.pbkdf2_hmac("sha256", master, b"enc:" + salt, 10000, dklen=32)
    mac_key = hashlib.pbkdf2_hmac("sha256", master, b"mac:" + salt, 10000, dklen=32)
    return enc_key, mac_key

def _keystream(enc_key: bytes, nonce: bytes, length: int) -> bytes:
    out = bytearray()
    counter = 0
    while len(out) < length:
        block = hmac.new(enc_key, nonce + counter.to_bytes(4, "big"), hashlib.sha256).digest()
        out.extend(block)
        counter += 1
    return bytes(out[:length])

def encrypt_secret(plaintext: str) -> str:
    if not plaintext:
        return ""
    raw = plaintext.encode("utf-8")
    salt = os.urandom(16)
    nonce = os.urandom(16)
    enc_key, mac_key = _derive_keys(salt)
    stream = _keystream(enc_key, nonce, len(raw))
    ciphertext = bytes(a ^ b for a, b in zip(raw, stream))
    tag = hmac.new(mac_key, salt + nonce + ciphertext, hashlib.sha256).digest()
    return base64.urlsafe_b64encode(salt + nonce + tag + ciphertext).decode("ascii")

def decrypt_secret(token: str) -> str:
    if not token:
        return ""
    try:
        blob = base64.urlsafe_b64decode(token.encode("ascii"))
        if len(blob) < 64:
            return ""
        salt, nonce, tag, ciphertext = blob[:16], blob[16:32], blob[32:64], blob[64:]
        enc_key, mac_key = _derive_keys(salt)
        expected_tag = hmac.new(mac_key, salt + nonce + ciphertext, hashlib.sha256).digest()
        if not hmac.compare_digest(tag, expected_tag):
            return ""
        stream = _keystream(enc_key, nonce, len(ciphertext))
        raw = bytes(a ^ b for a, b in zip(ciphertext, stream))
        return raw.decode("utf-8")
    except Exception:
        return ""

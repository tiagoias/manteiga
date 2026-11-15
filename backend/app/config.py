import os

SECRET_KEY = os.getenv("SECRET_KEY", "chave-so-para-desenvolvimento")
ACCESS_TOKEN_MINUTES = 30

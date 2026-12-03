from pydantic import BaseModel, ConfigDict, EmailStr, Field
import datetime as dt
from pydantic import BaseModel, ConfigDict, Field
from typing import Annotated
from pydantic import StringConstraints

class RegisterIn(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    name: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class TransactionCreate(BaseModel):
    date: dt.date
    description: str = Field(min_length=1, max_length=255)
    amount_cents: int
    category_id: int | None = None
    notes: str | None = None


class TransactionUpdate(BaseModel):
    date: dt.date | None = None
    description: str | None = Field(default=None, min_length=1, max_length=255)
    amount_cents: int | None = None
    category_id: int | None = None
    notes: str | None = None
    reviewed: bool | None = None


class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    date: dt.date
    description: str
    amount_cents: int
    category_id: int | None
    notes: str | None
    reviewed: bool

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"

class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    kind: str
    icon: str | None
    
class ApplyRulesResult(BaseModel):
    categorized: int

class TransactionImportItem(BaseModel):
    date: dt.date
    description: str = Field(min_length=1, max_length=255)
    amount_cents: int


class TransactionImportIn(BaseModel):
    transactions: list[TransactionImportItem] = Field(max_length=5000)


class ImportResult(BaseModel):
    imported: int
    skipped: int

TextoRegra = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_lower=True, min_length=1, max_length=100),
]


class RuleCreate(BaseModel):
    text: TextoRegra
    category_id: int
    priority: int = 0


class RuleUpdate(BaseModel):
    text: TextoRegra | None = None
    category_id: int | None = None
    priority: int | None = None


class RuleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    text: str
    category_id: int
    priority: int
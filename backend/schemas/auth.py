from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class LoginRequest(BaseModel):
    usuario: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=6, max_length=128)


class AdminResponse(BaseModel):
    id: int
    usuario: str
    creado_en: datetime

    model_config = ConfigDict(from_attributes=True)
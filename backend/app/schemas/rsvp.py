from typing import Literal

from pydantic import BaseModel, Field, model_validator


class RSVPCreate(BaseModel):
    guest_name: str = Field(min_length=2, max_length=150)
    attendance: Literal["accept", "decline"]
    guest_count: int = Field(default=1, ge=1, le=20)
    wishes: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def validate_declined_guest_count(self):
        if self.attendance == "decline" and self.guest_count != 1:
            raise ValueError("Declined RSVPs must have a guest count of 1")
        return self


class RSVPResponse(BaseModel):
    id: int
    guest_name: str
    attendance: str
    guest_count: int
    wishes: str | None

    model_config = {"from_attributes": True}


class BlessingResponse(BaseModel):
    id: int
    guest_name: str
    wishes: str

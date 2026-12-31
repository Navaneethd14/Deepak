from datetime import datetime

from sqlalchemy import DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class RSVP(Base):
    __tablename__ = "wedding_rsvps"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    guest_name: Mapped[str] = mapped_column(String(150), nullable=False)
    attendance: Mapped[str] = mapped_column(String(20), nullable=False)
    guest_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    wishes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

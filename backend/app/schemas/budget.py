from pydantic import BaseModel, Field, BeforeValidator
from typing import Annotated, Optional, Any
from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP

StrObjectId = Annotated[str, BeforeValidator(str)]


def _parse_money(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (float, int, str, Decimal)):
        return Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return value


MoneyField = Annotated[Decimal, BeforeValidator(_parse_money)]


class BudgetBase(BaseModel):
    category_name: str
    monthly_limit: MoneyField = Field(..., gt=0)
    month: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2000, le=2100)


class BudgetCreate(BudgetBase):
    pass


class BudgetUpdate(BaseModel):
    monthly_limit: Optional[MoneyField] = Field(None, gt=0)
    category_name: Optional[str] = None


class BudgetResponse(BudgetBase):
    id: StrObjectId
    profile_id: str
    spent_amount: Optional[Decimal] = Decimal("0.00")
    remaining_amount: Optional[Decimal] = Decimal("0.00")
    percentage_used: Optional[float] = 0.0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

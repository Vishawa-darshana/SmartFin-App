from pydantic import BaseModel, Field, BeforeValidator
from typing import Annotated, Optional, Literal, Any
from datetime import date as DateType, datetime
from decimal import Decimal, ROUND_HALF_UP

StrObjectId = Annotated[str, BeforeValidator(str)]


def _parse_money(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, float):
        return Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    if isinstance(value, (int, str, Decimal)):
        return Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return value


MoneyField = Annotated[Decimal, BeforeValidator(_parse_money)]


class TransactionBase(BaseModel):
    amount: MoneyField = Field(..., gt=0)
    type: Literal["INCOME", "EXPENSE"]
    category_name: str
    category_id: Optional[str] = None
    description: str
    date: DateType
    payment_method: Optional[str] = "Cash"
    notes: Optional[str] = None
    recurring_expense_id: Optional[str] = None


class TransactionCreate(TransactionBase):
    pass


class TransactionUpdate(BaseModel):
    amount: Optional[MoneyField] = Field(None, gt=0)
    type: Optional[Literal["INCOME", "EXPENSE"]] = None
    category_name: Optional[str] = None
    category_id: Optional[str] = None
    description: Optional[str] = None
    date: Optional[DateType] = None
    payment_method: Optional[str] = None
    notes: Optional[str] = None


class TransactionResponse(TransactionBase):
    id: StrObjectId
    profile_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

from pydantic import BaseModel, Field, BeforeValidator
from typing import Annotated, Optional, Literal, Any
from datetime import date as DateType, datetime
from decimal import Decimal, ROUND_HALF_UP

StrObjectId = Annotated[str, BeforeValidator(str)]
FrequencyType = Literal["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]


def _parse_money(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (float, int, str, Decimal)):
        return Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return value


MoneyField = Annotated[Decimal, BeforeValidator(_parse_money)]


class RecurringExpenseBase(BaseModel):
    name: str
    amount: MoneyField = Field(..., gt=0)
    category_name: str
    category_id: Optional[str] = None
    frequency: FrequencyType
    start_date: DateType
    next_payment_date: DateType
    end_date: Optional[DateType] = None
    notes: Optional[str] = None
    is_active: bool = True


class RecurringExpenseCreate(RecurringExpenseBase):
    pass


class RecurringExpenseUpdate(BaseModel):
    name: Optional[str] = None
    amount: Optional[MoneyField] = Field(None, gt=0)
    category_name: Optional[str] = None
    category_id: Optional[str] = None
    frequency: Optional[FrequencyType] = None
    next_payment_date: Optional[DateType] = None
    end_date: Optional[DateType] = None
    is_active: Optional[bool] = None
    notes: Optional[str] = None


class RecurringInstanceResponse(BaseModel):
    id: StrObjectId
    recurring_expense_id: str
    due_date: DateType
    amount: Decimal
    paid_date: Optional[DateType] = None
    transaction_id: Optional[str] = None
    status: str

    class Config:
        from_attributes = True


class RecurringExpenseResponse(RecurringExpenseBase):
    id: StrObjectId
    profile_id: str
    payment_status: str
    is_overdue: Optional[bool] = False
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

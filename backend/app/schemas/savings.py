from pydantic import BaseModel, Field, BeforeValidator
from typing import Annotated, Optional, List, Any
from datetime import date as DateType, datetime
from decimal import Decimal, ROUND_HALF_UP

StrObjectId = Annotated[str, BeforeValidator(str)]


def _parse_money(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (float, int, str, Decimal)):
        return Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return value


MoneyField = Annotated[Decimal, BeforeValidator(_parse_money)]


class ContributionBase(BaseModel):
    amount: MoneyField = Field(..., gt=0)
    contribution_date: Optional[DateType] = None
    notes: Optional[str] = None


class ContributionCreate(ContributionBase):
    pass


class ContributionResponse(ContributionBase):
    id: StrObjectId
    goal_id: str
    created_at: datetime

    class Config:
        from_attributes = True


class SavingsGoalBase(BaseModel):
    title: str
    target_amount: MoneyField = Field(..., gt=0)
    target_date: Optional[DateType] = None
    notes: Optional[str] = None


class SavingsGoalCreate(SavingsGoalBase):
    current_amount: Optional[MoneyField] = Decimal("0.00")


class SavingsGoalUpdate(BaseModel):
    title: Optional[str] = None
    target_amount: Optional[MoneyField] = Field(None, gt=0)
    current_amount: Optional[MoneyField] = None
    target_date: Optional[DateType] = None
    is_completed: Optional[bool] = None
    notes: Optional[str] = None


class SavingsGoalResponse(SavingsGoalBase):
    id: StrObjectId
    profile_id: str
    current_amount: Decimal
    remaining_amount: Optional[Decimal] = Decimal("0.00")
    progress_percentage: Optional[float] = 0.0
    required_monthly_savings: Optional[Decimal] = None
    is_completed: bool
    contributions: Optional[List[ContributionResponse]] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

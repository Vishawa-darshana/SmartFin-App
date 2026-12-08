from fastapi import APIRouter, Depends, Response
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

from app.api.dependencies import get_current_profile_id
from app.schemas.report import MonthlyReportResponse
from app.services.dashboard_service import get_dashboard_summary, get_dashboard_charts

router = APIRouter()


def _build_deterministic_insights(
    total_income: Decimal,
    total_expenses: Decimal,
    savings_rate: float,
    categories: list,
    budgets: list,
) -> List[str]:
    insights: List[str] = []

    if total_income == 0 and total_expenses == 0:
        insights.append("No income or expense transactions recorded for this month yet.")
        return insights

    if total_income > 0:
        if savings_rate >= 20:
            insights.append(
                f"Strong savings performance: You saved {savings_rate}% of your monthly income (Rs. {total_income - total_expenses:,.2f})."
            )
        elif savings_rate > 0:
            insights.append(
                f"Positive cashflow: You saved {savings_rate}% of your income, though aiming for 20%+ is recommended."
            )
        else:
            insights.append(
                f"Deficit warning: Monthly expenses exceeded income by Rs. {total_expenses - total_income:,.2f}."
            )

    if categories:
        top_cat = categories[0]
        insights.append(
            f"Top spending category is {top_cat.category} at Rs. {top_cat.amount:,.2f} ({top_cat.percentage}% of total expenses)."
        )

    over_budgets = [b for b in budgets if b.actual > b.budget]
    if over_budgets:
        names = ", ".join(b.category for b in over_budgets)
        insights.append(f"Budget alert: You exceeded your monthly limit in {names}.")
    elif budgets:
        insights.append("All active category budgets are currently within their monthly limits.")

    return insights


@router.get("/monthly", response_model=MonthlyReportResponse)
async def get_monthly_report(
    month: Optional[int] = None,
    year: Optional[int] = None,
    profile_id: str = Depends(get_current_profile_id),
):
    now = datetime.now()
    m = month or now.month
    y = year or now.year

    summary = await get_dashboard_summary(profile_id, m, y)
    charts = await get_dashboard_charts(profile_id, m, y)

    net_savings = summary.total_income - summary.total_expenses
    savings_rate = (
        round(float((net_savings / summary.total_income) * 100), 2)
        if summary.total_income > 0
        else 0.0
    )

    insights = _build_deterministic_insights(
        summary.total_income,
        summary.total_expenses,
        savings_rate,
        charts.category_distribution,
        charts.budget_vs_actual,
    )

    return MonthlyReportResponse(
        month=m,
        year=y,
        total_income=summary.total_income,
        total_expenses=summary.total_expenses,
        net_savings=net_savings,
        savings_rate_percentage=savings_rate,
        category_breakdown=[c.model_dump() for c in charts.category_distribution],
        budget_adherence=[b.model_dump() for b in charts.budget_vs_actual],
        insights=insights,
    )


@router.get("/financial-summary")
async def get_financial_summary(
    profile_id: str = Depends(get_current_profile_id),
):
    summary = await get_dashboard_summary(profile_id)
    return {
        "status": "ready",
        "profile_id": profile_id,
        "currency": summary.currency,
        "total_income": summary.total_income,
        "total_expenses": summary.total_expenses,
        "remaining_balance": summary.remaining_balance,
        "total_savings": summary.total_savings,
    }


@router.get("/export/pdf")
async def export_pdf_report(
    month: Optional[int] = None,
    year: Optional[int] = None,
    profile_id: str = Depends(get_current_profile_id),
):
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
    import io

    now = datetime.now()
    m = month or now.month
    y = year or now.year
    summary = await get_dashboard_summary(profile_id, m, y)
    charts = await get_dashboard_charts(profile_id, m, y)
    net_savings = summary.total_income - summary.total_expenses
    savings_rate = (
        round(float((net_savings / summary.total_income) * 100), 2)
        if summary.total_income > 0
        else 0.0
    )
    insights = _build_deterministic_insights(
        summary.total_income,
        summary.total_expenses,
        savings_rate,
        charts.category_distribution,
        charts.budget_vs_actual,
    )

    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)

    # Header
    p.setFont("Helvetica-Bold", 18)
    p.drawString(50, 750, f"SmartFin AI - Monthly Financial Report ({m:02d}/{y})")
    p.setFont("Helvetica", 10)
    p.drawString(50, 732, f"Generated on {now.strftime('%Y-%m-%d %H:%M')} | Currency: LKR (Rs.)")
    p.line(50, 722, 560, 722)

    # Summary Section
    y_pos = 695
    p.setFont("Helvetica-Bold", 13)
    p.drawString(50, y_pos, "1. Financial Summary")
    y_pos -= 20
    p.setFont("Helvetica", 11)
    p.drawString(65, y_pos, f"Total Income:       Rs. {summary.total_income:,.2f}")
    y_pos -= 18
    p.drawString(65, y_pos, f"Total Expenses:     Rs. {summary.total_expenses:,.2f}")
    y_pos -= 18
    p.drawString(65, y_pos, f"Net Cashflow:       Rs. {net_savings:,.2f}  (Savings Rate: {savings_rate}%)")
    y_pos -= 18
    p.drawString(65, y_pos, f"Total Goal Savings: Rs. {summary.total_savings:,.2f}")

    # Category Breakdown Section
    y_pos -= 32
    p.setFont("Helvetica-Bold", 13)
    p.drawString(50, y_pos, "2. Category-Wise Expense Breakdown")
    y_pos -= 20
    p.setFont("Helvetica", 10)
    if charts.category_distribution:
        for cat in charts.category_distribution:
            if y_pos < 80:
                p.showPage()
                y_pos = 750
            p.drawString(
                65,
                y_pos,
                f"- {cat.category}: Rs. {cat.amount:,.2f} ({cat.percentage}%)",
            )
            y_pos -= 16
    else:
        p.drawString(65, y_pos, "No expenses recorded for this month.")
        y_pos -= 16

    # Budget Performance Section
    y_pos -= 20
    p.setFont("Helvetica-Bold", 13)
    p.drawString(50, y_pos, "3. Budget Adherence")
    y_pos -= 20
    p.setFont("Helvetica", 10)
    if charts.budget_vs_actual:
        for b in charts.budget_vs_actual:
            if y_pos < 80:
                p.showPage()
                y_pos = 750
            status_lbl = "OVER BUDGET" if b.actual > b.budget else "Within Limit"
            p.drawString(
                65,
                y_pos,
                f"- {b.category}: Spent Rs. {b.actual:,.2f} / Limit Rs. {b.budget:,.2f} [{status_lbl}]",
            )
            y_pos -= 16
    else:
        p.drawString(65, y_pos, "No budgets configured for this month.")
        y_pos -= 16

    # Key Insights Section
    y_pos -= 20
    p.setFont("Helvetica-Bold", 13)
    p.drawString(50, y_pos, "4. Key Financial Insights")
    y_pos -= 20
    p.setFont("Helvetica", 10)
    for item in insights:
        if y_pos < 80:
            p.showPage()
            y_pos = 750
        p.drawString(65, y_pos, f"* {item[:95]}")
        y_pos -= 16

    p.showPage()
    p.save()
    buffer.seek(0)

    return Response(
        content=buffer.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=SmartFin_Report_{y}_{m:02d}.pdf"},
    )

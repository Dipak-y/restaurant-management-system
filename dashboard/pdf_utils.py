
from io import BytesIO
from decimal import Decimal

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, HRFlowable
    
from reportlab.lib.utils import ImageReader


def generate_order_report_pdf(
    restaurant,
    settings,
    orders,
    start_date=None,
    end_date=None,
    status="ALL",
):
    buffer = BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=15 * mm,
        leftMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
    )

    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="RestaurantTitle",
        parent=styles["Title"],
        fontSize=19,
        leading=23,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#222222"),
        spaceAfter=5,
    ))

    styles.add(ParagraphStyle(
        name="SmallCenter",
        parent=styles["Normal"],
        fontSize=8,
        leading=11,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#555555"),
    ))

    styles.add(ParagraphStyle(
        name="SectionHeading",
        parent=styles["Heading2"],
        fontSize=11,
        leading=14,
        spaceBefore=10,
        spaceAfter=7,
    ))

    story = []

    # Restaurant logo
    if restaurant and restaurant.logo:
        try:
            logo = Image(
                restaurant.logo.path,
                width=22 * mm,
                height=22 * mm,
            )
            logo.hAlign = "CENTER"
            story.append(logo)
            story.append(Spacer(1, 5))
        except (OSError, ValueError):
            pass

    # Restaurant information
    if restaurant:
        story.append(Paragraph(
            restaurant.name,
            styles["RestaurantTitle"],
        ))

        if restaurant.address:
            story.append(Paragraph(
                restaurant.address,
                styles["SmallCenter"],
            ))

        contact = " | ".join(
            value for value in [
                restaurant.phone,
                restaurant.email,
                restaurant.website,
            ] if value
        )

        if contact:
            story.append(Paragraph(contact, styles["SmallCenter"]))

    story.append(Spacer(1, 12))
    story.append(HRFlowable(
        width="100%",
        thickness=0.8,
        color=colors.HexColor("#CCCCCC"),
    ))
    story.append(Spacer(1, 12))

    # Report heading
    story.append(Paragraph(
        "ORDER REPORT",
        styles["Heading1"],
    ))

    period = (
        f"Period: {start_date or 'All'} to {end_date or 'All'}"
    )

    story.append(Paragraph(period, styles["Normal"]))
    story.append(Paragraph(
        f"Status Filter: {status}",
        styles["Normal"],
    ))
    story.append(Paragraph(
        f"Generated: {__import__('datetime').datetime.now().strftime('%d %b %Y, %I:%M %p')}",
        styles["Normal"],
    ))

    # Calculate summary
    total_orders = len(orders)
    completed_orders = [
        order for order in orders
        if order.status == "COMPLETED"
    ]

    def order_total(order):
        return sum(
            (
                item.unit_price * item.quantity
                for item in order.items.all()
            ),
            Decimal("0.00"),
        )

    total_revenue = sum(
        (order_total(order) for order in completed_orders),
        Decimal("0.00"),
    )

    story.append(Paragraph(
        "Report Summary",
        styles["SectionHeading"],
    ))

    summary_data = [
        ["Total Orders", "Completed Orders", "Completed Revenue"],
        [
            str(total_orders),
            str(len(completed_orders)),
            f"{settings.currency if settings else 'NPR'} {total_revenue:,.2f}",
        ],
    ]

    summary_table = Table(
        summary_data,
        colWidths=[55 * mm, 55 * mm, 65 * mm],
    )

    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EEEEEE")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#333333")),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CCCCCC")),
        ("PADDING", (0, 0), (-1, -1), 8),
    ]))

    story.append(summary_table)
    story.append(Spacer(1, 15))

    # Order details
    story.append(Paragraph(
        "Order Details",
        styles["SectionHeading"],
    ))

    currency = settings.currency if settings else "NPR"

    table_data = [[
        "Order No.",
        "Customer",
        "Table",
        "Date",
        "Status",
        "Amount",
    ]]

    for order in orders:
        amount = order_total(order)

        table_data.append([
            str(order.order_number)[:8],
            order.customer_name or "Walk-in",
            str(order.table.table_number),
            order.created_at.strftime("%d %b %Y"),
            order.get_status_display(),
            f"{currency} {amount:,.2f}",
        ])

    if len(table_data) == 1:
        table_data.append([
            "No orders found", "", "", "", "", ""
        ])

    order_table = Table(
        table_data,
        colWidths=[
            27 * mm,
            34 * mm,
            18 * mm,
            30 * mm,
            30 * mm,
            36 * mm,
        ],
        repeatRows=1,
    )

    order_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EEEEEE")),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 7),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CCCCCC")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (-1, 1), (-1, -1), "RIGHT"),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))

    story.append(order_table)

    # Footer
    story.append(Spacer(1, 20))
    story.append(HRFlowable(
        width="100%",
        thickness=0.5,
        color=colors.HexColor("#CCCCCC"),
    ))
    story.append(Spacer(1, 6))
    story.append(Paragraph(
        "Computer-generated report. No signature required.",
        styles["SmallCenter"],
    ))

    doc.build(story)

    pdf = buffer.getvalue()
    buffer.close()

    return pdf

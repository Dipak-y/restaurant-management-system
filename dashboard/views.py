
from django.utils import timezone
from django.db.models import Sum, F, Count
from rest_framework.views import APIView
from rest_framework.response import Response
from django.http import HttpResponse
from django.utils.dateparse import parse_date
from rest_framework.permissions import IsAuthenticated
from accounts.models import StaffAttendance
from reservation.models import Reservation

from orders.models import Order
from orders.serializers import OrderSerializer
from menu.models import MenuItem
from table.models import DinningTable

from restaurant.models import Restaurant, RestaurantSettings
from dashboard.pdf_utils import generate_order_report_pdf


class DashboardOverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()

        # Order statistics
        total_orders = Order.objects.count()

        today_orders = Order.objects.filter(
            created_at__date=today
        ).count()

        pending_orders = Order.objects.filter(
            status="PENDING"
        ).count()

        completed_orders = Order.objects.filter(
            status="COMPLETED"
        ).count()

        preparing_orders = Order.objects.filter(
            status="PREPARING"
        ).count()

        ready_orders = Order.objects.filter(
            status="READY"
        ).count()

        cancelled_orders = Order.objects.filter(
            status="CANCELLED"
        ).count()

        # Today's revenue from completed orders
        today_revenue = Order.objects.filter(
            status="COMPLETED",
            created_at__date=today
        ).aggregate(
            total=Sum(F("items__quantity") * F("items__unit_price"))
        )["total"] or 0

        # Table statistics
        total_tables = DinningTable.objects.count()

        active_tables = DinningTable.objects.filter(
            is_active=True
        ).count()

        # Menu statistics
        total_menu_items = MenuItem.objects.count()

        return Response({
            "total_orders": total_orders,
            "today_orders": today_orders,
            "pending_orders": pending_orders,
            "preparing_orders": preparing_orders,
            "ready_orders": ready_orders,
            "completed_orders": completed_orders,
            "cancelled_orders": cancelled_orders,
            "today_revenue": today_revenue,
            "total_tables": total_tables,
            "active_tables": active_tables,
            "total_menu_items": total_menu_items,
        })


class OrdersView(APIView):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.select_related("table").prefetch_related(
            "items__menu_item"
        ).order_by("-created_at")

    def get(self, request):
        orders = self.get_queryset()
        serializer = OrderSerializer(
            orders,
            many=True,
            context={"request": request}
        )
        return Response(serializer.data)

    def get(self, request):
        orders = self.get_queryset()

        serializer = OrderSerializer(
            orders,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)


class DashboardSalesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()

        sales = (
            Order.objects
            .filter(
                status="COMPLETED",
                created_at__date__lte=today
            )
            .values("created_at__date")
            .annotate(
                revenue=Sum(
                    F("items__quantity") * F("items__unit_price")
                ),
                total_orders=Count("id", distinct=True)
            )
            .order_by("created_at__date")
        )

        return Response([
            {
                "date": item["created_at__date"],
                "revenue": item["revenue"] or 0,
                "total_orders": item["total_orders"],
            }
            for item in sales
        ])


class OrderReportPDFView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")
        status = request.query_params.get("status", "ALL").upper()

        # Validate dates
        if start_date:
            start_date = parse_date(start_date)
            if not start_date:
                return Response(
                    {"error": "Invalid start_date. Use YYYY-MM-DD."},
                    status=400
                )

        if end_date:
            end_date = parse_date(end_date)
            if not end_date:
                return Response(
                    {"error": "Invalid end_date. Use YYYY-MM-DD."},
                    status=400
                )

        if start_date and end_date and start_date > end_date:
            return Response(
                {"error": "Start date cannot be after end date."},
                status=400
            )

        valid_statuses = [
            choice[0] for choice in Order.STATUS_CHOICES
        ]

        if status != "ALL" and status not in valid_statuses:
            return Response(
                {"error": "Invalid order status."},
                status=400
            )

        # Get orders
        orders = Order.objects.select_related(
            "table"
        ).prefetch_related(
            "items__menu_item"
        ).order_by("-created_at")

        if start_date:
            orders = orders.filter(created_at__date__gte=start_date)

        if end_date:
            orders = orders.filter(created_at__date__lte=end_date)

        if status != "ALL":
            orders = orders.filter(status=status)

        # Get restaurant information
        restaurant = Restaurant.objects.filter(
            is_active=True
        ).first()

        settings = None
        if restaurant:
            settings = RestaurantSettings.objects.filter(
                restaurant=restaurant
            ).first()

        # Generate PDF
        pdf = generate_order_report_pdf(
            restaurant=restaurant,
            settings=settings,
            orders=orders,
            start_date=start_date,
            end_date=end_date,
            status=status,
        )

        response = HttpResponse(
            pdf,
            content_type="application/pdf"
        )

        response["Content-Disposition"] = (
            'attachment; filename="order-report.pdf"'
        )

        return response


class OperationalReportsView(APIView):
    """Read-only operational reports. Deliberately excludes payment data."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        report = request.query_params.get("type", "").lower()
        start = request.query_params.get("start_date")
        end = request.query_params.get("end_date")
        for key, value in (("start_date", start), ("end_date", end)):
            if value and not parse_date(value):
                return Response({"error": f"Invalid {key}. Use YYYY-MM-DD."}, status=400)
        start_date, end_date = parse_date(start) if start else None, parse_date(end) if end else None
        if start_date and end_date and start_date > end_date:
            return Response({"error": "Start date cannot be after end date."}, status=400)

        if report == "reservations":
            rows = Reservation.objects.select_related("table").all()
            if start_date: rows = rows.filter(reservation_date__gte=start_date)
            if end_date: rows = rows.filter(reservation_date__lte=end_date)
            return Response({"rows": [{"id": r.id, "customer": r.customer_name, "date": r.reservation_date,
                "time": r.reservation_time, "guests": r.number_of_guests, "table": r.table.table_number if r.table else "Unassigned",
                "status": r.status} for r in rows], "total": rows.count(),
                "guests": rows.aggregate(total=Sum("number_of_guests"))["total"] or 0})

        if report == "staff":
            rows = StaffAttendance.objects.select_related("user").all()
            if start_date: rows = rows.filter(date__gte=start_date)
            if end_date: rows = rows.filter(date__lte=end_date)
            records = [{"id": r.id, "staff": r.staff_name or r.user.get_full_name() or r.user.username,
                "role": r.staff_role or "Staff", "date": r.date, "clock_in": r.clock_in, "clock_out": r.clock_out,
                "hours": round((r.clock_out-r.clock_in).total_seconds()/3600, 2) if r.clock_out else None,
                "status": r.status if r.clock_out else "MISSED_CLOCK_OUT"} for r in rows]
            return Response({"rows": records, "total": len(records), "hours": round(sum(r["hours"] or 0 for r in records), 2)})

        if report == "tables":
            tables = DinningTable.objects.all()
            rows = []
            for table in tables:
                orders = table.orders.all()
                if start_date: orders = orders.filter(created_at__date__gte=start_date)
                if end_date: orders = orders.filter(created_at__date__lte=end_date)
                rows.append({"table": table.table_number, "section": table.section or "—", "capacity": table.capacity,
                    "status": table.status, "orders": orders.count()})
            return Response({"rows": rows, "total": len(rows), "active": tables.filter(is_active=True).count()})

        if report in ("customers", "tax"):
            orders = Order.objects.exclude(customer_name="")
            if start_date: orders = orders.filter(created_at__date__gte=start_date)
            if end_date: orders = orders.filter(created_at__date__lte=end_date)
            if report == "customers":
                rows = orders.values("customer_name", "customer_phone").annotate(
                    orders=Count("id"), spend=Sum(F("items__quantity") * F("items__unit_price"))).order_by("-orders")
                return Response({"rows": list(rows), "total": orders.values("customer_phone").distinct().count()})
            completed = orders.filter(status="COMPLETED")
            subtotal = completed.aggregate(total=Sum(F("items__quantity") * F("items__unit_price")))["total"] or 0
            settings = RestaurantSettings.objects.filter(restaurant__is_active=True).first()
            rate = settings.tax_rate if settings else 0
            return Response({"orders": completed.count(), "tax_rate": rate, "taxable_sales": subtotal,
                "estimated_tax": subtotal * rate / 100, "currency": settings.currency if settings else "NPR"})

        return Response({"error": "Unknown report type."}, status=400)

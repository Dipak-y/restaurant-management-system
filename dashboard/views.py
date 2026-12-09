
from django.utils import timezone
from django.db.models import Sum, F, Count
from rest_framework.views import APIView
from rest_framework.response import Response
from django.http import HttpResponse
from django.utils.dateparse import parse_date
from rest_framework.permissions import IsAuthenticated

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
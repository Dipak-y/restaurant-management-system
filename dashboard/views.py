
from django.utils import timezone
from django.db.models import Sum, F, Count
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from orders.models import Order
from orders.serializers import OrderSerializer
from menu.models import MenuItem
from table.models import DinningTable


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

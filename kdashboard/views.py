from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone

from accounts.permissions import IsKitchen
from kitchen.models import KitchenOrder
from kitchen.serializers import KitchenOrderSerializer
from sdashboard import views as staff

ACTIVE = ["VERIFIED", "PREPARING"]
READY = ["READY"]
DONE = ["SERVED", "COMPLETED"]


class OrderSerializer(KitchenOrderSerializer):
    order_status = serializers.CharField(source="order.status", read_only=True)
    order_notes = serializers.CharField(source="order.notes", read_only=True)

    class Meta(KitchenOrderSerializer.Meta):
        fields = KitchenOrderSerializer.Meta.fields + ["order_status", "order_notes"]


class OrdersView(APIView):
    permission_classes = [IsKitchen]
    today = timezone.localdate()
    def get(self, request):
        orders = (
            KitchenOrder.objects.exclude(status="PENDING")
            .exclude(status="PENDING")
            .filter(received_at__date=self.today)
            .select_related("order", "order__table")
            .prefetch_related("items__order_item__menu_item")
        )
        live = orders.filter(order__status__in=ACTIVE + READY).order_by("received_at")
        done = orders.filter(order__status__in=DONE).order_by("-updated_at")[:50]
        return Response(OrderSerializer(list(live) + list(done), many=True).data)


class MyProfileView(staff.MyProfileView):
    permission_classes = [IsKitchen]


class MyDocumentView(staff.MyDocumentView):
    permission_classes = [IsKitchen]

from django.db import transaction

from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from orders.events import broadcast_order_updated

from accounts.permissions import IsKitchen
from .models import KitchenOrder, KitchenOrderItem
from .serializers import (
    KitchenOrderSerializer,
    KitchenOrderItemSerializer,
)


class KitchenOrderListView(generics.ListAPIView):
    serializer_class = KitchenOrderSerializer
    permission_classes = [IsKitchen]

    def get_queryset(self):
        return (
            KitchenOrder.objects
            .select_related("order", "order__table")
            .prefetch_related("items__order_item__menu_item")
            .filter(
                order__status__in=[
                    "VERIFIED",
                    "PREPARING",
                    "READY",
                    "COMPLETED",
                ],
                status__in=[
                    "PREPARING",
                    "READY",
                    "COMPLETED",
                ]
            )
            .order_by("received_at")
        )


class KitchenOrderStatusUpdateView(APIView):
    permission_classes = [IsKitchen]

    def patch(self, request, pk):
        return Response(
            {
                "detail": (
                    "Kitchen order status is updated automatically "
                    "based on individual item statuses. "
                    "Please update individual items instead."
                )
            },
            status=status.HTTP_400_BAD_REQUEST
        )


class KitchenOrderItemStatusUpdateView(APIView):
    permission_classes = [IsKitchen]

    def patch(self, request, pk):
        new_status = request.data.get("status")

        allowed_transitions = {
            "PENDING": ["PREPARING"],
            "PREPARING": ["READY"],
        }

        try:
            with transaction.atomic():

                kitchen_item = KitchenOrderItem.objects.select_for_update().get(
                    pk=pk
                )

                kitchen_order = KitchenOrder.objects.select_for_update().get(
                    pk=kitchen_item.kitchen_order_id
                )

                order = kitchen_order.order

                current_status = kitchen_item.status

                if new_status not in allowed_transitions.get(
                    current_status, []
                ):
                    return Response(
                        {
                            "error": (
                                f"Cannot change item status from "
                                f"{current_status} to {new_status}."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if order.status in ["COMPLETED", "CANCELLED"]:
                    return Response(
                        {
                            "error": "This order is already closed."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Update individual kitchen item
                kitchen_item.status = new_status
                kitchen_item.save(update_fields=["status"])

                # When kitchen starts preparing an item
                if new_status == "PREPARING":
                    if order.status == "VERIFIED":
                        order.status = "PREPARING"
                        order.save(
                            update_fields=["status", "updated_at"]
                        )

                    kitchen_order.status = "PREPARING"
                    kitchen_order.save(
                        update_fields=["status", "updated_at"]
                    )

                # Check whether every item is ready or has already
                # been served/completed
                if new_status == "READY":
                    all_items_ready = not kitchen_order.items.exclude(
                        status__in=["READY", "SERVED", "COMPLETED"]
                    ).exists()

                    if all_items_ready:
                        kitchen_order.status = "READY"
                        kitchen_order.save(
                            update_fields=["status", "updated_at"]
                        )

                        order.status = "READY"
                        order.save(
                            update_fields=["status", "updated_at"]
                        )

        except KitchenOrderItem.DoesNotExist:
            return Response(
                {"detail": "Kitchen item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        broadcast_order_updated(order)

        
        return Response(
            {
                "message": "Kitchen item status updated successfully.",
                "item": KitchenOrderItemSerializer(kitchen_item).data,
                "kitchen_order_status": kitchen_order.status,
                "order_status": order.status,
            },
            status=status.HTTP_200_OK
        )

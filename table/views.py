
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

from .models import DinningTable
from .serializers import DinningTableSerializer, PublicTableSerializer

from sdashboard.models import WaiterCall
from sdashboard.realtime import notify_waiters
from accounts.permissions import IsAdminOrManager


# Admin: List all tables and create new tables
class DinningTableListView(generics.ListCreateAPIView):
    serializer_class = DinningTableSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return DinningTable.objects.all().order_by("table_number")


# Admin: View, edit and delete individual tables
class DinningTableDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = DinningTableSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return DinningTable.objects.all()


# Customer: Look up a table using its QR token
class TableQRLookupView(generics.RetrieveAPIView):
    serializer_class = PublicTableSerializer
    lookup_field = "qr_token"
    lookup_url_kwarg = "qr_token"
    permission_classes = [AllowAny]

    def get_queryset(self):
        return DinningTable.objects.filter(is_active=True)


class CallWaiterView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, qr_token):
        table = DinningTable.objects.filter(qr_token=qr_token, is_active=True).first()
        if not table:
            return Response({"detail": "Invalid or inactive table QR code."}, status=status.HTTP_404_NOT_FOUND)

        call_id = request.query_params.get("call_id")
        call = WaiterCall.objects.filter(pk=call_id, table=table).first() if call_id else None
        if not call:
            return Response({"detail": "Waiter request not found."}, status=status.HTTP_404_NOT_FOUND)

        if call.resolved_at:
            return Response({"accepted": True, "detail": "A staff member has accepted your request and is on the way."})

        return Response({"accepted": False})

    def post(self, request, qr_token):
        table = DinningTable.objects.filter(qr_token=qr_token, is_active=True).first()
        if not table:
            return Response({"detail": "Invalid or inactive table QR code."}, status=status.HTTP_404_NOT_FOUND)

        
        call = WaiterCall.objects.filter(table=table, resolved_at__isnull=True).first()
        if not call:
            call = WaiterCall.objects.create(table=table)
        notify_waiters({
            "type": "waiter_call",
            "call_id": call.id,
            "table_number": table.table_number,
            "message": f"Calling from table {table.table_number}.",
        })

        return Response({"call_id": call.id, "detail": "Your request has been sent. We’ll let you know when a staff member accepts."}, status=status.HTTP_200_OK)

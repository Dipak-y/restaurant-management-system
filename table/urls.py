import os
from django.urls import path
from .views import CallWaiterView, DinningTableDetailView, DinningTableListView, TableQRLookupView

urlpatterns = [
    path("", DinningTableListView.as_view(), name="table-list"),
    path("<int:pk>/", DinningTableDetailView.as_view(), name="table-detail"),
    path("qr/<uuid:qr_token>/", TableQRLookupView.as_view(), name="table-qr-lookup"),
    path("qr/<uuid:qr_token>/call-waiter/", CallWaiterView.as_view(), name="table-call-waiter"),
]

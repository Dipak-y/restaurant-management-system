from django.urls import path
from dashboard.views import DashboardOverviewView, OrdersView, DashboardSalesView, OrderReportPDFView, OperationalReportsView


urlpatterns = [
    path("overview/", DashboardOverviewView.as_view(), name="dashboard-overview"),
    path("orders/", OrdersView.as_view(), name="dashboard-orders"),
    path("sales/", DashboardSalesView.as_view(), name="dashboard-sales"),
    path("reports/orders/pdf/", OrderReportPDFView.as_view(), name="order-report-pdf"),
    path("reports/operations/", OperationalReportsView.as_view(), name="operational-reports"),
]

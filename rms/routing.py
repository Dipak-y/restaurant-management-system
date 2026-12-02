from django.urls import path

from orders.consumers import OrderConsumer

websocket_urlpatterns = [
    path("ws/orders/", OrderConsumer.as_asgi(), name="order-websocket",),
]
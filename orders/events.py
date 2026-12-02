
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def broadcast_new_order(order):
    channel_layer = get_channel_layer()

    event = {
        "type": "new_order",
        "order_id": order.id,
        "message": "A new customer order has been placed!",
    }

    # Notify Admin dashboard
    async_to_sync(channel_layer.group_send)(
        "admins",
        event
    )

    # Notify Staff dashboard
    async_to_sync(channel_layer.group_send)(
        "waiters",
        event
    )



def broadcast_order_updated(order):
    channel_layer = get_channel_layer()

    event = {
        "type": "order_updated",
        "order_id": order.id,
        "message": f"Order #{order.id} status updated to {order.status}.",
    }

    for group in ["admins", "waiters", "kitchen", f"customer_order_{order.id}"]:
        async_to_sync(channel_layer.group_send)(group, event)    

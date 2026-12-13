from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def notify_waiters(event):
    """Send a live message to every staff dashboard that is open."""
    layer = get_channel_layer()
    if layer:
        async_to_sync(layer.group_send)("waiters", event)
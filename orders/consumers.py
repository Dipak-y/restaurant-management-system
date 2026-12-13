
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async


@database_sync_to_async
def get_user_role(user):
    if user.is_superuser:
        return "ADMIN"

    try:
        profile = user.staff_profile

        if profile.is_active:
            return profile.role

    except Exception:
        pass

    return None


class OrderConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):
        self.groups_to_join = []

        # Customer connection
        customer_order_id = self.scope.get("customer_order_id")

        if customer_order_id:
            group = f"customer_order_{customer_order_id}"

            await self.channel_layer.group_add(
                group,
                self.channel_name
            )

            self.groups_to_join.append(group)
            await self.accept()

            print(f"Customer WebSocket connected to order {customer_order_id}")
            return

        # Staff/Admin connection
        user = self.scope.get("user")

        if not user or not user.is_authenticated:
            await self.close(code=4401)
            return

        role = await get_user_role(user)

        role_groups = {
            "ADMIN": "admins",
            "MANAGER": "waiters",
            "WAITER": "waiters",
            "KITCHEN": "kitchen",
        }

        group = role_groups.get(role)

        if not group:
            await self.close(code=4403)
            return

        await self.channel_layer.group_add(
            group,
            self.channel_name
        )

        self.groups_to_join.append(group)

        # Important: accept the WebSocket connection
        await self.accept()

        print(f"WebSocket connected: {user.username} -> {group}")

    async def disconnect(self, close_code):
        for group in getattr(self, "groups_to_join", []):
            await self.channel_layer.group_discard(
                group,
                self.channel_name
            )

    async def receive_json(self, content, **kwargs):
        if content.get("action") == "test":
            for group in self.groups_to_join:
                await self.channel_layer.group_send(
                    group,
                    {
                        "type": "test_message",
                        "message": "Hello from Django Channels!",
                    }
                )

    async def new_order(self, event):
        await self.send_json({
            "type": "new_order",
            "order_id": event["order_id"],
            "message": event["message"],
        })

    async def order_updated(self, event):
        await self.send_json({
            "type": "order_updated",
            "order_id": event["order_id"],
            "message": event.get(
                "message",
                "Order status updated!"
            ),
        })

    async def waiter_call(self, event):
        await self.send_json({
            "type": "waiter_call",
            "call_id": event.get("call_id"),
            "table_number": event["table_number"],
            "message": event["message"],
        })

    async def waiter_call_resolved(self, event):
        await self.send_json({"type": "waiter_call_resolved", "call_id": event["call_id"]})

    async def test_message(self, event):
        await self.send_json({
            "type": "test_message",
            "message": event["message"],
        })

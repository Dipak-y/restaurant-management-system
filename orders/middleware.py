
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from rest_framework_simplejwt.tokens import AccessToken
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.core import signing


@database_sync_to_async
def get_user_from_token(token):
    try:
        access_token = AccessToken(token)
        user_id = access_token["user_id"]

        User = get_user_model()
        user = User.objects.get(id=user_id, is_active=True)

        return user

    except Exception:
        return AnonymousUser()


class JWTAuthMiddleware:

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        query_string = scope.get("query_string", b"").decode()
        params = parse_qs(query_string)

        # Customer authentication
        customer_tokens = params.get("customer_token")

        if customer_tokens:
            try:
                data = signing.loads(
                    customer_tokens[0],
                    salt="customer-order-tracking",
                    max_age=86400,
                )

                scope["customer_order_id"] = data["order_id"]
                scope["user"] = AnonymousUser()

            except signing.BadSignature:
                scope["user"] = AnonymousUser()

        # Staff/Admin authentication
        else:
            token_values = params.get("token")

            if token_values:
                scope["user"] = await get_user_from_token(token_values[0])
            else:
                scope["user"] = AnonymousUser()

        return await self.app(scope, receive, send)

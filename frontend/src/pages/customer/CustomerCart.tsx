
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Minus, Plus, Trash2, ShoppingCart } from "lucide-react";

import { useCart } from "../../context/CartContext";

export default function CustomerCart() {
  const { qrToken } = useParams();
  const navigate = useNavigate();

  const {
    items,
    updateQuantity,
    removeFromCart,
    updateInstructions,
    totalItems,
    totalPrice,
  } = useCart();

  const handleCheckout = () => {
    navigate(`/table/${qrToken}/checkout`);
  };

  return (
    <div className="min-h-screen">

      {/* Header */}
      <header className="bg-surface px-5 py-6 shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center gap-4">
          <button
            onClick={() => navigate(`/table/${qrToken}`)}
            className="rounded-lg p-2 text-ink-muted hover:bg-surface-2"
          >
            <ArrowLeft size={22} />
          </button>

          <div>
            <h1 className="text-2xl font-bold text-ink">
              Your Cart
            </h1>
            <p className="text-sm text-ink-muted">
              Review your selected items
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8">

        {items.length === 0 ? (
          <div className="rounded-xl bg-surface p-10 text-center shadow-sm">
            <ShoppingCart
              size={48}
              className="mx-auto mb-4 text-ink-faint"
            />

            <h2 className="text-xl font-semibold text-ink">
              Your cart is empty
            </h2>

            <p className="mt-2 text-ink-muted">
              Add some delicious food from our menu.
            </p>

            <button
              onClick={() => navigate(`/table/${qrToken}/menu`)}
              className="mt-6 rounded-lg bg-brand px-6 py-3 font-medium text-white hover:bg-brand-hover"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">

            {/* Cart Items */}
            <div className="space-y-5 lg:col-span-2">

              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-surface p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">

                    {/* Food Image */}
                    {item.image ? (
                      <img
                        src={
                          item.image.startsWith("http")
                            ? item.image
                            : `http://127.0.0.1:8000${item.image}`
                        }
                        alt={item.name}
                        className="h-28 w-full rounded-lg object-cover sm:w-32"
                      />
                    ) : (
                      <div className="flex h-28 w-full items-center justify-center rounded-lg bg-brand/10 text-sm text-aqua sm:w-32">
                        No image
                      </div>
                    )}

                    {/* Food Details */}
                    <div className="flex-1">

                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-ink">
                            {item.name}
                          </h3>

                          <p className="mt-1 text-sm text-ink-muted">
                            NPR {item.price.toFixed(2)} each
                          </p>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-danger hover:text-danger"
                          title="Remove item"
                        >
                          <Trash2 size={19} />
                        </button>
                      </div>

                      {/* Quantity Controls */}
                      <div className="mt-4 flex items-center justify-between">

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            className="rounded-lg border p-2 hover:bg-surface-2"
                          >
                            <Minus size={16} />
                          </button>

                          <span className="font-semibold">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            className="rounded-lg border p-2 hover:bg-surface-2"
                          >
                            <Plus size={16} />
                          </button>
                        </div>

                        <p className="font-semibold text-ink">
                          NPR {(item.price * item.quantity).toFixed(2)}
                        </p>

                      </div>

                    </div>
                  </div>

                  {/* Special Instructions */}
                  <div className="mt-5">
                    <label className="mb-2 block text-sm font-medium text-ink">
                      Special Instructions
                    </label>

                    <textarea
                      value={item.special_instructions}
                      onChange={(event) =>
                        updateInstructions(item.id, event.target.value)
                      }
                      placeholder="Example: Less spicy, no onion..."
                      rows={2}
                      className="w-full rounded-lg border border-line p-3 text-sm outline-none focus:border-aqua"
                    />
                  </div>

                </div>
              ))}

            </div>

            {/* Order Summary */}
            <div className="h-fit rounded-xl bg-surface p-6 shadow-sm">

              <h2 className="text-lg font-semibold text-ink">
                Order Summary
              </h2>

              <div className="mt-5 flex justify-between text-sm text-ink-muted">
                <span>Total Items</span>
                <span>{totalItems}</span>
              </div>

              <div className="mt-4 flex justify-between text-sm text-ink-muted">
                <span>Subtotal</span>
                <span>NPR {totalPrice.toFixed(2)}</span>
              </div>

              <div className="my-5 border-t border-line" />

              <div className="flex justify-between font-bold text-ink">
                <span>Total</span>
                <span>NPR {totalPrice.toFixed(2)}</span>
              </div>

              <p className="mt-3 text-xs text-ink-faint">
                Taxes and service charges, if applicable, will be calculated at checkout.
              </p>

              <button
                onClick={handleCheckout}
                className="mt-6 w-full rounded-lg bg-brand py-3 font-semibold text-white transition hover:bg-brand-hover"
              >
                Proceed to Checkout
              </button>

              <button
                onClick={() => navigate(`/table/${qrToken}/menu`)}
                className="mt-3 w-full rounded-lg border border-line py-3 font-medium text-ink hover:bg-surface-2"
              >
                Continue Ordering
              </button>

            </div>

          </div>
        )}

      </main>
    </div>
  );
}

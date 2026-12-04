
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ShoppingCart, Plus, LoaderCircle } from "lucide-react";

import api from "../../services/api";
import { useCart } from "../../context/CartContext";
import CoffeeCup, { BeanMark } from "../../components/CoffeeCup";

interface Table {
  id: number;
  table_number: string;
  section?: string;
}

interface Category {
  id: number;
  name: string;
}

interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: string | number;
  image: string | null;
  category: number;
  is_available: boolean;
}

export default function CustomerMenu() {
  const { qrToken } = useParams<{ qrToken: string }>();
  const navigate = useNavigate();

  const { addToCart, totalItems, totalPrice } = useCart();

  const [table, setTable] = useState<Table | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!qrToken) {
      setError("Invalid table QR code.");
      setLoading(false);
      return;
    }

    const fetchMenu = async () => {
      try {
        setLoading(true);
        setError("");

        const [tableResponse, categoryResponse, menuResponse] =
          await Promise.all([
            api.get(`/table/qr/${qrToken}/`),
            api.get("/menu/categories/"),
            api.get("/menu/items/"),
          ]);

        setTable(tableResponse.data);

        const categoryData = categoryResponse.data;
        setCategories(
          Array.isArray(categoryData)
            ? categoryData
            : categoryData.results || []
        );

        const menuData = menuResponse.data;
        setMenuItems(
          Array.isArray(menuData) ? menuData : menuData.results || []
        );
      } catch (err) {
        console.error("Menu loading error:", err);
        setError("Unable to load the menu. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchMenu();
  }, [qrToken]);

  const filteredItems =
    selectedCategory === null
      ? menuItems
      : menuItems.filter(
          (item) => item.category === selectedCategory
        );

  const handleAddToCart = (item: MenuItem) => {
    addToCart({
      id: item.id,
      name: item.name,
      price: Number(item.price),
      image: item.image,
    });
  };

  const getImageUrl = (image: string | null) => {
    if (!image) return null;

    if (image.startsWith("http")) {
      return image;
    }

    return `http://127.0.0.1:8000${image}`;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3 text-ink-muted">
          <LoaderCircle className="animate-spin" size={24} />
          <span>Loading menu...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="text-center">
          <p className="mb-4 text-danger">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-brand px-5 py-2 text-white"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const pill = (active: boolean) =>
    `min-h-11 shrink-0 rounded-full px-5 text-sm font-medium transition-colors ${
      active
        ? "bg-aqua text-canvas"
        : "border border-line bg-surface text-ink-muted hover:border-aqua/50 hover:text-ink"
    }`;

  return (
    <div className="min-h-screen pb-28">
      <header className="glass sticky top-0 z-20 border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2">
              <BeanMark />
            </span>
            <div>
              <p className="font-display text-base font-semibold leading-tight">Brew &amp; Bean</p>
              {table && (
                <p className="text-xs text-ink-muted">
                  Table {table.table_number}
                  {table.section ? ` · ${table.section}` : ""}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={() => navigate(`/table/${qrToken}/cart`)}
            aria-label={`Open cart, ${totalItems} items`}
            className="flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            <ShoppingCart size={18} aria-hidden="true" />
            Cart
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">{totalItems}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4">
        <section className="glow-ring relative mt-6 grid items-center gap-6 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-surface-2 to-surface px-6 py-10 sm:px-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-sm font-medium text-aqua">Scan · Order · Enjoy</p>
            <h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">
              Fresh from the kitchen, straight to your table.
            </h1>
            <p className="mt-3 max-w-md text-ink-muted">
              Browse the menu, add your favourites and we’ll bring everything to{" "}
              {table ? `table ${table.table_number}` : "your table"}.
            </p>
          </div>
          <CoffeeCup className="mx-auto hidden w-64 md:block lg:w-72" />
        </section>

        <nav aria-label="Menu categories" className="mt-8 flex gap-3 overflow-x-auto pb-2">
          <button onClick={() => setSelectedCategory(null)} aria-pressed={selectedCategory === null} className={pill(selectedCategory === null)}>
            All items
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              aria-pressed={selectedCategory === category.id}
              className={pill(selectedCategory === category.id)}
            >
              {category.name}
            </button>
          ))}
        </nav>

        <section className="mt-6">
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="text-2xl font-semibold">
              {selectedCategory === null
                ? "All items"
                : categories.find((category) => category.id === selectedCategory)?.name}
            </h2>
            <span className="text-sm text-ink-muted">{filteredItems.length} items</span>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface py-16 text-center text-ink-muted">
              Nothing on the menu in this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-all hover:-translate-y-0.5 hover:border-aqua/40"
                >
                  <div className="relative aspect-[4/3] bg-surface-2">
                    {item.image ? (
                      <img
                        src={getImageUrl(item.image) || ""}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-faint">
                        <BeanMark size={40} />
                        <span className="text-xs">Photo coming soon</span>
                      </div>
                    )}
                    <span className="absolute bottom-3 right-3 rounded-full bg-canvas/80 px-3 py-1 text-sm font-semibold text-aqua backdrop-blur">
                      Rs. {Number(item.price).toFixed(2)}
                    </span>
                    {!item.is_available && (
                      <span className="absolute left-3 top-3 rounded-full bg-danger-solid px-3 py-1 text-xs font-semibold text-white">
                        Sold out
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="text-lg font-semibold">{item.name}</h3>
                    <p className="mt-1 line-clamp-2 min-h-10 text-sm text-ink-muted">
                      {item.description || "Freshly prepared to order."}
                    </p>
                    <button
                      disabled={!item.is_available}
                      onClick={() => handleAddToCart(item)}
                      className={`mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 font-semibold transition-colors ${
                        item.is_available
                          ? "bg-brand text-white hover:bg-brand-hover"
                          : "bg-surface-2 text-ink-faint"
                      }`}
                    >
                      <Plus size={18} aria-hidden="true" />
                      {item.is_available ? "Add to cart" : "Unavailable"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {totalItems > 0 && (
        <div className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-2xl">
          <button
            onClick={() => navigate(`/table/${qrToken}/cart`)}
            className="glass glow-ring flex min-h-14 w-full items-center justify-between rounded-full border border-aqua/30 px-6 text-ink shadow-lg"
          >
            <span className="flex items-center gap-2 font-medium">
              <ShoppingCart size={20} className="text-aqua" aria-hidden="true" />
              View cart · {totalItems} {totalItems === 1 ? "item" : "items"}
            </span>
            <span className="font-semibold text-aqua">Rs. {totalPrice.toFixed(2)}</span>
          </button>
        </div>
      )}
    </div>
  );
}

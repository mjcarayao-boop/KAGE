
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { clearTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

type Section = "dashboard" | "products" | "customers" | "orders" | "payments";

type Product = {
  id: number;
  category_id: number | null;
  category_name?: string;
  product_name: string;
  description?: string;
  price: number;
  stock: number;
  status: string;
  image_url?: string | null;
};

type Customer = {
  id: number;
  full_name?: string;
  username?: string;
  email?: string;
  phone?: string;
  address?: string;
  role?: string;
  created_at?: string;
};

type Order = {
  id: number;
  full_name?: string;
  email?: string;
  order_status?: string;
  total_amount?: number | string;
  created_at?: string;
};

type Payment = {
  id: number;
  order_id: number;
  user_id?: number;
  amount?: number | string;
  payment_method?: string;
  payment_status?: string;
  created_at?: string;
};

type ProductForm = {
  category_id: string;
  product_name: string;
  description: string;
  price: string;
  stock: string;
  status: string;
  image_url: string;
};

const emptyForm: ProductForm = {
  category_id: "1",
  product_name: "",
  description: "",
  price: "",
  stock: "",
  status: "active",
  image_url: "",
};

const navigation: { id: Section; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "⌂" },
  { id: "products", label: "Products", icon: "▦" },
  { id: "customers", label: "Customers", icon: "♧" },
  { id: "orders", label: "Orders", icon: "▤" },
  { id: "payments", label: "Payments", icon: "₱" },
];

const money = (value?: number | string) =>
  `₱${Number(value || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const dateText = (value?: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const statusClass = (status?: string) => {
  const value = (status || "").toLowerCase();

  if (["active", "paid", "delivered", "confirmed"].includes(value)) {
    return "border-[#A8C18E]/30 bg-[#A8C18E]/10 text-[#C3D8AE]";
  }

  if (["pending", "processing", "shipped"].includes(value)) {
    return "border-yellow-400/30 bg-yellow-400/10 text-yellow-200";
  }

  return "border-red-400/30 bg-red-400/10 text-red-300";
};

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const [section, setSection] = useState<Section>("dashboard");

  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [notification, setNotification] = useState("");

  const [imageError, setImageError] = useState(false);

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "13px 15px",
    background: "rgba(10,15,12,0.75)",
    border: "1px solid rgba(255,255,255,0.16)",
    borderRadius: "8px",
    color: "white",
    outline: "none",
    fontSize: "14px",
  };

  const cardStyle: React.CSSProperties = {
    background: "rgba(17,19,20,0.76)",
    backdropFilter: "blur(15px)",
    WebkitBackdropFilter: "blur(15px)",
    border: "1px solid rgba(255,255,255,0.13)",
    borderRadius: "16px",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    marginBottom: "9px",
    fontSize: "11px",
    color: "#A8C18E",
    letterSpacing: "1.5px",
  };

  const notify = (message: string) => {
    setNotification(message);
  };

  const handleLogout = () => {
    clearTokens();
    router.replace(CONFIG.ROUTES.LOGIN);
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [productData, customerData, orderData, paymentData] =
        await Promise.all([
          apiClient<Product[]>("/admin/products", {
            requiresAuth: true,
          }),
          apiClient<Customer[]>("/admin/users", {
            requiresAuth: true,
          }),
          apiClient<Order[]>("/admin/orders", {
            requiresAuth: true,
          }),
          apiClient<Payment[]>("/admin/payments", {
            requiresAuth: true,
          }),
        ]);

      setProducts(Array.isArray(productData) ? productData : []);
      setCustomers(Array.isArray(customerData) ? customerData : []);
      setOrders(Array.isArray(orderData) ? orderData : []);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Unable to load store information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isChecking) {
      loadData();
    }
  }, [isChecking, loadData]);

  const activeProducts = products.filter(
    (product) => product.status === "active"
  );

  const lowStock = products.filter(
    (product) => Number(product.stock) <= 10
  );

  const totalStock = products.reduce(
    (total, product) => total + Number(product.stock || 0),
    0
  );

  const totalRevenue = payments
    .filter((payment) => payment.payment_status === "paid")
    .reduce((total, payment) => total + Number(payment.amount || 0), 0);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.product_name
          ?.toLowerCase()
          .includes(search.toLowerCase()) ||
        product.category_name
          ?.toLowerCase()
          .includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "all" ||
        String(product.category_id) === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setImageError(false);
    setFormOpen(true);
  };

  const openEditForm = (product: Product) => {
    setEditingId(product.id);

    setForm({
      category_id: String(product.category_id ?? 1),
      product_name: product.product_name || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
      status: product.status || "active",
      image_url: product.image_url || "",
    });

    setImageError(false);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setImageError(false);
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const price = Number(form.price);
    const stock = Number(form.stock);

    if (!form.product_name.trim()) {
      notify("Product name is required.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      notify("Enter a valid product price.");
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      notify("Stock must be a non-negative whole number.");
      return;
    }

    const imageUrl = form.image_url.trim();

    if (imageUrl && !/^https?:\/\/.+/i.test(imageUrl)) {
      notify("Please enter a valid image URL.");
      return;
    }

    const payload = {
      category_id: Number(form.category_id),
      product_name: form.product_name.trim(),
      description: form.description.trim() || null,
      price,
      stock,
      status: form.status,
      image_url: imageUrl || null,
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await apiClient(`/products/${editingId}`, {
          method: "PATCH",
          requiresAuth: true,
          body: JSON.stringify(payload),
        });
      } else {
        await apiClient("/products", {
          method: "POST",
          requiresAuth: true,
          body: JSON.stringify(payload),
        });
      }

      closeForm();
      notify(
        editingId !== null
          ? "Product updated successfully."
          : "Product added successfully."
      );

      await loadData();
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async () => {
    if (!deleteTarget) return;

    try {
      setSaving(true);

      await apiClient(`/products/${deleteTarget.id}`, {
        method: "DELETE",
        requiresAuth: true,
      });

      setDeleteTarget(null);
      notify("Product deleted successfully.");
      await loadData();
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Unable to delete product."
      );
    } finally {
      setSaving(false);
    }
  };

  if (isChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101112] text-white">
        Verifying session...
      </main>
    );
  }

  const sectionTitle: Record<Section, string> = {
    dashboard: "Store Overview",
    products: "Product Collection",
    customers: "Customer Management",
    orders: "Order Management",
    payments: "Payment Records",
  };

  return (
    <main className="relative isolate min-h-screen overflow-x-clip bg-[#101112] text-white">

      {/* KAGE BACKGROUND */}
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/bgHome.png')",
          backgroundAttachment: "fixed",
        }}
      />

      <div className="fixed inset-0 -z-10 bg-black/65" />

      <div className="relative mx-auto min-h-screen max-w-[1500px] px-4 py-6 sm:px-7 lg:px-10">

        {/* TOP NAVIGATION */}
        <header className="sticky top-3 z-40 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#101112]/90 px-5 py-4 shadow-xl backdrop-blur-2xl">

          <div className="shrink-0">
            <h1 className="text-xl font-bold tracking-[0.25em]">
              KAGE
            </h1>
            <p className="text-[10px] tracking-[0.2em] text-white/45">
              CLOTHING STORE
            </p>
          </div>

          <nav className="flex flex-1 flex-wrap items-center justify-center gap-2">
            {navigation.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id);
                  setSearch("");
                }}
                className={`rounded-lg px-3 py-2 text-xs font-medium transition sm:px-4 sm:text-sm ${
                  section === item.id
                    ? "bg-[#A8C18E]/15 text-[#C3D8AE]"
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="mr-2">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white/80 transition hover:border-[#A8C18E] hover:text-[#A8C18E]"
          >
            Logout
          </button>
        </header>

        {/* PAGE HEADING */}
        <section className="mb-8 mt-10">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#A8C18E]">
            KAGE ADMINISTRATION
          </p>

          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl">
                {sectionTitle[section]}
              </h2>
              <p className="mt-2 text-sm text-white/50">
                Manage your clothing store and monitor your collections.
              </p>
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="rounded-lg border border-white/20 px-4 py-2.5 text-sm text-white/75 transition hover:border-[#A8C18E] hover:text-[#A8C18E]"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>
        </section>

        {/* DASHBOARD */}
        {section === "dashboard" && (
          <section className="space-y-8">

            <div
              className="rounded-3xl border border-white/15 bg-[#111314]/70 p-7 shadow-xl backdrop-blur-xl sm:p-10"
            >
              <p className="text-xs font-semibold tracking-[0.3em] text-[#A8C18E]">
                FASHION • STYLE • EXPRESSION
              </p>

              <h3 className="mt-5 max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">
                Welcome to KAGE.
                <span className="block text-white/60">
                  Manage your collection.
                </span>
              </h3>

              <p className="mt-5 max-w-xl text-sm leading-7 text-white/55">
                Keep track of your products, customers, orders, and payments
                in one place. Explore your collection through the product
                storefront.
              </p>

              <button
                onClick={() => setSection("products")}
                className="mt-7 rounded-lg bg-[#A8C18E] px-6 py-3 text-sm font-bold text-[#101710] transition hover:bg-[#BDD2A5]"
              >
                View Product Collection →
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "TOTAL PRODUCTS",
                  value: products.length,
                  detail: `${activeProducts.length} active products`,
                },
                {
                  label: "TOTAL CUSTOMERS",
                  value: customers.length,
                  detail: "Registered accounts",
                },
                {
                  label: "TOTAL ORDERS",
                  value: orders.length,
                  detail: "Recorded transactions",
                },
                {
                  label: "PAID REVENUE",
                  value: money(totalRevenue),
                  detail: "Successful payments",
                },
              ].map((item) => (
                <div key={item.label} style={cardStyle} className="p-6">
                  <p className="text-[10px] tracking-[0.2em] text-[#A8C18E]">
                    {item.label}
                  </p>
                  <h3 className="mt-4 text-3xl font-bold">
                    {item.value}
                  </h3>
                  <p className="mt-2 text-xs text-white/40">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-5 lg:grid-cols-2">

              <div style={cardStyle} className="p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">
                    Inventory Overview
                  </h3>
                  <button
                    onClick={() => setSection("products")}
                    className="text-xs text-[#A8C18E] hover:text-white"
                  >
                    View all →
                  </button>
                </div>

                <div className="mt-6 space-y-5">
                  <div className="flex justify-between text-sm">
                    <span className="text-white/55">Total stock</span>
                    <strong>{totalStock} units</strong>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/55">Active products</span>
                    <strong>{activeProducts.length}</strong>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/55">Low stock products</span>
                    <strong className="text-yellow-200">
                      {lowStock.length}
                    </strong>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/55">Inactive products</span>
                    <strong>
                      {products.length - activeProducts.length}
                    </strong>
                  </div>
                </div>
              </div>

              <div style={cardStyle} className="p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">
                    Recent Orders
                  </h3>
                  <button
                    onClick={() => setSection("orders")}
                    className="text-xs text-[#A8C18E] hover:text-white"
                  >
                    View all →
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="py-10 text-center text-sm text-white/40">
                    No orders available.
                  </p>
                ) : (
                  <div className="mt-5 space-y-4">
                    {orders.slice(0, 5).map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between gap-3 border-b border-white/10 pb-3"
                      >
                        <div>
                          <p className="text-sm font-semibold">
                            Order #{order.id}
                          </p>
                          <p className="mt-1 text-xs text-white/40">
                            {order.full_name || order.email || "Customer"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm">
                            {money(order.total_amount)}
                          </p>
                          <span className="text-xs text-[#A8C18E]">
                            {order.order_status || "Pending"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={cardStyle} className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs tracking-[0.2em] text-[#A8C18E]">
                    CUSTOMER VIEW
                  </p>
                  <h3 className="mt-2 text-xl font-semibold">
                    Your Product Storefront
                  </h3>
                </div>

                <button
                  onClick={() => setSection("products")}
                  className="text-sm text-[#A8C18E] hover:text-white"
                >
                  Explore →
                </button>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {activeProducts.slice(0, 4).map((product) => (
                  <div
                    key={product.id}
                    className="overflow-hidden rounded-xl border border-white/10 bg-black/20"
                  >
                    <div className="aspect-[4/5] bg-[#242725]">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.product_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-white/30">
                          No image
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="truncate text-sm font-semibold">
                        {product.product_name}
                      </p>
                      <p className="mt-2 text-sm text-[#A8C18E]">
                        {money(product.price)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </section>
        )}

        {/* PRODUCTS: ADMIN + CUSTOMER STOREFRONT VIEW */}
        {section === "products" && (
          <section className="space-y-7">

            <div style={cardStyle} className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs tracking-[0.25em] text-[#A8C18E]">
                    KAGE COLLECTION
                  </p>
                  <h3 className="mt-2 text-2xl font-bold">
                    Explore Products
                  </h3>
                  <p className="mt-2 text-sm text-white/45">
                    Storefront preview and product administration.
                  </p>
                </div>

                <button
                  onClick={openAddForm}
                  className="rounded-lg bg-[#A8C18E] px-5 py-3 text-sm font-bold text-[#101710] transition hover:bg-[#BDD2A5]"
                >
                  + Add Product
                </button>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_220px]">
                <input
                  style={inputStyle}
                  placeholder="Search product name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <select
                  style={inputStyle}
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">All categories</option>
                  <option value="1">Men</option>
                  <option value="2">Women</option>
                </select>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-white/15 bg-[#111314]/75 shadow-xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#A8C18E]/50"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#222624]">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.product_name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-3 text-white/30">
                        <span className="text-4xl">✦</span>
                        <span className="text-xs tracking-widest">
                          NO PRODUCT IMAGE
                        </span>
                      </div>
                    )}

                    <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[10px] uppercase tracking-widest text-white">
                      {product.category_name ||
                        (product.category_id === 1 ? "Men" : "Women")}
                    </span>

                    <span
                      className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[10px] uppercase ${
                        product.status === "active"
                          ? "bg-[#A8C18E] text-[#101710]"
                          : "bg-red-500 text-white"
                      }`}
                    >
                      {product.status}
                    </span>
                  </div>

                  <div className="p-5">
                    <h3 className="truncate font-semibold">
                      {product.product_name}
                    </h3>

                    <p className="mt-2 text-lg font-bold text-[#A8C18E]">
                      {money(product.price)}
                    </p>

                    <p className="mt-2 text-xs text-white/45">
                      {product.stock} items in stock
                    </p>

                    <div className="mt-5 flex gap-2 border-t border-white/10 pt-4">
                      <button
                        onClick={() => openEditForm(product)}
                        className="flex-1 rounded-lg border border-[#A8C18E]/50 py-2.5 text-xs font-semibold text-[#C3D8AE] transition hover:bg-[#A8C18E]/10"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => setDeleteTarget(product)}
                        className="flex-1 rounded-lg border border-red-400/40 py-2.5 text-xs font-semibold text-red-300 transition hover:bg-red-400/10"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {!loading && filteredProducts.length === 0 && (
              <div style={cardStyle} className="p-12 text-center">
                <p className="text-white/50">
                  No products found in this collection.
                </p>
              </div>
            )}
          </section>
        )}

        {/* CUSTOMERS */}
        {section === "customers" && (
          <section style={cardStyle} className="overflow-hidden p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-xs tracking-[0.25em] text-[#A8C18E]">
                CUSTOMER ACCOUNTS
              </p>
              <h3 className="mt-2 text-2xl font-bold">
                Registered Customers
              </h3>
              <p className="mt-2 text-sm text-white/45">
                View the customers who have registered in KAGE.
              </p>
            </div>

            <div className="mb-5 text-sm text-white/50">
              Total customers: {customers.filter((c) => c.role !== "admin").length}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b border-white/15 text-xs tracking-widest text-[#A8C18E]">
                    <th className="px-4 py-4">CUSTOMER</th>
                    <th className="px-4 py-4">USERNAME / EMAIL</th>
                    <th className="px-4 py-4">PHONE</th>
                    <th className="px-4 py-4">JOINED</th>
                  </tr>
                </thead>

                <tbody>
                  {customers
                    .filter((customer) => customer.role !== "admin")
                    .map((customer) => (
                      <tr
                        key={customer.id}
                        className="border-b border-white/10 hover:bg-white/[0.03]"
                      >
                        <td className="px-4 py-5 text-sm font-semibold">
                          {customer.full_name || customer.username || "Customer"}
                        </td>
                        <td className="px-4 py-5 text-sm text-white/60">
                          {customer.username || customer.email || "—"}
                        </td>
                        <td className="px-4 py-5 text-sm text-white/60">
                          {customer.phone || "—"}
                        </td>
                        <td className="px-4 py-5 text-sm text-white/60">
                          {dateText(customer.created_at)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {customers.filter((c) => c.role !== "admin").length === 0 && (
              <p className="py-10 text-center text-sm text-white/40">
                No customers registered yet.
              </p>
            )}
          </section>
        )}

        {/* ORDERS */}
        {section === "orders" && (
          <section style={cardStyle} className="overflow-hidden p-6 sm:p-8">
            <p className="text-xs tracking-[0.25em] text-[#A8C18E]">
              STORE TRANSACTIONS
            </p>
            <h3 className="mt-2 text-2xl font-bold">
              Customer Orders
            </h3>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b border-white/15 text-xs tracking-widest text-[#A8C18E]">
                    <th className="px-4 py-4">ORDER ID</th>
                    <th className="px-4 py-4">CUSTOMER</th>
                    <th className="px-4 py-4">TOTAL</th>
                    <th className="px-4 py-4">DATE</th>
                    <th className="px-4 py-4">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-white/10"
                    >
                      <td className="px-4 py-5 text-sm">
                        #{order.id}
                      </td>
                      <td className="px-4 py-5 text-sm">
                        {order.full_name || order.email || "Customer"}
                      </td>
                      <td className="px-4 py-5 text-sm">
                        {money(order.total_amount)}
                      </td>
                      <td className="px-4 py-5 text-sm text-white/50">
                        {dateText(order.created_at)}
                      </td>
                      <td className="px-4 py-5">
                        <span className={`rounded-full border px-3 py-1 text-xs ${statusClass(order.order_status)}`}>
                          {order.order_status || "pending"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {orders.length === 0 && (
              <p className="py-10 text-center text-sm text-white/40">
                No orders available.
              </p>
            )}
          </section>
        )}

        {/* PAYMENTS */}
        {section === "payments" && (
          <section style={cardStyle} className="overflow-hidden p-6 sm:p-8">
            <p className="text-xs tracking-[0.25em] text-[#A8C18E]">
              PAYMENT RECORDS
            </p>
            <h3 className="mt-2 text-2xl font-bold">
              Customer Payments
            </h3>

            <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-5">
              <p className="text-xs tracking-widest text-white/45">
                SUCCESSFUL PAYMENTS
              </p>
              <h4 className="mt-2 text-3xl font-bold text-[#A8C18E]">
                {money(totalRevenue)}
              </h4>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="border-b border-white/15 text-xs tracking-widest text-[#A8C18E]">
                    <th className="px-4 py-4">PAYMENT ID</th>
                    <th className="px-4 py-4">ORDER ID</th>
                    <th className="px-4 py-4">METHOD</th>
                    <th className="px-4 py-4">AMOUNT</th>
                    <th className="px-4 py-4">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="border-b border-white/10"
                    >
                      <td className="px-4 py-5 text-sm">
                        #{payment.id}
                      </td>
                      <td className="px-4 py-5 text-sm">
                        #{payment.order_id}
                      </td>
                      <td className="px-4 py-5 text-sm text-white/60">
                        {payment.payment_method || "—"}
                      </td>
                      <td className="px-4 py-5 text-sm">
                        {money(payment.amount)}
                      </td>
                      <td className="px-4 py-5">
                        <span className={`rounded-full border px-3 py-1 text-xs ${statusClass(payment.payment_status)}`}>
                          {payment.payment_status || "pending"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {payments.length === 0 && (
              <p className="py-10 text-center text-sm text-white/40">
                No payment records available.
              </p>
            )}
          </section>
        )}

        {/* FOOTER */}
        <footer className="mt-12 border-t border-white/10 py-7 text-center">
          <p className="text-xs tracking-[0.2em] text-white/35">
            © 2026 KAGE. ALL RIGHTS RESERVED.
          </p>
        </footer>
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {formOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-white/15 bg-[#151817] p-6 shadow-2xl sm:p-8">

            <div className="mb-7 flex items-center justify-between">
              <div>
                <p className="text-xs tracking-[0.25em] text-[#A8C18E]">
                  KAGE INVENTORY
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
              </div>

              <button
                onClick={closeForm}
                disabled={saving}
                className="text-3xl text-white/50 hover:text-white"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveProduct} className="space-y-5">

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label style={labelStyle}>PRODUCT NAME</label>
                  <input
                    style={inputStyle}
                    value={form.product_name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        product_name: e.target.value,
                      }))
                    }
                    placeholder="Product name"
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>CATEGORY</label>
                  <select
                    style={inputStyle}
                    value={form.category_id}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category_id: e.target.value,
                      }))
                    }
                  >
                    <option value="1">Men</option>
                    <option value="2">Women</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>PRICE (₱)</label>
                  <input
                    style={inputStyle}
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        price: e.target.value,
                      }))
                    }
                    placeholder="599.00"
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>STOCK</label>
                  <input
                    style={inputStyle}
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        stock: e.target.value,
                      }))
                    }
                    placeholder="50"
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>STATUS</label>
                  <select
                    style={inputStyle}
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value,
                      }))
                    }
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>IMAGE URL</label>
                  <input
                    style={inputStyle}
                    type="url"
                    value={form.image_url}
                    onChange={(e) => {
                      setImageError(false);
                      setForm((prev) => ({
                        ...prev,
                        image_url: e.target.value,
                      }));
                    }}
                    placeholder="https://example.com/product.jpg"
                  />
                </div>
              </div>

              {/* IMAGE PREVIEW */}
              <div>
                <label style={labelStyle}>PRODUCT IMAGE PREVIEW</label>

                <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-black/20">
                  {form.image_url && !imageError ? (
                    <img
                      src={form.image_url}
                      alt="Product preview"
                      className="max-h-72 w-full object-contain"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className="p-8 text-center">
                      <p className="text-3xl text-[#A8C18E]">✦</p>
                      <p className="mt-3 text-xs text-white/40">
                        {imageError
                          ? "Unable to load this image URL."
                          : "Paste an image URL to preview your product."}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label style={labelStyle}>DESCRIPTION</label>
                <textarea
                  style={{
                    ...inputStyle,
                    minHeight: "100px",
                    resize: "vertical",
                  }}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Describe your product..."
                />
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg border border-white/20 px-5 py-3 text-sm text-white/70 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#A8C18E] px-6 py-3 text-sm font-bold text-[#101710] transition hover:bg-[#BDD2A5] disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#151817] p-8 text-center shadow-2xl">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-red-400/30 bg-red-400/10 text-3xl text-red-400">
              !
            </div>

            <h2 className="mt-5 text-2xl font-bold">
              Delete Product?
            </h2>

            <p className="mt-3 text-sm leading-6 text-white/55">
              Are you sure you want to delete{" "}
              <strong className="text-white">
                {deleteTarget.product_name}
              </strong>
              ?
            </p>

            <div className="mt-7 flex justify-center gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={saving}
                className="rounded-lg border border-white/20 px-5 py-3 text-sm text-white/70"
              >
                Cancel
              </button>

              <button
                onClick={deleteProduct}
                disabled={saving}
                className="rounded-lg bg-red-500 px-6 py-3 text-sm font-bold text-white hover:bg-red-600"
              >
                {saving ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATION */}
      {notification && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#151817] p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#A8C18E]/30 bg-[#A8C18E]/10 text-3xl text-[#A8C18E]">
              ✓
            </div>

            <h3 className="mt-5 text-xl font-bold">
              KAGE Notification
            </h3>

            <p className="mt-3 break-words text-sm text-white/60">
              {notification}
            </p>

            <button
              onClick={() => setNotification("")}
              className="mt-6 w-full rounded-lg bg-[#A8C18E] py-3 text-sm font-bold text-[#101710] hover:bg-[#BDD2A5]"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
  

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuthGuard } from "@/hooks/useAuthGuard";
import { clearTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

const API = `${process.env.NEXT_PUBLIC_API_URL}/api`;

const categories = [
  {
    name: "Tops",
    description: "Shirts, blouses, and jackets",
    image: "/clothing/tops.webp",
  },
  {
    name: "Bottoms",
    description: "Pants, jeans, and skirts",
    image: "/clothing/bottoms.webp",
  },
  {
    name: "Dresses",
    description: "Explore different styles",
    image: "/clothing/dresses.webp",
  },
  {
    name: "Shoes",
    description: "Complete your outfit",
    image: "/clothing/shoes.webp",
  },
  {
    name: "Accessories",
    description: "The finishing touches",
    image: "/clothing/accessories.webp",
  },
];

type Product = {
  id: number;
  category_id: number | null;
  subcategory: string;
  product_name: string;
  description: string;
  price: number;
  stock: number;
  status: string;
};

type Notification = {
  type: "success" | "error";
  text: string;
};

const emptyForm = {
  category_id: 1,
  subcategory: "Tops",
  product_name: "",
  description: "",
  price: "",
  stock: "",
  status: "active",
};

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState(emptyForm);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [notification, setNotification] = useState<Notification | null>(null);

  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  // NOTIFICATION
  const showNotification = (
    type: "success" | "error",
    text: string
  ) => {
    setNotification({ type, text });
  };

  // GET PRODUCTS
  const getProducts = async () => {
    try {
      setLoading(true);

      if (!API) {
        throw new Error("API URL is not configured.");
      }

      const response = await fetch(`${API}/products`);

      if (!response.ok) {
        throw new Error("Unable to load products.");
      }

      const data = await response.json();

      setProducts(
        Array.isArray(data)
          ? data
          : Array.isArray(data.data)
            ? data.data
            : []
      );
    } catch (error) {
      showNotification(
        "error",
        error instanceof Error ? error.message : "Connection failed."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isChecking) {
      getProducts();
    }
  }, [isChecking]);

  // RESET FORM
  const resetForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
  };

  // POST PRODUCT
  const addProduct = async () => {
    try {
      setSaving(true);

      if (!API) {
        throw new Error("API URL is not configured.");
      }

      const response = await fetch(`${API}/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          category_id: Number(form.category_id),
          price: Number(form.price),
          stock: Number(form.stock),
        }),
      });

      if (!response.ok) {
        const error = await response.json();

        throw new Error(
          typeof error.message === "string"
            ? error.message
            : JSON.stringify(error)
        );
      }

      resetForm();
      showNotification("success", "Product added successfully.");

      await getProducts();
    } catch (error) {
      showNotification(
        "error",
        error instanceof Error ? error.message : "Unable to add product."
      );
    } finally {
      setSaving(false);
    }
  };

  // PATCH PRODUCT
  const updateProduct = async () => {
    if (editingId === null) return;

    try {
      setSaving(true);

      if (!API) {
        throw new Error("API URL is not configured.");
      }

      const response = await fetch(`${API}/products/${editingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          category_id: Number(form.category_id),
          price: Number(form.price),
          stock: Number(form.stock),
        }),
      });

      if (!response.ok) {
        const error = await response.json();

        throw new Error(
          typeof error.message === "string"
            ? error.message
            : JSON.stringify(error)
        );
      }

      setEditModalOpen(false);
      resetForm();

      showNotification("success", "Product updated successfully.");

      await getProducts();
    } catch (error) {
      showNotification(
        "error",
        error instanceof Error ? error.message : "Unable to update product."
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE PRODUCT
  const deleteProduct = async () => {
    if (!deleteTarget || deleting) return;

    try {
      setDeleting(true);

      if (!API) {
        throw new Error("API URL is not configured.");
      }

      const response = await fetch(`${API}/products/${deleteTarget.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Unable to delete product.");
      }

      setDeleteTarget(null);

      showNotification("success", "Product deleted successfully.");

      await getProducts();
    } catch (error) {
      setDeleteTarget(null);

      showNotification(
        "error",
        error instanceof Error ? error.message : "Delete failed."
      );
    } finally {
      setDeleting(false);
    }
  };

  // EDIT PRODUCT
  const editProduct = (product: Product) => {
    setEditingId(product.id);

    setForm({
      category_id: product.category_id ?? 1,
      subcategory: product.subcategory ?? "Tops",
      product_name: product.product_name ?? "",
      description: product.description ?? "",
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
      status: product.status ?? "active",
    });

    setEditModalOpen(true);
  };

  // FILTER PRODUCTS
  const filteredProducts = products.filter((product) =>
    (product.product_name ?? "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // STYLES
  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "13px 15px",
    background: "rgba(10,15,12,0.65)",
    border: "1px solid rgba(255,255,255,0.18)",
    borderRadius: "7px",
    color: "white",
    outline: "none",
    fontSize: "14px",
  };

  const cardStyle: React.CSSProperties = {
    background: "rgba(17,19,20,0.72)",
    backdropFilter: "blur(15px)",
    WebkitBackdropFilter: "blur(15px)",
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: "16px",
    padding: "25px",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    marginBottom: "9px",
    fontSize: "12px",
    color: "#c0c7bd",
    letterSpacing: "1px",
  };

  if (isChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101112] text-white">
        Verifying session...
      </main>
    );
  }

  return (
    <main className="relative isolate min-h-screen overflow-x-clip bg-[#101112] text-white">

      {/* BACKGROUND */}
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/bgHome.png')",
          backgroundAttachment: "fixed",
        }}
      />

      <div className="fixed inset-0 -z-10 bg-black/65" />

      <div className="relative mx-auto min-h-screen max-w-7xl px-5 py-8 sm:px-8 lg:px-12">

        {/* HEADER */}
        <header className="sticky top-4 z-50 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#101112]/80 px-5 py-4 shadow-xl backdrop-blur-xl">

          <div>
            <h1 className="text-xl font-bold tracking-[0.2em] text-white">
              KAGE
            </h1>

            <p className="text-xs text-white/50">
              Clothing Store Dashboard
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-5 text-sm text-white/65">
            <a href="#home" className="transition hover:text-[#A8C18E]">
              Home
            </a>
            <a href="#categories" className="transition hover:text-[#A8C18E]">
              Categories
            </a>
            <a href="#admin" className="transition hover:text-[#A8C18E]">
              Admin
            </a>
          </nav>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#8AAB70] hover:bg-[#5E7441]/30"
          >
            Logout
          </button>

        </header>

        {/* WELCOME SECTION */}
        <section
          id="home"
          className="mt-8 rounded-3xl border border-white/15 bg-[#111314]/65 p-7 shadow-2xl backdrop-blur-xl sm:p-10"
        >
          <div className="flex flex-col items-center gap-10 md:flex-row md:justify-between">

            <div className="max-w-2xl">
              <p className="text-sm font-medium uppercase tracking-[0.3em] text-[#A8C18E]">
                Fashion Space
              </p>

              <h2 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
                Welcome to,
                <span className="block text-white">
                  KAGE Clothing Store
                </span>
              </h2>

              <p className="mt-5 max-w-xl text-base leading-7 text-white/65">
                Welcome to KAGE, where fashion meets creativity and personal
                style. Explore different collections of clothing, shoes, and
                accessories to discover pieces that match your taste.
              </p>

              <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-[#A8C18E]" />
                <span className="text-xs font-medium tracking-wide text-white/75">
                  YOUR FASHION SPACE
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center">
              <div className="rounded-full border-2 border-white/60 bg-black/30 p-2 shadow-2xl">
                <img
                  src="/hellyeah.png"
                  alt="Profile"
                  className="h-52 w-52 rounded-full border border-white/20 object-cover object-center sm:h-60 sm:w-60"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>

              <h3 className="mt-5 text-lg font-bold text-white">
                Mark Justine Carayao
              </h3>

              <p className="mt-1 text-xs tracking-[0.25em] text-[#A8C18E]">
                STORE ADMIN
              </p>
            </div>

          </div>
        </section>

        {/* CATEGORIES */}
        <section id="categories" className="mt-12">

          <div className="mb-7">
            <p className="text-sm font-medium uppercase tracking-[0.25em] text-[#A8C18E]">
              Explore the Collection
            </p>

            <h2 className="mt-2 text-3xl font-bold text-white">
              Clothing Categories
            </h2>

            <p className="mt-2 text-sm text-white/55">
              Discover different clothing and fashion essentials.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <div
                key={category.name}
                className="group overflow-hidden rounded-2xl border border-white/15 bg-[#111314]/65 shadow-xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#A8C18E]/60"
              >
                <div className="relative h-60 overflow-hidden bg-[#202322]">

                  <div className="absolute inset-0 flex items-center justify-center text-center">
                    <div>
                      <p className="text-3xl text-[#A8C18E]">✦</p>
                      <p className="mt-2 text-sm text-white/60">
                        {category.name}
                      </p>
                    </div>
                  </div>

                  <img
                    src={category.image}
                    alt={category.name}
                    className="absolute inset-0 h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

                  <h3 className="absolute bottom-5 left-5 text-2xl font-bold text-white">
                    {category.name}
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-3 p-5">
                  <p className="text-sm text-white/60">
                    {category.description}
                  </p>

                  <span className="shrink-0 text-xs font-semibold uppercase tracking-widest text-[#A8C18E]">
                    Collection
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ADMIN PRODUCT MANAGEMENT */}
        <section id="admin" className="mb-14 mt-16 scroll-mt-8">

          <div className="mb-7">
            <p className="text-sm font-medium uppercase tracking-[0.25em] text-[#A8C18E]">
              Store Administration
            </p>

            <h2 className="mt-2 text-3xl font-bold text-white">
              Product Management
            </h2>

            <p className="mt-2 text-sm text-white/55">
              Manage your KAGE products and inventory.
            </p>
          </div>

          {/* STATISTICS */}
          <div className="mb-6 grid gap-4 sm:grid-cols-3">

            <div style={cardStyle}>
              <p className="text-xs tracking-widest text-[#A8C18E]">
                TOTAL PRODUCTS
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {products.length}
              </h3>
            </div>

            <div style={cardStyle}>
              <p className="text-xs tracking-widest text-[#A8C18E]">
                TOTAL STOCK
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {products.reduce(
                  (total, product) => total + Number(product.stock || 0),
                  0
                )}
              </h3>
            </div>

            <div style={cardStyle}>
              <p className="text-xs tracking-widest text-[#A8C18E]">
                ACTIVE PRODUCTS
              </p>
              <h3 className="mt-3 text-3xl font-bold">
                {products.filter(
                  (product) => product.status === "active"
                ).length}
              </h3>
            </div>

          </div>

          {/* ADD PRODUCT FORM */}
          <div style={cardStyle} className="mb-6">

            <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs tracking-[0.25em] text-[#A8C18E]">
                  INVENTORY CONTROL
                </p>

                <h3 className="mt-2 text-2xl font-semibold">
                  Add New Product
                </h3>
              </div>

              <span className="text-xs tracking-widest text-white/45">
                POST REQUEST
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">

              {/* PRODUCT NAME */}
              <div>
                <label style={labelStyle}>PRODUCT NAME</label>
                <input
                  style={inputStyle}
                  placeholder="Enter product name"
                  value={form.product_name}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      product_name: e.target.value,
                    }))
                  }
                />
              </div>

              {/* PRICE */}
              <div>
                <label style={labelStyle}>PRICE (₱)</label>
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="599.00"
                  value={form.price}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      price: e.target.value,
                    }))
                  }
                />
              </div>

              {/* GENDER */}
              <div>
                <label style={labelStyle}>GENDER</label>
                <select
                  style={inputStyle}
                  value={String(form.category_id)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      category_id: Number(e.target.value),
                    }))
                  }
                >
                  <option value="1">Men</option>
                  <option value="2">Women</option>
                </select>
              </div>

              {/* CLOTHING CATEGORY */}
              <div>
                <label style={labelStyle}>CLOTHING CATEGORY</label>
                <select
                  style={inputStyle}
                  value={form.subcategory}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      subcategory: e.target.value,
                    }))
                  }
                >
                  {[
                    "Tops",
                    "Bottoms",
                    "Dresses",
                    "Shoes",
                    "Accessories",
                  ].map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {/* STOCK */}
              <div>
                <label style={labelStyle}>STOCK QUANTITY</label>
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  placeholder="50"
                  value={form.stock}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      stock: e.target.value,
                    }))
                  }
                />
              </div>

              {/* STATUS */}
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

              {/* DESCRIPTION */}
              <div className="sm:col-span-2">
                <label style={labelStyle}>DESCRIPTION</label>
                <textarea
                  style={{
                    ...inputStyle,
                    minHeight: "100px",
                    resize: "vertical",
                  }}
                  placeholder="Write a product description..."
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                />
              </div>

            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                disabled={
                  saving ||
                  !form.product_name.trim() ||
                  form.price === "" ||
                  form.stock === ""
                }
                onClick={addProduct}
                className="rounded-lg bg-[#A8C18E] px-6 py-3 text-sm font-bold text-[#101710] transition hover:bg-[#bdd2a5] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Processing..." : "+ Add Product"}
              </button>
            </div>

          </div>

          {/* PRODUCT TABLE */}
          <div style={cardStyle}>

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

              <div>
                <p className="text-xs tracking-[0.25em] text-[#A8C18E]">
                  KAGE COLLECTION
                </p>

                <h3 className="mt-2 text-2xl font-semibold">
                  All Products
                </h3>
              </div>

              <div className="flex flex-wrap gap-2">

                <input
                  style={{ ...inputStyle, width: "220px" }}
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <button
                  onClick={getProducts}
                  className="rounded-lg border border-[#A8C18E] px-4 py-2 text-[#A8C18E] transition hover:bg-[#A8C18E]/10"
                >
                  Refresh
                </button>

              </div>
            </div>

            {loading ? (
              <p className="py-10 text-center text-white/55">
                Loading products...
              </p>
            ) : filteredProducts.length === 0 ? (
              <p className="py-10 text-center text-white/55">
                No products found.
              </p>
            ) : (

              <div className="overflow-x-auto">

                <table className="w-full min-w-[700px] border-collapse text-left">

                  <thead>
                    <tr className="border-b border-white/15 text-xs tracking-widest text-[#A8C18E]">
                      <th className="px-3 py-4">PRODUCT</th>
                      <th className="px-3 py-4">PRICE</th>
                      <th className="px-3 py-4">STOCK</th>
                      <th className="px-3 py-4">STATUS</th>
                      <th className="px-3 py-4">ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr
                        key={product.id}
                        className="border-b border-white/10 transition hover:bg-white/[0.03]"
                      >

                        <td className="px-3 py-5">
                          <p className="text-sm font-medium">
                            {product.product_name ?? "Unnamed Product"}
                          </p>
                          <p className="mt-1 text-xs text-white/40">
                            ID: #{product.id}
                          </p>
                        </td>

                        <td className="px-3 py-5 text-sm">
                          ₱
                          {Number(product.price || 0).toLocaleString(
                            "en-PH",
                            { minimumFractionDigits: 2 }
                          )}
                        </td>

                        <td className="px-3 py-5 text-sm text-white/70">
                          {product.stock ?? 0}
                        </td>

                        <td className="px-3 py-5">
                          <span
                            className={`text-xs font-semibold uppercase ${
                              product.status === "active"
                                ? "text-[#B3D69B]"
                                : "text-red-300"
                            }`}
                          >
                            {product.status ?? "unknown"}
                          </span>
                        </td>

                        <td className="px-3 py-5">
                          <div className="flex gap-2">

                            <button
                              onClick={() => editProduct(product)}
                              className="rounded-md border border-[#A8C18E]/60 px-3 py-2 text-xs text-[#C8D7B6] transition hover:bg-[#A8C18E]/10"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => setDeleteTarget(product)}
                              className="rounded-md border border-red-400/50 px-3 py-2 text-xs text-red-300 transition hover:bg-red-400/10"
                            >
                              Delete
                            </button>

                          </div>
                        </td>

                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            )}

            <p className="mt-5 text-xs text-white/40">
              Showing {filteredProducts.length} of {products.length} products
            </p>

          </div>

        </section>

        {/* FOOTER */}
        <footer className="border-t border-white/15 py-6 text-center">
          <p className="text-sm text-white/45">
            © 2026 KAGE. All Rights Reserved.
          </p>
        </footer>

      </div>

      {/* EDIT PRODUCT MODAL */}
      {editModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-2xl border border-white/15 bg-[#151817] p-6 shadow-2xl sm:p-8">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs tracking-[0.25em] text-[#A8C18E]">
                  KAGE INVENTORY
                </p>
                <h2 className="mt-2 text-2xl font-bold text-white">
                  Edit Product
                </h2>
                <p className="mt-1 text-sm text-white/50">
                  Update your product information.
                </p>
              </div>

              <button
                disabled={saving}
                onClick={() => {
                  setEditModalOpen(false);
                  resetForm();
                }}
                className="text-2xl text-white/50 transition hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">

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
                />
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
                />
              </div>

              <div>
                <label style={labelStyle}>GENDER</label>
                <select
                  style={inputStyle}
                  value={String(form.category_id)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      category_id: Number(e.target.value),
                    }))
                  }
                >
                  <option value="1">Men</option>
                  <option value="2">Women</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>CATEGORY</label>
                <select
                  style={inputStyle}
                  value={form.subcategory}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      subcategory: e.target.value,
                    }))
                  }
                >
                  {[
                    "Tops",
                    "Bottoms",
                    "Dresses",
                    "Shoes",
                    "Accessories",
                  ].map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>STOCK</label>
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      stock: e.target.value,
                    }))
                  }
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

              <div className="sm:col-span-2">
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
                />
              </div>

            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                disabled={saving}
                onClick={() => {
                  setEditModalOpen(false);
                  resetForm();
                }}
                className="rounded-lg border border-white/20 px-5 py-3 text-sm text-white/70 transition hover:bg-white/10 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                disabled={
                  saving ||
                  !form.product_name.trim() ||
                  form.price === "" ||
                  form.stock === ""
                }
                onClick={updateProduct}
                className="rounded-lg bg-[#A8C18E] px-6 py-3 text-sm font-bold text-[#101710] transition hover:bg-[#bdd2a5] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#151817] p-8 text-center shadow-2xl">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-red-400/30 bg-red-400/10">
              <span className="text-3xl text-red-400">!</span>
            </div>

            <p className="mt-5 text-xs tracking-[0.25em] text-[#A8C18E]">
              KAGE INVENTORY
            </p>

            <h2 className="mt-2 text-2xl font-bold text-white">
              Delete Product?
            </h2>

            <p className="mt-3 text-sm leading-6 text-white/55">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-white">
                {deleteTarget.product_name}
              </span>
              ? This action cannot be undone.
            </p>

            <div className="mt-7 flex justify-center gap-3">
              <button
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-white/20 px-5 py-3 text-sm text-white/70 transition hover:bg-white/10 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                disabled={deleting}
                onClick={deleteProduct}
                className="rounded-lg bg-red-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-600 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* SUCCESS / ERROR NOTIFICATION MODAL */}
      {notification && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#151817] p-7 text-center shadow-2xl">

            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full border ${
                notification.type === "success"
                  ? "border-[#A8C18E]/30 bg-[#A8C18E]/10 text-[#A8C18E]"
                  : "border-red-400/30 bg-red-400/10 text-red-400"
              }`}
            >
              <span className="text-3xl">
                {notification.type === "success" ? "✓" : "!"}
              </span>
            </div>

            <p className="mt-5 text-xs tracking-[0.25em] text-[#A8C18E]">
              KAGE NOTIFICATION
            </p>

            <h3 className="mt-2 text-xl font-bold text-white">
              {notification.type === "success"
                ? "Success!"
                : "Something went wrong"}
            </h3>

            <p className="mt-3 break-words text-sm leading-6 text-white/60">
              {notification.text}
            </p>

            <button
              onClick={() => setNotification(null)}
              className="mt-6 w-full rounded-lg bg-[#A8C18E] py-3 text-sm font-bold text-[#101710] transition hover:bg-[#bdd2a5]"
            >
              Okay
            </button>

          </div>
        </div>
      )}

    </main>
  );
}

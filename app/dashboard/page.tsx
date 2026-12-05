
"use client";

import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { clearTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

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

export default function DashboardPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: true });

  const handleLogout = () => {
    clearTokens();
    router.push(CONFIG.ROUTES.LOGIN);
  };

  if (isChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101112] text-white">
        Verifying session...
      </main>
    );
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#101112] text-white">

      {/* FULL PAGE BACKGROUND */}
      <div
        className="fixed inset-0 z-[-1] bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/bgHome.png')",
          backgroundAttachment: "fixed",
        }}
      />

      {/* DARK OVERLAY */}
      <div className="fixed inset-0 z-[-1] bg-black/65" />

      {/* MAIN CONTENT */}
      <div className="relative mx-auto min-h-screen max-w-7xl px-5 py-8 sm:px-8 lg:px-12">

        {/* HEADER */}
        <header className="flex items-center justify-between rounded-2xl border border-white/15 bg-[#101112]/65 px-5 py-4 shadow-xl backdrop-blur-xl">

          <div>
            <h1 className="text-lg font-bold tracking-wide text-white">
              Mark Justine Carayao
            </h1>

            <p className="text-xs text-white/50">
              Clothing Store Dashboard
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#8AAB70] hover:bg-[#5E7441]/30"
          >
            Logout
          </button>

        </header>

        {/* PERSONAL DASHBOARD */}
        <section className="mt-8 rounded-3xl border border-white/15 bg-[#111314]/65 p-7 shadow-2xl backdrop-blur-xl sm:p-10">

          <div className="flex flex-col items-center gap-10 md:flex-row md:justify-between">

            {/* WELCOME TEXT */}
            <div className="max-w-2xl">

              <p className="text-sm font-medium uppercase tracking-[0.3em] text-[#A8C18E]">
                Fashion Space
              </p>

              <h2 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
                Welcome to,
                <span className="block text-white">
                  My Clothing Store
                </span>
              </h2>

              <p className="mt-5 max-w-xl text-base leading-7 text-white/65">
                Welcome to my clothing store, where fashion meets
                creativity and personal style. Explore different
                collections of clothing, shoes, and accessories
                to discover pieces that match your taste. Enjoy
                browsing my store and find the perfect outfit
                that expresses who you are!
              </p>

              <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2">

                <span className="h-2 w-2 rounded-full bg-[#A8C18E]" />

                <span className="text-xs font-medium tracking-wide text-white/75">
                  YOUR FASHION SPACE
                </span>

              </div>

            </div>

            {/* CIRCULAR PROFILE */}
            <div className="flex shrink-0 flex-col items-center">

              <div className="rounded-full border-2 border-white/60 bg-black/30 p-2 shadow-2xl">

                <img
                  src="/hellyeah.png"
                  alt="Mark Justine Carayao"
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
                PROFILE
              </p>

            </div>

          </div>
        </section>

        {/* CLOTHING CATEGORIES */}
        <section className="mt-12">

          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">

            <div>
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

            <span className="rounded-full border border-white/15 bg-black/30 px-4 py-2 text-xs text-white/65 backdrop-blur-md">
              05 COLLECTIONS
            </span>

          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

            {categories.map((category) => (
              <div
                key={category.name}
                className="group overflow-hidden rounded-2xl border border-white/15 bg-[#111314]/65 shadow-xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#A8C18E]/60 hover:bg-[#111314]/80"
              >

                {/* CATEGORY IMAGE */}
                <div className="relative h-60 overflow-hidden bg-[#202322]">

                  {/* IMAGE FALLBACK */}
                  <div className="absolute inset-0 flex items-center justify-center text-center">
                    <div>
                      <p className="text-3xl text-[#A8C18E]">✦</p>
                      <p className="mt-2 text-sm text-white/60">
                        {category.name}
                      </p>
                      <p className="mt-1 text-xs text-white/35">
                        Image not found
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

                  {/* IMAGE DARK GRADIENT */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

                  <h3 className="absolute bottom-5 left-5 text-2xl font-bold text-white">
                    {category.name}
                  </h3>

                </div>

                {/* CATEGORY DESCRIPTION */}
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

        {/* FEATURED COLLECTION */}
        <section className="mt-14">

          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#111314]/65 p-8 shadow-xl backdrop-blur-xl sm:p-12">

            <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#A8C18E]/10 blur-3xl" />

            <div className="relative max-w-2xl">

              <p className="text-sm font-medium uppercase tracking-[0.3em] text-[#A8C18E]">
                Discover Your Style
              </p>

              <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
                Fashion Is Your Adventure.
              </h2>

              <p className="mt-4 leading-7 text-white/65">
                Every outfit tells a story. Explore different
                clothing pieces, discover new combinations,
                and express your own sense of fashion.
              </p>

            </div>

          </div>
        </section>

        {/* STYLE SECTION */}
        <section className="mb-8 mt-14">

          <div className="rounded-3xl border border-white/15 bg-[#111314]/65 p-8 shadow-xl backdrop-blur-xl sm:p-10">

            <p className="text-sm font-medium uppercase tracking-[0.3em] text-[#A8C18E]">
              Style Your Way
            </p>

            <h2 className="mt-3 text-2xl font-bold text-white">
              Your Style, Your Choice.
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/60">
              Fashion is all about expressing yourself.
              Mix different styles, explore your favorite
              pieces, and create combinations that represent
              your personality.
            </p>

          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-white/15 py-6 text-center">
          <p className="text-sm text-white/45">
            © 2026 Mark Justine Carayao. All Rights Reserved.
          </p>
        </footer>

      </div>
    </main>
  );
}

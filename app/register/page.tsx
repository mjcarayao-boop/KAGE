
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { useAuthGuard } from "@/hooks/useAuthGuard";
import { apiClient } from "@/lib/api";
import { setTokens } from "@/lib/auth";
import { CONFIG } from "@/lib/config";

interface LoginResponse {
  message: string;
  access_token: string;
  user: {
    id?: number;
    username?: string;
    role?: string;
  };
}

export default function RegisterPage() {
  const router = useRouter();
  const { isChecking } = useAuthGuard({ requireAuth: false });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isChecking) return null;

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const cleanUsername = username.trim();

      if (!cleanUsername || !password) {
        throw new Error("Please complete all required fields.");
      }

      if (password.length < 6) {
        throw new Error("Password must contain at least 6 characters.");
      }

      await apiClient("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: cleanUsername,
          password,
        }),
      });

      const data = await apiClient<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          username: cleanUsername,
          password,
        }),
      });

      if (!data.access_token) {
        throw new Error("No access token returned by the server.");
      }

      setTokens(data.access_token);
      router.replace(CONFIG.ROUTES.DASHBOARD);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#101112] p-4 sm:p-8">

      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/bgHome.png')",
          backgroundAttachment: "fixed",
        }}
      />

      <div className="fixed inset-0 -z-10 bg-black/65" />

      <section className="w-full max-w-md rounded-3xl border border-white/15 bg-[#111314]/75 p-7 shadow-2xl backdrop-blur-2xl sm:p-10">

        <div className="mb-10 text-center">

          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#A8C18E]">
            KAGE
          </p>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-white">
            Create Account
          </h1>

          <p className="mt-3 text-sm leading-6 text-white/55">
            Join the collection and discover a space where you can explore your personal style.
          </p>

        </div>

        <form onSubmit={handleRegister} className="space-y-6">

          {error && (
            <div className="rounded-lg border border-red-300/30 bg-red-950/40 p-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="space-y-2">

            <label
              htmlFor="username"
              className="text-sm font-medium text-white/85"
            >
              Username
            </label>

            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              maxLength={100}
              autoComplete="username"
              placeholder="Choose a username"
              className="h-12 w-full rounded-lg border border-white/15 bg-white/[0.04] px-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#A8C18E]/70 focus:bg-white/[0.07]"
            />

          </div>

          <div className="space-y-2">

            <label
              htmlFor="password"
              className="text-sm font-medium text-white/85"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Create a password"
              className="h-12 w-full rounded-lg border border-white/15 bg-white/[0.04] px-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#A8C18E]/70 focus:bg-white/[0.07]"
            />

          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-lg border border-white/10 bg-[#30342E] font-semibold text-white transition hover:border-[#A8C18E]/50 hover:bg-[#414A39] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Register"}
          </button>

        </form>

        <div className="mt-8 border-t border-white/10 pt-6 text-center">

          <p className="text-sm text-white/55">
            Already have an account?{" "}
            <Link
              href={CONFIG.ROUTES.LOGIN}
              className="font-semibold text-[#A8C18E] transition hover:text-white"
            >
              Login
            </Link>
          </p>

        </div>

        <p className="mt-7 text-center text-[10px] tracking-[0.3em] text-white/30">
          FASHION • STYLE • EXPRESSION
        </p>

      </section>
    </main>
  );
}

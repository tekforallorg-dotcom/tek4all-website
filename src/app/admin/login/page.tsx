"use client";

import { useState } from "react";
import Image from "next/image";
import { FormStatus } from "@/components/ui/FormStatus";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }

      window.location.href = "/admin";
    } catch {
      setError("An unexpected error occurred.");
      setLoading(false);
    }
  };

  return (
    <main className="gradient-dark min-h-screen flex-1">
      <div className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
        <Image
          src="/images/tek4all-logo-white.png"
          alt="Tek4All"
          width={160}
          height={48}
          className="mb-8 h-16 w-auto"
          priority
        />
        <div className="card w-full max-w-md rounded-[28px] shadow-panel">
          <h1 className="text-2xl font-bold text-graphite">Admin Login</h1>
          <p className="mt-2 text-dark-steel">Sign in to manage your site</p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="field-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@tekforall.org"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="password" className="field-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="field"
              />
            </div>

            <FormStatus status={error ? "error" : "idle"} success="" error={error} className="text-graphite" />

            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import { useCart } from "@/features/cart/components/cart-provider";

function getSafeNextPath(nextPath?: string): string {
  if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
    return nextPath;
  }
  return "/account";
}

export function CustomerAuthForm({
  mode,
  nextPath,
}: {
  mode: "login" | "register";
  nextPath?: string;
}) {
  const router = useRouter();
  const { refreshCart } = useCart();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { identifier, password }
          : { name, email, phone, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        error?: string;
        details?: { fieldErrors?: Record<string, string[]> };
      };

      if (!res.ok) {
        const firstField = data.details?.fieldErrors
          ? Object.values(data.details.fieldErrors).flat()[0]
          : undefined;
        setError(firstField || data.error || "Authentication failed");
        return;
      }

      await refreshCart();
      router.push(getSafeNextPath(nextPath));
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md px-4 py-14 sm:px-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="font-display text-2xl">
            {mode === "login" ? "Sign in to Glossory" : "Create your account"}
          </CardTitle>
          <CardDescription>
            {mode === "login"
              ? "View your order history and saved Bangladesh delivery addresses"
              : "Save delivery addresses and track all your orders in one place"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? <Alert variant="error">{error}</Alert> : null}

            {mode === "register" ? (
              <>
                <div>
                  <FieldLabel htmlFor="reg-name" required>
                    Full Name
                  </FieldLabel>
                  <Input
                    id="reg-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nusrat Jahan"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="reg-email" required>
                    Email Address
                  </FieldLabel>
                  <Input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="reg-phone">
                    Bangladesh Mobile (Optional)
                  </FieldLabel>
                  <Input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                  />
                </div>
              </>
            ) : (
              <div>
                <FieldLabel htmlFor="login-identifier" required>
                  Email or BD Phone
                </FieldLabel>
                <Input
                  id="login-identifier"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or 017XXXXXXXX"
                />
              </div>
            )}

            <div>
              <FieldLabel htmlFor="auth-password" required>
                Password
              </FieldLabel>
              <Input
                id="auth-password"
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register" ? "At least 8 characters" : "Password"
                }
              />
            </div>

            <Button type="submit" loading={submitting} className="w-full">
              {mode === "login" ? "Sign In" : "Create Account"}
            </Button>

            <p className="pt-2 text-center text-xs text-zinc-600">
              {mode === "login" ? (
                <>
                  New to Glossory?{" "}
                  <Link
                    href={
                      nextPath
                        ? `/register?next=${encodeURIComponent(nextPath)}`
                        : "/register"
                    }
                    className="font-semibold text-[#7c2d4a] hover:underline"
                  >
                    Create an account
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <Link
                    href={
                      nextPath
                        ? `/login?next=${encodeURIComponent(nextPath)}`
                        : "/login"
                    }
                    className="font-semibold text-[#7c2d4a] hover:underline"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

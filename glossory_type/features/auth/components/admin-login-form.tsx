"use client";

import { Lock, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";

export function AdminLoginForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });

      const payload = (await res.json()) as {
        error?: string;
        user?: { role: string };
      };

      if (!res.ok) {
        setError(payload.error || "Sign in failed");
        return;
      }

      if (payload.user?.role !== "ADMIN") {
        await fetch("/api/auth/logout", { method: "POST" });
        setError("This account does not have administrator permissions.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-xs">
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-[#7c2d4a] border border-rose-200/70">
          <Lock className="h-5 w-5" />
        </div>
        <CardTitle className="text-xl">Glossory Admin</CardTitle>
        <CardDescription>
          Sign in with your administrator credentials to manage catalog & stock
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? <Alert variant="error">{error}</Alert> : null}

          <div>
            <FieldLabel htmlFor="identifier" required>
              Email or BD Phone
            </FieldLabel>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                id="identifier"
                type="text"
                autoComplete="username"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@glossory.local"
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="password" required>
              Password
            </FieldLabel>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </div>

          <Button
            type="submit"
            loading={submitting}
            className="w-full"
          >
            Sign in to Admin
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

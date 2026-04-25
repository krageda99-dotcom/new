"use client";

import { FormEvent, useState } from "react";
import { DiscordSessionUser } from "@/lib/types";

type SubmitState =
  | { status: "idle"; message: string }
  | { status: "loading"; message: string }
  | { status: "success"; message: string; requestId: string }
  | { status: "error"; message: string };

export default function SubscribeClient({ user }: { user: DiscordSessionUser | null }) {
  const [state, setState] = useState<SubmitState>({
    status: "idle",
    message: ""
  });

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const screenshot = data.get("paymentScreenshot");
    setState({ status: "loading", message: "Submitting payment details..." });

    if (!(screenshot instanceof File) || screenshot.size === 0) {
      setState({ status: "error", message: "Upload your payment screenshot." });
      return;
    }

    if (!["image/png", "image/jpeg", "image/webp"].includes(screenshot.type)) {
      setState({ status: "error", message: "Upload a PNG, JPG, or WebP screenshot." });
      return;
    }

    if (screenshot.size > 2 * 1024 * 1024) {
      setState({ status: "error", message: "Screenshot must be smaller than 2 MB." });
      return;
    }

    const paymentScreenshot = await fileToDataUrl(screenshot);
    const response = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        transactionCode: data.get("transactionCode"),
        note: data.get("note"),
        paymentScreenshot,
        paymentScreenshotName: screenshot.name,
        paymentScreenshotType: screenshot.type
      })
    });

    const body = await response.json();

    if (!response.ok) {
      setState({
        status: "error",
        message: body.error ?? "Could not submit your request."
      });
      return;
    }

    form.reset();
    setState({
      status: "success",
      requestId: body.subscription.id,
      message: "Submitted. An admin will verify your eSewa payment and unlock your Discord role."
    });
  }

  return (
    <main className="site-shell">
      <section className="hero">
        <div className="hero-copy">
          <div className="brand-mark" aria-label="Supscripe">
            <span>S</span>
            <strong>Supscripe</strong>
          </div>
          <h1>Supscripe</h1>
          <p>
            Sign in with Discord, pay with eSewa, and receive your server role after admin approval.
          </p>
          <div className="hero-actions">
            {user ? (
              <>
                <a className="primary-link" href="#subscribe">Open QR</a>
                <form action="/api/auth/logout" method="post">
                  <button className="secondary-link" type="submit">Sign Out</button>
                </form>
              </>
            ) : (
              <a className="primary-link" href="/api/auth/discord">Login with Discord</a>
            )}
          </div>
        </div>
        <div className="access-panel" aria-label="Subscription status flow">
          <div>
            <span className="step-number">01</span>
            <strong>Discord Login</strong>
            <p>Your Discord account is verified before any payment request is accepted.</p>
          </div>
          <div>
            <span className="step-number">02</span>
            <strong>Scan QR</strong>
            <p>The eSewa QR is available after login only.</p>
          </div>
          <div>
            <span className="step-number">03</span>
            <strong>Get Role</strong>
            <p>Admin approval securely assigns the Discord role.</p>
          </div>
        </div>
      </section>

      <section className="subscribe-grid" id="subscribe">
        {user ? (
          <>
            <div className="qr-block">
              <div className="member-strip">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <span>{user.username.slice(0, 1)}</span>}
                <div>
                  <strong>{user.username}</strong>
                  <p>Verified Discord ID: {user.id}</p>
                </div>
              </div>
              <div className="qr-card">
                <img src="/api/qr" alt="eSewa payment QR for Supscripe" />
              </div>
              <div>
                <h2>eSewa Payment</h2>
                <p>Scan the QR, pay, then send the transaction code below.</p>
                <dl>
                  <div>
                    <dt>Plan</dt>
                    <dd>Monthly Discord Access</dd>
                  </div>
                  <div>
                    <dt>Approval</dt>
                    <dd>Manual admin verification</dd>
                  </div>
                </dl>
              </div>
            </div>

            <form className="subscription-form" onSubmit={submitRequest}>
              <div className="form-heading">
                <p>Payment Request</p>
                <h2>Send for approval</h2>
              </div>

              <label>
                Payment Screenshot
                <input name="paymentScreenshot" type="file" accept="image/png,image/jpeg,image/webp" required />
              </label>

              <label>
                eSewa Transaction Code
                <input name="transactionCode" maxLength={80} placeholder="Optional payment reference" />
              </label>

              <label>
                Note
                <textarea name="note" maxLength={400} placeholder="Optional message for admin" />
              </label>

              <button className="submit-button" disabled={state.status === "loading"}>
                {state.status === "loading" ? "Submitting..." : "Send Payment"}
              </button>

              {state.message ? (
                <p className={`form-status ${state.status}`} role="status">
                  {state.message}
                  {state.status === "success" ? <span> Request ID: {state.requestId}</span> : null}
                </p>
              ) : null}
            </form>
          </>
        ) : (
          <div className="login-wall">
            <h2>Discord login required</h2>
            <p>Login verifies the real Discord user, protects the QR, and lets approval assign the role automatically.</p>
            <a className="primary-link" href="/api/auth/discord">Login with Discord</a>
          </div>
        )}
      </section>
    </main>
  );
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read screenshot."));
    reader.readAsDataURL(file);
  });
}

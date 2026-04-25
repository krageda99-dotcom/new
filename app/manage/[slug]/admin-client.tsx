"use client";

import { FormEvent, useEffect, useState } from "react";

type Subscription = {
  id: string;
  discordId: string;
  discordUsername: string;
  email: string;
  transactionCode: string;
  note: string;
  paymentScreenshot: string;
  paymentScreenshotName: string;
  paymentScreenshotType: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
};

export default function AdminClient() {
  const [secret, setSecret] = useState("");
  const [items, setItems] = useState<Subscription[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("supscripe_admin_secret");
    if (saved) {
      setSecret(saved);
      void loadSubscriptions(saved);
    }
  }, []);

  async function loadSubscriptions(authSecret = secret) {
    if (!authSecret) return;
    setLoading(true);
    setMessage("");
    const response = await fetch("/api/admin/subscriptions", {
      headers: { Authorization: `Bearer ${authSecret}` }
    });
    const body = await response.json();
    setLoading(false);

    if (!response.ok) {
      setMessage(body.error ?? "Could not load admin data.");
      return;
    }

    window.localStorage.setItem("supscripe_admin_secret", authSecret);
    setItems(body.subscriptions);
  }

  async function saveSecret(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadSubscriptions(secret);
  }

  async function decide(id: string, action: "approve" | "reject") {
    setMessage(`${action === "approve" ? "Approving" : "Rejecting"} request...`);
    const response = await fetch(`/api/admin/subscriptions/${id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ action })
    });
    const body = await response.json();

    if (!response.ok) {
      setMessage(body.error ?? "Action failed.");
      return;
    }

    setMessage(action === "approve" ? "Approved and Discord role assigned." : "Rejected.");
    setItems((current) => current.map((item) => (item.id === id ? body.subscription : item)));
  }

  const pending = items.filter((item) => item.status === "pending");
  const reviewed = items.filter((item) => item.status !== "pending");

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <a href="/" className="brand-mark compact" aria-label="Supscripe home">
          <span>S</span>
          <strong>Supscripe</strong>
        </a>
        <form className="admin-login" onSubmit={saveSecret}>
          <input
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            type="password"
            placeholder="Admin secret"
            aria-label="Admin secret"
            required
          />
          <button>{loading ? "Loading..." : "Unlock"}</button>
        </form>
      </header>

      <section className="admin-title">
        <p>Private Approval</p>
        <h1>Review eSewa payments</h1>
        {message ? <span role="status">{message}</span> : null}
      </section>

      <section className="request-section">
        <h2>Pending</h2>
        <div className="request-list">
          {pending.length ? (
            pending.map((item) => (
              <article className="request-card" key={item.id}>
                <RequestDetails item={item} />
                <div className="request-actions">
                  <button onClick={() => decide(item.id, "approve")}>Approve Role</button>
                  <button className="danger" onClick={() => decide(item.id, "reject")}>Reject</button>
                </div>
              </article>
            ))
          ) : (
            <p className="empty-state">No pending requests.</p>
          )}
        </div>
      </section>

      <section className="request-section">
        <h2>Reviewed</h2>
        <div className="request-list">
          {reviewed.length ? (
            reviewed.map((item) => (
              <article className="request-card reviewed" key={item.id}>
                <RequestDetails item={item} />
              </article>
            ))
          ) : (
            <p className="empty-state">No reviewed requests yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}

function RequestDetails({ item }: { item: Subscription }) {
  return (
    <div className="request-details">
      <div className="request-topline">
        <strong>{item.discordUsername}</strong>
        <span className={`status-pill ${item.status}`}>{item.status}</span>
      </div>
      <dl>
        <div>
          <dt>Discord ID</dt>
          <dd>{item.discordId}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{item.email || "Not shared by Discord"}</dd>
        </div>
        <div>
          <dt>eSewa Code</dt>
          <dd>{item.transactionCode || "Not provided"}</dd>
        </div>
        <div>
          <dt>Submitted</dt>
          <dd>{new Date(item.createdAt).toLocaleString()}</dd>
        </div>
      </dl>
      {item.paymentScreenshot ? (
        <a className="proof-link" href={item.paymentScreenshot} target="_blank" rel="noreferrer">
          <img src={item.paymentScreenshot} alt={`Payment proof from ${item.discordUsername}`} />
          <span>Open payment screenshot</span>
        </a>
      ) : (
        <p className="note">No screenshot attached.</p>
      )}
      {item.note ? <p className="note">{item.note}</p> : null}
    </div>
  );
}

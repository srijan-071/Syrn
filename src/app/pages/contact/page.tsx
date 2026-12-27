"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, MessageSquare } from "lucide-react";
import { IS_STATIC_EXPORT, staticSubmitContact } from "@/lib/static-client";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [orderRef, setOrderRef] = useState("");
  const [topic, setTopic] = useState("Sizing & Fit Advice");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (IS_STATIC_EXPORT) {
        const res = staticSubmitContact({ name, email, orderRef, topic, message });
        if (!res.ok) setError(res.error);
        else {
          setSubmitted(true);
          setName("");
          setEmail("");
          setOrderRef("");
          setMessage("");
        }
        return;
      }
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, orderRef, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Please check all fields");
      else {
        setSubmitted(true);
        setName("");
        setEmail("");
        setOrderRef("");
        setMessage("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F5F0] text-[#302723] py-14 lg:py-20 min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-[10px] uppercase tracking-[0.25em] text-[#642E3D]">
            Client Concierge
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-light">Contact Us</h1>
          <p className="text-sm text-[#302723]/80 leading-relaxed">
            Questions on finding your size across our 44 bra proportions, checking an order, or arranging a complimentary exchange? Reach our team directly.
          </p>
          <div className="p-5 bg-white border border-[#E8DDD2] space-y-3 text-sm">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#642E3D]" />
              <span>concierge@syrnstyle.shop</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-4 h-4 text-[#642E3D]" />
              <span>Response within 1 business day (Mon–Fri)</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="bg-white border border-[#E8DDD2] p-10 space-y-4">
              <CheckCircle2 className="w-8 h-8 text-[#642E3D]" />
              <h2 className="font-editorial text-3xl">Message Received</h2>
              <p className="text-sm text-[#302723]/80">
                Thank you for contacting SYRN. A client care specialist will reply to your email shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-6 py-3 border border-[#302723] text-xs uppercase tracking-[0.2em]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#E8DDD2] p-6 sm:p-8 space-y-4"
            >
              {error && <p className="text-xs text-[#642E3D]">{error}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                >
                  <option>Sizing & Fit Advice</option>
                  <option>Order Status & Tracking</option>
                  <option>Returns & Exchanges</option>
                  <option>Product Care & Fabrics</option>
                  <option>Press & Partnerships</option>
                </select>
                <input
                  type="text"
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                  placeholder="Order number (optional)"
                  className="px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
                />
              </div>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How may we assist you?"
                className="w-full px-4 py-3 text-sm border border-[#E8DDD2] bg-[#F8F5F0]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#302723] hover:bg-[#642E3D] text-[#F8F5F0] text-xs uppercase tracking-[0.22em] transition-colors"
              >
                {submitting ? "Sending..." : "Send Inquiry"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

const CLIENT_ID = "BAAmx5QXO1RCIrkaKJ6q6mqbULlYwO0lS7d820gFTDJjQIym7ZOdNHWWVT0QX66hzhjoYNZ6fBybHtCkp0";
const BUTTON_ID = "ZQ7KTRVX948HJ";

declare global {
  interface Window {
    paypal?: { HostedButtons: (o: { hostedButtonId: string }) => { render: (sel: string) => Promise<void> } };
  }
}

// PayPal's script loads only on /support, never on other pages.
export default function PayPalButton() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready || !window.paypal) return;
    const box = document.getElementById(`paypal-container-${BUTTON_ID}`);
    if (box && box.childElementCount === 0) {
      window.paypal.HostedButtons({ hostedButtonId: BUTTON_ID }).render(`#paypal-container-${BUTTON_ID}`).catch(() => {});
    }
  }, [ready]);
  useEffect(() => { if (window.paypal) setReady(true); }, []);
  return (
    <>
      <Script
        src={`https://www.paypal.com/sdk/js?client-id=${CLIENT_ID}&components=hosted-buttons&disable-funding=venmo&currency=EUR`}
        strategy="afterInteractive"
        onReady={() => setReady(true)}
      />
      <div id={`paypal-container-${BUTTON_ID}`} className="min-h-[60px]" />
    </>
  );
}

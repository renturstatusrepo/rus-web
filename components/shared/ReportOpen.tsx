"use client";

import { useEffect } from "react";

const DEVICE_KEY = "rus-device-id";

const randomId = () => window.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

/** A random id for this browser, kept so the same device is recognised on later opens. */
function deviceId(): string {
  try {
    const saved = window.localStorage.getItem(DEVICE_KEY);
    if (saved) return saved;
    const id = randomId();
    window.localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    // Storage can be blocked; the open still counts once
    return randomId();
  }
}

/**
 * Tells RUS that a share link was opened, which can earn the sharer the second half of the reward.
 *
 * It has to come from the visitor's own browser: the API looks at the device and the network, and robots
 * that fetch a page to draw a link preview never run this. Must be placed before OpenApp, so the report
 * leaves before the phone switches to the app.
 */
export default function ReportOpen({ url }: { url: string }) {
  useEffect(() => {
    // keepalive lets the request finish even though the page may be about to open the app
    fetch(url, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: deviceId() }),
    }).catch(() => {});
  }, [url]);

  return null;
}

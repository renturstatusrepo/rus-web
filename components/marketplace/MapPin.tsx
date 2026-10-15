"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Drawn in SVG rather than Leaflet's default marker images, which need extra asset paths under Next
const pinIcon = L.divIcon({
  className: "",
  html: `<svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 0C7.6 0 0 7.5 0 16.8 0 29.4 17 44 17 44s17-14.6 17-27.2C34 7.5 26.4 0 17 0z" fill="#7e22ce"/><circle cx="17" cy="16.5" r="6.5" fill="#fff"/></svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 44],
});

/**
 * A small map with a pin the shopper drags (or taps the map) to the exact gate. onMove fires once the pin
 * settles, not on every pixel of a drag.
 */
export default function MapPin({
  latitude,
  longitude,
  onMove,
}: {
  latitude: number;
  longitude: number;
  onMove: (latitude: number, longitude: number) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const moved = useRef(onMove);
  moved.current = onMove;

  useEffect(() => {
    if (!container.current) return;
    const m = L.map(container.current, { scrollWheelZoom: false }).setView([latitude, longitude], 17);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    const pin = L.marker([latitude, longitude], { draggable: true, icon: pinIcon, keyboard: true, title: "Delivery spot" }).addTo(m);
    pin.on("dragend", () => {
      const { lat, lng } = pin.getLatLng();
      moved.current(lat, lng);
    });
    m.on("click", (e: L.LeafletMouseEvent) => {
      pin.setLatLng(e.latlng);
      moved.current(e.latlng.lat, e.latlng.lng);
    });
    map.current = m;
    marker.current = pin;
    return () => {
      m.remove();
      map.current = null;
      marker.current = null;
    };
    // Created once; later positions arrive through the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A new search result moves the pin and the view; a drag already put the pin there
  useEffect(() => {
    const pin = marker.current;
    if (!pin || !map.current) return;
    const at = pin.getLatLng();
    if (Math.abs(at.lat - latitude) > 1e-6 || Math.abs(at.lng - longitude) > 1e-6) {
      pin.setLatLng([latitude, longitude]);
      map.current.setView([latitude, longitude], 17);
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={container}
      className="z-0 h-56 w-full overflow-hidden rounded-xl border border-slate-200 sm:h-64"
      role="application"
      aria-label="Map. Drag the pin to your exact delivery spot."
    />
  );
}

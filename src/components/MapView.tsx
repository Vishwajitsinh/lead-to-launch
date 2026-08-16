"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import { useEffect } from "react";
import type { Lead } from "@/lib/types";

/** Keeps the viewport around whatever the current result set is. */
function FitBounds({ leads }: { leads: Lead[] }) {
  const map = useMap();
  useEffect(() => {
    const points = leads
      .filter((l) => l.lat !== 0 || l.lng !== 0)
      .map((l) => [l.lat, l.lng] as [number, number]);
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 14);
      return;
    }
    map.fitBounds(points, { padding: [32, 32] });
  }, [leads, map]);
  return null;
}

export default function MapView({
  leads,
  selectedId,
  onSelect,
}: {
  leads: Lead[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const first = leads.find((l) => l.lat !== 0 || l.lng !== 0);
  const center: [number, number] = first ? [first.lat, first.lng] : [20.5937, 78.9629];

  return (
    <MapContainer
      center={center}
      zoom={12}
      scrollWheelZoom
      className="h-[420px] w-full rounded-xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds leads={leads} />
      {leads.map((lead) => {
        const noSite = !lead.website;
        const selected = lead.id === selectedId;
        return (
          <CircleMarker
            key={lead.id}
            center={[lead.lat, lead.lng]}
            radius={selected ? 11 : 7}
            pathOptions={{
              color: noSite ? "#b42318" : "#0f7b4f",
              weight: selected ? 3 : 2,
              fillOpacity: selected ? 0.65 : 0.35,
            }}
            eventHandlers={{ click: () => onSelect?.(lead.id) }}
          >
            <Popup>
              <strong>{lead.name}</strong>
              <br />
              {lead.rating ?? "—"}★ · {lead.reviewCount} reviews
              <br />
              {lead.website ? "Has a site" : "No website"}
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}

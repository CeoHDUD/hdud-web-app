// C:\HDUD_DATA\hdud-web-app\src\pages\DashboardPage.tsx

import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import FeedPage from "./FeedPage";
import { API_BASE, apiGet, apiPost } from "../lib/api";
import { toAbsoluteCdnUrl } from "../lib/cdn";

type DashboardCampaign = {
  campaign_id: number;
  headline: string;
  body?: string | null;
  asset_path?: string | null;
  cta_label?: string | null;
  cta_url?: string | null;
  placement_code: "DASHBOARD";
};


type DashboardAd = {
  campaign_id: string;
  campaign_code: string;
  creative_id: string;
  creative_code: string;
  creative_type: string;
  headline?: string | null;
  body?: string | null;
  asset_path?: string | null;
  cta_label?: string | null;
  cta_url?: string | null;
  placement_id: string;
  placement_code: string;
  surface_code: string;
  advertiser_id: string;
  advertiser_name: string;
  flight_id: string;
  delivery_token: string;
};



function CampaignBanner({ campaign }: { campaign: DashboardCampaign }) {
  const navigate = useNavigate();

  function openCta() {
    const target = String(campaign.cta_url || "").trim();
    if (!target) return;

    if (target.startsWith("/")) {
      navigate(target);
      return;
    }

    window.location.assign(target);
  }

  return (
    <section
      data-hdud-campaign-placement="DASHBOARD"
      data-campaign-id={campaign.campaign_id}
      style={{
        width: "100%",
        boxSizing: "border-box",
        border: "1px solid color-mix(in srgb, var(--hdud-border) 76%, transparent)",
        borderRadius: 24,
        background: "var(--hdud-tone-page-bg)",
        padding: "20px 22px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 22,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55)",
      }}
    >
      <div style={{ minWidth: 0, display: "grid", gap: 7 }}>
        <div
          style={{
            fontSize: 11,
            lineHeight: 1,
            fontWeight: 900,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "var(--hdud-muted)",
          }}
        >
          HDUD
        </div>

        <h2
          style={{
            margin: 0,
            color: "var(--hdud-text)",
            fontSize: "clamp(20px, 2vw, 27px)",
            lineHeight: 1.08,
            letterSpacing: "-0.035em",
          }}
        >
          {campaign.headline}
        </h2>

        {campaign.body ? (
          <div
            style={{
              color: "var(--hdud-muted)",
              fontSize: 14,
              fontWeight: 700,
              lineHeight: 1.5,
              maxWidth: 850,
            }}
          >
            {campaign.body}
          </div>
        ) : null}
      </div>

      {campaign.cta_label && campaign.cta_url ? (
        <button
          type="button"
          onClick={openCta}
          style={{
            appearance: "none",
            flex: "0 0 auto",
            border: "1px solid color-mix(in srgb, var(--hdud-text) 92%, transparent)",
            background: "var(--hdud-text)",
            color: "var(--hdud-tone-page-bg)",
            borderRadius: 999,
            padding: "11px 17px",
            fontSize: 12,
            fontWeight: 950,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {campaign.cta_label}
        </button>
      ) : null}
    </section>
  );
}



function AdsBanner({ ad }: { ad: DashboardAd }) {
  const navigate = useNavigate();
  const assetUrl = ad.asset_path ? toAbsoluteCdnUrl(ad.asset_path) : "";
  const isVisualBanner = !!assetUrl && ["BANNER", "IMAGE"].includes(String(ad.creative_type || "").toUpperCase());
  const bannerRef = useRef<HTMLElement | null>(null);
  const impressionSentRef = useRef(false);

  useEffect(() => {
    const node = bannerRef.current;
    const deliveryToken = String(ad.delivery_token || "").trim();
    if (!node || !deliveryToken || impressionSentRef.current) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let qualifiedRatio = 0;

    const clearQualification = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      qualifiedRatio = 0;
    };

    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (!entry || entry.intersectionRatio < 0.5) {
        clearQualification();
        return;
      }
      qualifiedRatio = Math.min(1, Math.max(0.5, entry.intersectionRatio));
      if (timer || impressionSentRef.current) return;

      timer = setTimeout(async () => {
        timer = null;
        if (impressionSentRef.current) return;
        try {
          const impressionPath = String(API_BASE || "").replace(/\/$/, "").endsWith("/api")
            ? "/ads/impressions"
            : "/api/ads/impressions";
          await apiPost(impressionPath, {
            delivery_token: deliveryToken,
            visibility_ratio: Number(qualifiedRatio.toFixed(4)),
            visible_ms: 1000,
          });
          impressionSentRef.current = true;
          observer.disconnect();
        } catch {
          // Fail silent: tracking nunca pode quebrar a experiência do Autor.
        }
      }, 1000);
    }, { threshold: [0, 0.5, 1] });

    observer.observe(node);
    return () => {
      clearQualification();
      observer.disconnect();
    };
  }, [ad.delivery_token]);

  async function openCta() {
    const target = String(ad.cta_url || "").trim();
    if (!target) return;

    // Tracking é best-effort para a UX, mas o servidor é idempotente e valida ownership.
    // Não enviamos URL de destino: a fonte da verdade permanece o creative do delivery.
    const deliveryToken = String(ad.delivery_token || "").trim();
    if (deliveryToken) {
      try {
        const clickPath = String(API_BASE || "").replace(/\/$/, "").endsWith("/api")
          ? "/ads/clicks"
          : "/api/ads/clicks";
        await apiPost(clickPath, { delivery_token: deliveryToken });
      } catch {
        // Falha de telemetria nunca bloqueia o CTA do Autor.
      }
    }

    if (target.startsWith("/")) {
      window.open(target, "_blank", "noopener,noreferrer");
      return;
    }
    window.open(target, "_blank", "noopener,noreferrer");
  }

  function handleBannerClick(event: React.MouseEvent<HTMLElement>) {
    if (!ad.cta_url) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a")) return;
    void openCta();
  }

  function handleBannerKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (!ad.cta_url) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      void openCta();
    }
  }

  return (
    <section
      ref={bannerRef}
      role={ad.cta_url ? "link" : undefined}
      tabIndex={ad.cta_url ? 0 : undefined}
      onClick={handleBannerClick}
      onKeyDown={handleBannerKeyDown}
      data-hdud-ads-runtime="delivery"
      data-hdud-ads-impression="qualified-50pct-1000ms"
      data-hdud-ads-click="tracked-idempotent-per-delivery"
      data-ads-campaign-id={ad.campaign_id}
      data-ads-creative-id={ad.creative_id}
      data-ads-placement={ad.placement_code}
      style={{
        width: "100%",
        boxSizing: "border-box",
        border: "1px solid color-mix(in srgb, var(--hdud-border) 76%, transparent)",
        borderRadius: 24,
        background: "var(--hdud-tone-page-bg)",
        padding: isVisualBanner ? 0 : "18px 20px",
        overflow: "hidden",
        cursor: ad.cta_url ? "pointer" : "default",
        display: isVisualBanner ? "grid" : "flex",
        flexWrap: isVisualBanner ? undefined : "wrap",
        alignItems: "center",
        gap: isVisualBanner ? 0 : 18,
      }}
    >
      {assetUrl ? (
        <img
          src={assetUrl}
          alt={ad.headline || `Publicidade de ${ad.advertiser_name}`}
          style={isVisualBanner
            ? { width: "100%", height: "clamp(170px, 22vw, 320px)", objectFit: "cover", display: "block" }
            : { width: 170, maxWidth: "100%", maxHeight: 110, objectFit: "contain", borderRadius: 16, display: "block", flex: "0 1 170px" }}
        />
      ) : null}

      <div style={{ minWidth: 220, flex: "1 1 360px", display: "grid", gap: 6, padding: isVisualBanner ? "14px 18px 16px" : 0 }}>
        <div style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--hdud-muted)" }}>
          Publicidade · {ad.advertiser_name}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
          <div style={{ minWidth: 0, flex: "1 1 420px" }}>
            <h2 style={{ margin: 0, color: "var(--hdud-text)", fontSize: "clamp(18px, 1.8vw, 24px)", lineHeight: 1.12, letterSpacing: "-0.025em" }}>
              {ad.headline || ad.creative_code}
            </h2>
            {ad.body ? <div style={{ color: "var(--hdud-muted)", fontSize: 14, lineHeight: 1.5, maxWidth: 850, marginTop: 6 }}>{ad.body}</div> : null}
          </div>
          {ad.cta_label && ad.cta_url ? <button type="button" onClick={(event) => { event.stopPropagation(); void openCta(); }} style={{ minHeight: 42, padding: "0 18px", borderRadius: 12, border: "1px solid var(--hdud-border)", background: "var(--hdud-text)", color: "var(--hdud-bg)", fontWeight: 900, cursor: "pointer" }}>{ad.cta_label}</button> : null}
        </div>
      </div>

    </section>
  );
}

/**
 * Dashboard social da HDUD.
 * Mantém o Feed em modo network e expõe, fora do conteúdo editorial,
 * as campanhas institucionais e o runtime comercial Ads da superfície DASHBOARD.
 */
export default function DashboardPage() {
  const [campaigns, setCampaigns] = useState<DashboardCampaign[]>([]);
  const [ad, setAd] = useState<DashboardAd | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCampaigns() {
      try {
        const campaignDeliveryPath = String(API_BASE || "").replace(/\/$/, "").endsWith("/api")
          ? "/campaigns/active?placement=DASHBOARD"
          : "/api/campaigns/active?placement=DASHBOARD";
        const payload = await apiGet<any>(campaignDeliveryPath);
        const next = Array.isArray(payload?.campaigns) ? payload.campaigns : [];
        if (!cancelled) setCampaigns(next);
      } catch {
        // Fail closed: campanha não pode quebrar o Dashboard.
        if (!cancelled) setCampaigns([]);
      }
    }

    async function loadAd() {
      try {
        const adsDeliveryPath = String(API_BASE || "").replace(/\/$/, "").endsWith("/api")
          ? "/ads/active?surface=DASHBOARD"
          : "/api/ads/active?surface=DASHBOARD";
        const payload = await apiGet<any>(adsDeliveryPath);
        if (!cancelled) setAd(payload?.ad || null);
      } catch {
        // Fail closed: publicidade nunca pode quebrar o Dashboard.
        if (!cancelled) setAd(null);
      }
    }

    loadCampaigns();
    loadAd();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      data-hdud-dashboard-campaign-delivery="09.04"
      style={{ width: "100%", minWidth: 0, display: "grid", gap: 20 }}
    >
      {campaigns.length ? (
        <div style={{ display: "grid", gap: 12 }}>
          {campaigns.map((campaign) => (
            <CampaignBanner key={campaign.campaign_id} campaign={campaign} />
          ))}
        </div>
      ) : null}

      {ad ? <AdsBanner ad={ad} /> : null}

      <FeedPage mode="network" />
    </div>
  );
}

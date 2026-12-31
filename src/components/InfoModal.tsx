import { createContext, useContext, useState } from "react";
import { X } from "lucide-react";
import { localeStore, useLocale } from "../state/localeStore";
import { LOCALES, SUPPORTED_LOCALES } from "../i18n/locales";
import { privacyHref } from "../privacy/privacyLocale";
import { RADIUS, FONT_SIZE, FONT_CJK, FONT_DATA, Z_INDEX } from "../styles/designTokens";

type BottomTab = "guide" | "about" | "profile";
type GuidePage = "getting-started" | "features" | "data-sources" | "daily-changelog";

interface InfoModalProps {
  open: boolean;
  onClose: () => void;
  isMobile: boolean;
  isDarkTheme?: boolean;
}

/* ── 主題色票 ──
 * chrome only（modal 底 / 卡片 / 邊框 / 分隔線 / 中性文字 / close 鈕）依主題切換。
 * accent 藍、狀態色、layer 色票、資料類別代表色兩主題共用，不進此表。
 * accentText：淺藍 accent 當「文字/細線」在白底對比不足時，light 分支換 #2563EB。 */
type Palette = {
  font: string;
  bg: string;
  overlay: string;
  border: string;
  cardBg: string;
  cardBorder: string;
  label: string;
  text: string;
  sub: string;
  dim: string;
  accentText: string;
  /** 選中分頁底色（= design tokens COLORS.accentFaint／LIGHT.accentFaint） */
  accentFaint: string;
  keyBadgeBorder: string;
};

const DARK: Palette = {
  font: FONT_CJK,
  bg: "rgba(14,14,22,0.96)",
  overlay: "rgba(0,0,0,0.8)",
  border: "rgba(255,255,255,0.1)",
  cardBg: "rgba(255,255,255,0.06)",
  cardBorder: "rgba(255,255,255,0.06)",
  label: "rgba(255,255,255,0.4)",
  text: "rgba(255,255,255,0.85)",
  sub: "rgba(255,255,255,0.5)",
  dim: "rgba(255,255,255,0.3)",
  accentText: "#64aaff",
  accentFaint: "rgba(100,170,255,0.16)",
  keyBadgeBorder: "rgba(255,255,255,0.15)",
};

const LIGHT: Palette = {
  font: FONT_CJK,
  bg: "#FFFFFF",
  overlay: "rgba(0,0,0,0.35)",
  border: "rgba(0,0,0,0.10)",
  cardBg: "rgba(0,0,0,0.035)",
  cardBorder: "rgba(0,0,0,0.06)",
  label: "#6B7280",
  text: "#1F2937",
  sub: "#4B5563",
  dim: "#9CA3AF",
  accentText: "#2563EB",
  accentFaint: "rgba(11,111,214,0.10)",
  keyBadgeBorder: "rgba(0,0,0,0.10)",
};

const PaletteCtx = createContext<Palette>(DARK);
const useC = () => useContext(PaletteCtx);

/* ── Sub-components ── */

function SectionTitle({ children }: { children: React.ReactNode }) {
  const c = useC();
  return (
    <h3 style={{ fontSize: FONT_SIZE.base, color: c.label, margin: "0 0 10px", letterSpacing: 1.5 }}>
      {children}
    </h3>
  );
}

function Card({ title, children, accentColor, style }: {
  title?: string;
  children: React.ReactNode;
  accentColor?: string;
  style?: React.CSSProperties;
}) {
  const c = useC();
  return (
    <div style={{
      background: c.cardBg,
      border: `1px solid ${c.cardBorder}`,
      borderRadius: RADIUS.lg,
      padding: "12px 14px",
      borderLeft: accentColor ? `3px solid ${accentColor}` : undefined,
      ...style,
    }}>
      {title && <div style={{ fontSize: FONT_SIZE.md, color: c.text, fontWeight: 600, marginBottom: 6 }}>{title}</div>}
      <div style={{ fontSize: FONT_SIZE.md, lineHeight: 1.7, color: c.sub }}>{children}</div>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  const c = useC();
  return (
    <span style={{
      display: "inline-block",
      padding: "3px 10px",
      background: c.cardBg,
      border: `1px solid ${c.cardBorder}`,
      borderRadius: RADIUS.md,
      fontSize: FONT_SIZE.base,
      color: c.sub,
    }}>
      {children}
    </span>
  );
}

function KeyBadge({ children }: { children: React.ReactNode }) {
  const c = useC();
  return (
    <span style={{
      display: "inline-block",
      padding: "1px 4px",
      background: "transparent",
      border: `1px solid ${c.keyBadgeBorder}`,
      borderRadius: 3,
      fontSize: 9.5,
      fontWeight: 600,
      fontFamily: FONT_DATA,
      color: c.text,
    }}>
      {children}
    </span>
  );
}

/* ── 各頁內容：文字在 locales/<語系>/help.json，入口名稱沿用側欄／工具列的 key ── */

const GRID: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 };
const STACK: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 10 };

function Lead({ children }: { children: React.ReactNode }) {
  const c = useC();
  return <p style={{ fontSize: FONT_SIZE.lg, lineHeight: 1.8, color: c.text, margin: 0 }}>{children}</p>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><SectionTitle>{title}</SectionTitle>{children}</section>;
}

function GettingStartedPage() {
  const { t } = useLocale();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <Lead>{t("help.start.lead")}</Lead>
      <Section title={t("help.start.stepsTitle")}>
        <div style={GRID}>
          <Card title={t("help.start.step1.title")}>{t("help.start.step1.body")}</Card>
          <Card title={t("help.start.step2.title")}>{t("help.start.step2.body")}</Card>
          <Card title={t("help.start.step3.title")}>{t("help.start.step3.body")}</Card>
        </div>
      </Section>
      <Section title={t("help.start.faqTitle")}>
        <div style={STACK}>
          <Card title={t("help.start.faq.missing.q")}>{t("help.start.faq.missing.a")}</Card>
          <Card title={t("help.start.faq.blank.q")}>{t("help.start.faq.blank.a")}</Card>
          <Card title={t("help.start.faq.fresh.q")}>{t("help.start.faq.fresh.a")}</Card>
          <Card title={t("help.start.faq.share.q")}>{t("help.start.faq.share.a")}</Card>
          <Card title={t("help.start.faq.reset.q")}>{t("help.start.faq.reset.a")}</Card>
        </div>
      </Section>
      <Section title={t("help.start.mapTitle")}>
        <div style={{ ...GRID, marginBottom: 10 }}>
          <Card title={t("help.start.pan.title")}><KeyBadge>{t("help.start.pan.key")}</KeyBadge> {t("help.start.drag")}</Card>
          <Card title={t("help.start.zoom.title")}><KeyBadge>{t("help.start.zoom.key")}</KeyBadge> {t("help.start.zoom.body")}</Card>
          <Card title={t("help.start.rotate.title")}><KeyBadge>{t("help.start.rotate.key")}</KeyBadge> {t("help.start.drag")}</Card>
        </div>
        <Card>{t("help.start.mobile")}</Card>
      </Section>
    </div>
  );
}

function FeaturesPage() {
  const { t } = useLocale();
  const c = useC();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <Lead>{t("help.features.lead")}</Lead>
      <Section title={t("help.features.leftTitle")}>
        <div style={GRID}>
          <Card title={t("panel.layers.title")}>{t("help.features.layers")}</Card>
          <Card title={t("panel.statistics.title")}>{t("help.features.statistics")}</Card>
          <Card title={t("panel.world.title")}>{t("help.features.world")}</Card>
          <Card title={t("panel.simulation.title")}>{t("help.features.simulation")}</Card>
          <Card title={t("territory.rail")}>{t("help.features.territory")}</Card>
          <Card title={t("rail.locations")}>{t("help.features.locations")}</Card>
          <Card title={t("rail.datasource")}>{t("help.features.datasource")}</Card>
          <Card title={t("rail.intel")}>{t("help.features.intel")}</Card>
          <Card title={t("rail.satellite")}>{t("help.features.satellite")}</Card>
          <Card title={t("rail.monitor")}>{t("help.features.monitor")}</Card>
          <Card title={t("toolbar.member")}>{t("help.features.member")}</Card>
          <Card title={t("rail.blog")}>{t("help.features.blog")}</Card>
        </div>
      </Section>
      <Section title={t("help.features.topTitle")}>
        <div style={GRID}>
          <Card title={t("help.features.mode.title")}>{t("help.features.mode.body")}</Card>
          <Card title={t("help.features.basemap.title")}>{t("help.features.basemap.body")}</Card>
          <Card title={t("help.features.compare.title")}>{t("help.features.compare.body")}</Card>
          <Card title={t("toolbar.aiShort")}>{t("help.features.ai.body")}</Card>
          <Card title={t("toolbar.capture")}>{t("help.features.capture.body")}</Card>
        </div>
      </Section>
      <Section title={t("help.features.metricsTitle")}>
        <p style={{ fontSize: FONT_SIZE.md, lineHeight: 1.7, color: c.sub, margin: "0 0 10px" }}>{t("help.features.metricsLead")}</p>
        <div style={STACK}>
          <Card title={t("help.metrics.iqr.title")}>{t("help.metrics.iqr.body")}</Card>
          <Card title={t("help.metrics.vitality.title")}>{t("help.metrics.vitality.body")}</Card>
          <Card title={t("help.metrics.vulnerability.title")}>{t("help.metrics.vulnerability.body")}</Card>
          <Card title={t("help.metrics.priceIncome.title")}>{t("help.metrics.priceIncome.body")}</Card>
          <Card title={t("help.metrics.landMix.title")}>{t("help.metrics.landMix.body")}</Card>
        </div>
      </Section>
    </div>
  );
}

function DataSourcesPage() {
  const { t } = useLocale();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <Lead>{t("help.sources.lead")}</Lead>
      <div style={GRID}>
        <Card title={t("help.sources.transport.title")}>{t("help.sources.transport.body")}</Card>
        <Card title={t("help.sources.weather.title")}>{t("help.sources.weather.body")}</Card>
        <Card title={t("help.sources.people.title")}>{t("help.sources.people.body")}</Card>
        <Card title={t("help.sources.map.title")}>{t("help.sources.map.body")}</Card>
      </div>
      <Section title={t("help.sources.checkTitle")}><Card>{t("help.sources.check")}</Card></Section>
    </div>
  );
}

/** 內容在打包時取自 CHANGELOG.md 的版本總覽（lib/parseReleases.ts），發版後不用另外更新。 */
function ChangelogPage() {
  const { t } = useLocale();
  const c = useC();
  const dates = [...new Set(__RECENT_RELEASES__.map((r) => r.date))];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Lead>{t("help.changelog.lead")}</Lead>
      {dates.map((date) => (
        <Section key={date} title={date}>
          <Card>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {__RECENT_RELEASES__.filter((r) => r.date === date).map((r) => (
                <li key={r.version}>v{r.version}　{r.summary}</li>
              ))}
            </ul>
          </Card>
        </Section>
      ))}
      <a href="https://github.com/ianlkl11234s/mini-taiwan-pulse/releases" target="_blank" rel="noopener noreferrer"
        style={{ fontSize: FONT_SIZE.lg, color: c.accentText }}>
        {t("help.changelog.all")}
      </a>
    </div>
  );
}

function AboutPage() {
  const { active, t } = useLocale();
  const c = useC();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div>
        <h2 style={{ fontSize: FONT_SIZE.xl, color: c.text, margin: "0 0 10px", letterSpacing: 1 }}>
          Mini Taiwan Pulse{" "}
          <span style={{ fontSize: FONT_SIZE.base, fontWeight: 400, color: c.sub, letterSpacing: 0 }}>v{__APP_VERSION__}</span>
        </h2>
        <Lead>{t("help.about.lead")}</Lead>
        <p style={{ fontSize: FONT_SIZE.lg, lineHeight: 1.9, color: c.sub, margin: "8px 0 0" }}>{t("help.about.body")}</p>
        <p style={{ fontSize: FONT_SIZE.md, lineHeight: 1.8, color: c.sub, margin: "8px 0 0" }}>
          {t("help.about.privacyBefore")}{" "}
          <a href={privacyHref(active)} target="_blank" rel="noopener noreferrer" style={{ color: c.accentText }}>
            {t("help.about.privacyLink")}
          </a>
          {t("help.about.privacyAfter")}
        </p>
      </div>
      <Section title={t("help.about.toolsTitle")}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["React", "TypeScript", "Mapbox GL JS", "Three.js"].map((x) => <Tag key={x}>{x}</Tag>)}
        </div>
      </Section>
    </div>
  );
}

function ProjectCard({ name, desc, screenshot, site, github }: {
  name: string; desc: string; screenshot?: string; site?: string; github: string;
}) {
  const c = useC();
  const { t } = useLocale();
  return (
    <div style={{
      background: c.cardBg, border: `1px solid ${c.cardBorder}`, borderRadius: RADIUS.xl,
      overflow: "hidden",
    }}>
      {screenshot && (
        <div style={{ width: "100%", height: 120, overflow: "hidden" }}>
          <img src={screenshot} alt={name}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </div>
      )}
      <div style={{ padding: "10px 14px" }}>
        <div style={{ fontSize: FONT_SIZE.lg, fontWeight: 600, color: c.text, marginBottom: 4 }}>{name}</div>
        <div style={{ fontSize: FONT_SIZE.base, color: c.sub, marginBottom: 8, lineHeight: 1.5 }}>{desc}</div>
        <div style={{ display: "flex", gap: 8 }}>
          {site && (
            <a href={site} target="_blank" rel="noopener noreferrer"
              style={{ fontSize: FONT_SIZE.base, color: c.accentText, textDecoration: "none" }}>
              {t("help.profile.live")}
            </a>
          )}
          <a href={github} target="_blank" rel="noopener noreferrer"
            style={{ fontSize: FONT_SIZE.base, color: c.sub, textDecoration: "none" }}>
            GitHub
          </a>
        </div>
      </div>
    </div>
  );
}

function ProfilePage() {
  const { t } = useLocale();
  const c = useC();

  const projects = [
    {
      name: t("help.profile.rail.name"),
      desc: t("help.profile.rail.desc"),
      screenshot: "./screenshots/mini-taiwan.png",
      site: "https://mini-taiwan-learning-project.itsmigu.com/",
      github: "https://github.com/ianlkl11234s/mini-taiwan-learning-project",
    },
    {
      name: "Taiwan Flight Arc",
      desc: t("help.profile.flight.desc"),
      screenshot: "./screenshots/taiwan-flight-arc.png",
      site: "https://flight-arc.itsmigu.com/",
      github: "https://github.com/ianlkl11234s/flight-arc-graph",
    },
    {
      name: t("help.profile.weather.name"),
      desc: t("help.profile.weather.desc"),
      screenshot: "./screenshots/weather.png",
      github: "https://github.com/ianlkl11234s/taiwan-weather-timelapse",
    },
    {
      name: t("help.profile.ship.name"),
      desc: t("help.profile.ship.desc"),
      github: "https://github.com/ianlkl11234s/tw-ship-viz",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Avatar + Name */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <img src="./screenshots/頭貼.jpg" alt="Migu"
          style={{ width: 48, height: 48, borderRadius: RADIUS.full, objectFit: "cover" }} />
        <div>
          <div style={{ fontSize: FONT_SIZE.xl, fontWeight: 600, color: c.text }}>Migu</div>
          <div style={{ fontSize: FONT_SIZE.md, color: c.sub }}>Senior Data Analyst / GIS</div>
        </div>
      </div>

      {/* 社群連結 */}
      <SectionTitle>{t("help.profile.social")}</SectionTitle>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <a href="https://github.com/ianlkl11234s" target="_blank" rel="noopener noreferrer"
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: c.cardBg, border: `1px solid ${c.cardBorder}`, borderRadius: RADIUS.xl, textDecoration: "none", color: c.text, fontSize: FONT_SIZE.md }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
          GitHub
        </a>
        <a href="https://www.threads.com/@ianlkl1314" target="_blank" rel="noopener noreferrer"
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: c.cardBg, border: `1px solid ${c.cardBorder}`, borderRadius: RADIUS.xl, textDecoration: "none", color: c.text, fontSize: FONT_SIZE.md }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.59 12c.025 3.086.718 5.496 2.057 7.164 1.432 1.784 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.346-.789-.96-1.42-1.744-1.838.164 3.1-1.063 5.453-3.693 5.453-1.602 0-2.97-.767-3.652-2.048-.585-1.098-.63-2.545.013-3.878.926-1.916 3.083-2.878 5.29-2.472.1-.612.133-1.266.08-1.952l2.036-.244c.083.87.06 1.693-.06 2.455 1.038.497 1.892 1.2 2.494 2.1.864 1.29 1.196 2.86.96 4.539-.32 2.28-1.462 4.1-3.298 5.272C15.692 23.347 13.718 24 12.186 24zm.512-7.17c.828 0 1.474-.31 1.858-.892.532-.806.56-2.04-.02-2.834-.328-.21-.702-.382-1.126-.506-.078 1.072-.29 2.089-.648 2.983-.137.343-.5 1.25.064 1.25h-.128z"/></svg>
          Threads
        </a>
      </div>

      {/* 其他專案 */}
      <SectionTitle>{t("help.profile.projects")}</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
        {projects.map((p) => (
          <ProjectCard key={p.github} {...p} />
        ))}
      </div>
    </div>
  );
}

/* ── 頁面標題 ── */
const PAGE_TITLES = {
  "getting-started": "help.page.start",
  features: "help.page.features",
  "data-sources": "help.page.sources",
  "daily-changelog": "help.page.changelog",
  about: "help.page.about",
  profile: "help.page.profile",
} as const;

const GUIDE_PAGES: GuidePage[] = ["getting-started", "features", "data-sources", "daily-changelog"];
const BOTTOM_TABS = [
  { key: "guide", label: "help.nav.guide" },
  { key: "about", label: "help.nav.about" },
  { key: "profile", label: "help.nav.profile" },
] as const;

/* ── 主元件 ── */

export function InfoModal({ open, onClose, isMobile, isDarkTheme = true }: InfoModalProps) {
  const [activeTab, setActiveTab] = useState<BottomTab>("guide");
  const [guidePage, setGuidePage] = useState<GuidePage>("getting-started");
  const { active, t } = useLocale();
  const c = isDarkTheme ? DARK : LIGHT;

  if (!open) return null;

  const currentPageKey = activeTab === "guide" ? guidePage : activeTab;
  const title = t(PAGE_TITLES[currentPageKey]);

  function renderContent() {
    if (activeTab === "guide") {
      switch (guidePage) {
        case "getting-started": return <GettingStartedPage />;
        case "features": return <FeaturesPage />;
        case "data-sources": return <DataSourcesPage />;
        case "daily-changelog": return <ChangelogPage />;
      }
    }
    if (activeTab === "about") return <AboutPage />;
    if (activeTab === "profile") return <ProfilePage />;
    return null;
  }

  function renderSidebar() {
    return (
      <div style={{
        width: 200, flexShrink: 0,
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        borderRight: `1px solid ${c.border}`,
        padding: "20px 0",
      }}>
        <div style={{ padding: "0 16px" }}>
          <div style={{ fontSize: FONT_SIZE.base, color: c.label, letterSpacing: 1.5, marginBottom: 14 }}>
            {t("help.nav.heading")}
          </div>
          {activeTab === "guide" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {GUIDE_PAGES.map((page) => (
                <button key={page} onClick={() => setGuidePage(page)}
                  style={{
                    background: guidePage === page ? c.accentFaint : "transparent",
                    border: "none", borderRadius: RADIUS.lg, padding: "8px 12px", textAlign: "left",
                    color: guidePage === page ? c.accentText : c.sub,
                    fontSize: FONT_SIZE.md, fontFamily: c.font, cursor: "pointer", transition: "all 0.15s",
                  }}>
                  {t(PAGE_TITLES[page])}
                </button>
              ))}
            </div>
          )}
        </div>
        <div style={{ padding: "0 16px", display: "flex", flexDirection: "column", gap: 4 }}>
          {BOTTOM_TABS.map((tab) => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              style={{
                background: activeTab === tab.key ? c.accentFaint : "transparent",
                border: "none", borderRadius: RADIUS.lg, padding: "8px 12px", textAlign: "left",
                color: activeTab === tab.key ? c.accentText : c.sub,
                fontSize: FONT_SIZE.md, fontFamily: c.font, cursor: "pointer",
                fontWeight: activeTab === tab.key ? 600 : 400, transition: "all 0.15s",
              }}>
              {t(tab.label)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  function renderMobileNav() {
    return (
      <div style={{ borderBottom: `1px solid ${c.border}`, padding: "12px 16px 0" }}>
        <div style={{ display: "flex", gap: 0 }}>
          {BOTTOM_TABS.map((tab) => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              style={{
                flex: 1, background: "transparent", border: "none",
                borderBottom: activeTab === tab.key ? `2px solid ${c.accentText}` : "2px solid transparent",
                padding: "8px 0", color: activeTab === tab.key ? c.accentText : c.sub,
                fontSize: FONT_SIZE.md, fontFamily: c.font, cursor: "pointer",
                fontWeight: activeTab === tab.key ? 600 : 400,
              }}>
              {t(tab.label)}
            </button>
          ))}
        </div>
        {activeTab === "guide" && (
          <div style={{ display: "flex", gap: 0, marginTop: 4 }}>
            {GUIDE_PAGES.map((page) => (
              <button key={page} onClick={() => setGuidePage(page)}
                style={{
                  flex: 1, background: "transparent", border: "none",
                  borderBottom: guidePage === page ? `2px solid ${c.accentText}` : "2px solid transparent",
                  padding: "6px 0", color: guidePage === page ? c.accentText : c.sub,
                  fontSize: FONT_SIZE.base, fontFamily: c.font, cursor: "pointer",
                }}>
                {t(PAGE_TITLES[page])}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <PaletteCtx.Provider value={c}>
    <div onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: Z_INDEX.modal, background: c.overlay,
        display: "flex", alignItems: isMobile ? "flex-end" : "center",
        justifyContent: "center", fontFamily: c.font,
      }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          width: isMobile ? "100vw" : "min(920px, 92vw)",
          height: isMobile ? "92vh" : "min(680px, 88vh)",
          background: c.bg, backdropFilter: "blur(24px)",
          border: isMobile ? "none" : `1px solid ${c.border}`,
          borderRadius: isMobile ? "16px 16px 0 0" : 16,
          display: "flex", flexDirection: isMobile ? "column" : "row",
          overflow: "hidden", color: c.text,
        }}>
        {isMobile ? renderMobileNav() : renderSidebar()}

        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "10px 14px",
            borderBottom: `1px solid ${c.border}`, flexShrink: 0,
          }}>
            <div>
              <div style={{ fontSize: 9, color: c.dim, letterSpacing: 1.4 }}>{t("help.title")}</div>
              <h2 style={{ margin: "1px 0 0", fontSize: FONT_SIZE.lg, fontWeight: 700, color: c.text }}>{title}</h2>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ display: "inline-flex", height: 24, padding: 2, gap: 2, borderRadius: RADIUS.md, border: `1px solid ${c.border}` }}>
                {SUPPORTED_LOCALES.map((l) => (
                  <button key={l} onClick={() => localeStore.set(l)}
                    style={{
                      background: active === l ? c.accentFaint : "transparent",
                      border: "none", borderRadius: RADIUS.sm, padding: "0 8px",
                      color: active === l ? c.accentText : c.sub,
                      fontWeight: active === l ? 600 : 400,
                      fontSize: 10.5, fontFamily: c.font, cursor: "pointer",
                    }}>
                    {LOCALES[l].label}
                  </button>
                ))}
              </div>
              <button onClick={onClose}
                aria-label={t("help.close", { title })}
                style={{
                  width: 24, height: 24, borderRadius: RADIUS.md,
                  background: "transparent", border: "none", color: c.dim,
                  cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                <X size={14} />
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: isMobile ? "16px" : "24px 28px" }}>
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
    </PaletteCtx.Provider>
  );
}

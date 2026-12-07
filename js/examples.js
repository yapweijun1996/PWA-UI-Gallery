// Card examples. Each function returns the exact HTML that is both rendered in the
// Live Preview and shown as source, so the code on screen is what actually runs.
// All text and numbers here are demo content.

const SPARK = [14, 20, 17, 26, 23, 32, 29, 38, 34, 45, 51, 60];

function sparkPaths(values, w = 200, h = 64, pad = 4) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values.map((v, i) => [
    pad + (i * (w - 2 * pad)) / (values.length - 1),
    h - pad - ((v - min) * (h - 2 * pad)) / (max - min),
  ]);
  const r = (n) => Math.round(n * 10) / 10;
  let line = `M${r(pts[0][0])} ${r(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    line += `C${r(p1[0] + (p2[0] - p0[0]) / 6)} ${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)} ${r(p2[1] - (p3[1] - p1[1]) / 6)} ${r(p2[0])} ${r(p2[1])}`;
  }
  const area = `${line}L${w - pad} ${h}L${pad} ${h}Z`;
  return { line, area };
}

const open = (p, extraClass = "", override = {}) => {
  const v = { ...p, ...override };
  return `<article class="ui-card${extraClass ? " " + extraClass : ""}"
  data-variant="${v.variant}"
  data-size="${v.size}"
  data-elevated="${v.elevated}"
  data-bordered="${v.bordered}"
  data-radius="${v.radius}">`;
};

const svg = (id, cls = "") => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;

export function mediaCard(p) {
  return `${open(p)}
  <div class="ui-card__media" role="img" aria-label="Mountain landscape (placeholder image)"></div>
  <div class="ui-card__header">
    <h3 class="ui-card__title">Mountain Retreat</h3>
    <p class="ui-card__description">A peaceful getaway in the mountains with stunning views.</p>
  </div>
  <div class="ui-card__footer">
    <button type="button" class="btn btn--primary btn--sm">Book Now</button>
    <button type="button" class="btn btn--outline btn--sm">Details</button>
  </div>
</article>`;
}

export function metricCard(p) {
  const { line, area } = sparkPaths(SPARK);
  return `${open(p)}
  <div class="ui-card__header ui-card__header--row">
    ${svg("trend")}
    <h3 class="ui-card__title">Analytics</h3>
  </div>
  <p class="ui-card__metric">$24,780</p>
  <p class="ui-card__trend"><b>&uarr; +12.5%</b> vs last month</p>
  <svg class="ui-card__spark" viewBox="0 0 200 64" role="img" aria-label="Revenue trend over 12 periods (demo data)">
    <path class="area" d="${area}"/>
    <path class="line" d="${line}"/>
  </svg>
</article>`;
}

export function pricingCard(p) {
  return `${open(p, "", { variant: "accent" })}
  <span class="ui-card__badge">Popular</span>
  <div class="ui-card__header ui-card__header--row">
    <span class="ui-card__icon">${svg("users")}</span>
    <div class="ui-card__header">
      <h3 class="ui-card__title">Team Plan</h3>
      <p class="ui-card__description">Up to 10 members</p>
    </div>
  </div>
  <ul class="ui-card__list">
    <li>${svg("check")}Team collaboration</li>
    <li>${svg("check")}Priority support</li>
    <li>${svg("check")}Advanced analytics</li>
  </ul>
  <p class="ui-card__price"><strong>$29</strong> / month</p>
  <button type="button" class="btn btn--primary btn--block">Upgrade</button>
</article>`;
}

const FEATURES = {
  pwa: { icon: "layers", title: "PWA Ready", text: "Installable, offline support and app-like experience." },
  ai: { icon: "zap", title: "AI Powered", text: "Integrate with AI agents and MCP effortlessly." },
  enterprise: { icon: "shield", title: "Enterprise", text: "Secure, scalable and production ready." },
};

export function featureCard(p, key = "pwa") {
  const f = FEATURES[key];
  return `${open(p)}
  <span class="ui-card__icon">${svg(f.icon)}</span>
  <div class="ui-card__header">
    <h3 class="ui-card__title">${f.title}</h3>
    <p class="ui-card__description">${f.text}</p>
  </div>
</article>`;
}

export const FEATURE_KEYS = Object.keys(FEATURES);

export const EXAMPLE_RENDERERS = {
  "media-card": mediaCard,
  "metric-card": metricCard,
  "pricing-card": pricingCard,
  "feature-card": (p) => featureCard(p, "pwa"),
};

/* ---------- usage code shown in the Code panel ---------- */
export function reactUsage(p) {
  const attrs = [];
  if (p.variant !== "default") attrs.push(`variant="${p.variant}"`);
  if (p.size !== "md") attrs.push(`size="${p.size}"`);
  if (!p.elevated) attrs.push("elevated={false}");
  if (p.bordered) attrs.push("bordered");
  if (p.radius !== "lg") attrs.push(`radius="${p.radius}"`);
  const open = attrs.length ? `<Card ${attrs.join(" ")}>` : "<Card>";
  return `import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function CardDemo() {
  return (
    ${open}
      <CardHeader>
        <CardTitle>Mountain Retreat</CardTitle>
      </CardHeader>
      <CardContent>
        A peaceful getaway in the mountains with stunning views.
      </CardContent>
    </Card>
  );
}
`;
}

export function htmlUsage(p) {
  return `<link rel="stylesheet" href="card.css">

${mediaCard(p)}
`;
}

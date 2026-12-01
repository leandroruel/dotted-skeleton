import { useState } from "react";
import { BlueprintSkeleton, useBlueprint } from "blueprint-skeleton";

type LoadingProps = { loading: boolean };

function BasicCard({ loading }: LoadingProps) {
  return (
    <BlueprintSkeleton loading={loading} className="fit">
      <article className="card">
        <div className="media" data-blueprint="image" />
        <div className="card-body">
          <p className="eyebrow">Product</p>
          <h2>Field notes from the workshop</h2>
          <p className="muted">
            A short description with two lines of text that wraps naturally so the
            final line stays short.
          </p>
          <div className="row">
            <button type="button">Read more</button>
            <span className="badge">8 min</span>
          </div>
        </div>
      </article>
    </BlueprintSkeleton>
  );
}

function ResponsiveCard({ loading }: LoadingProps) {
  return (
    <BlueprintSkeleton loading={loading} className="fit">
      <article className="card card-horizontal">
        <div className="avatar" data-blueprint="avatar" />
        <div className="card-body">
          <h2>Responsive layout</h2>
          <p className="muted">
            Resize the window while loading. The observer regenerates the blueprint
            from the real layout instead of stretching an old snapshot.
          </p>
        </div>
      </article>
    </BlueprintSkeleton>
  );
}

function FormExample({ loading }: LoadingProps) {
  return (
    <BlueprintSkeleton loading={loading} className="fit">
      <form className="panel" onSubmit={(event) => event.preventDefault()}>
        <h2>Contact</h2>
        <label>
          Name
          <input name="name" defaultValue="Ada Lovelace" />
        </label>
        <label>
          Topic
          <select name="topic" defaultValue="design">
            <option value="design">Design</option>
            <option value="engineering">Engineering</option>
          </select>
        </label>
        <label>
          Message
          <textarea name="message" rows={3} defaultValue="Values are never copied." />
        </label>
        <button type="submit">Send</button>
      </form>
    </BlueprintSkeleton>
  );
}

function Profile({ loading }: LoadingProps) {
  return (
    <BlueprintSkeleton loading={loading} className="fit">
      <article className="profile-card">
        <div className="avatar avatar-large" data-blueprint="avatar" />
        <div>
          <h2>Grace Hopper</h2>
          <p className="muted">Compiler pioneer · Speaker · Mentor</p>
          <div className="row">
            <span className="badge">NaN</span>
            <span className="badge">COBOL</span>
            <span className="badge">Navy</span>
          </div>
          <button type="button">Follow</button>
        </div>
      </article>
    </BlueprintSkeleton>
  );
}

const DASHBOARD_ITEMS = [
  { label: "Visitors", value: "12,480" },
  { label: "Conversion", value: "4.8%" },
  { label: "Revenue", value: "$38k" },
  { label: "Latency", value: "82 ms" },
];

function Dashboard({ loading }: LoadingProps) {
  return (
    <BlueprintSkeleton loading={loading}>
      <section className="dashboard">
        <header>
          <h2>Overview</h2>
          <button type="button">Export</button>
        </header>
        <div className="metric-grid">
          {DASHBOARD_ITEMS.map((item) => (
            <article className="metric" key={item.label}>
              <p className="muted">{item.label}</p>
              <strong>{item.value}</strong>
              <div className="spark" data-blueprint="image" />
            </article>
          ))}
        </div>
        <div className="table">
          {Array.from({ length: 4 }, (_, index) => (
            <div className="table-row" key={index}>
              <span className="dot" data-blueprint="avatar" />
              <span className="line" />
              <span className="line short" />
              <span className="badge">OK</span>
            </div>
          ))}
        </div>
      </section>
    </BlueprintSkeleton>
  );
}

function AdvancedCard({ loading }: LoadingProps) {
  const { ref, overlay, status } = useBlueprint<HTMLElement>({
    loading,
    options: { dotSpacing: 6, animation: { sequence: "left-right" } },
  });

  return (
    <article ref={ref} className="panel advanced" style={{ position: "relative" }}>
      <div
        className="advanced-content"
        aria-hidden={loading || undefined}
        style={loading ? { visibility: "hidden" } : undefined}
      >
        <h2>Advanced hook</h2>
        <p className="muted">
          This example does not add a wrapper element. The consumer owns the root,
          its positioning context and the hidden content layer.
        </p>
        <button type="button">Action</button>
      </div>
      {overlay}
      <p className="hook-status" aria-live="polite">
        {status}
      </p>
    </article>
  );
}

function Annotations({ loading }: LoadingProps) {
  return (
    <BlueprintSkeleton loading={loading} className="fit">
      <article className="card">
        <div className="media forced" data-blueprint="image" />
        <div className="card-body">
          <h2>Declarative annotations</h2>
          <p className="muted">
            The decorative chip below is ignored, while the box above is forced to be
            treated as an image.
          </p>
          <div className="ignored-chip" data-blueprint="ignore">
            Not measured
          </div>
        </div>
      </article>
    </BlueprintSkeleton>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="section">
      <header className="section-header">
        <h2>{title}</h2>
        <p className="muted">{description}</p>
      </header>
      {children}
    </section>
  );
}

export function App() {
  const [loading, setLoading] = useState(
    () => new URLSearchParams(window.location.search).get("loading") !== "false",
  );
  const [dark, setDark] = useState(
    () => new URLSearchParams(window.location.search).get("theme") === "dark",
  );

  return (
    <main className={dark ? "page dark" : "page"}>
      <header className="hero">
        <div>
          <p className="eyebrow">blueprint-skeleton</p>
          <h1>DOM-driven dotted skeletons</h1>
          <p className="muted">
            The real components stay mounted. The blueprint is measured from their
            geometry and drawn as a decorative SVG overlay.
          </p>
        </div>
        <div className="row">
          <button type="button" onClick={() => setLoading((value) => !value)}>
            {loading ? "Reveal content" : "Start loading"}
          </button>
          <button type="button" className="secondary" onClick={() => setDark((value) => !value)}>
            {dark ? "Light theme" : "Dark theme"}
          </button>
        </div>
      </header>

      <Section
        title="Basic card"
        description="Image, heading, wrapping paragraph, button and a badge."
      >
        <BasicCard loading={loading} />
      </Section>

      <Section
        title="Responsive card"
        description="Resize the viewport while loading to trigger a new measurement."
      >
        <ResponsiveCard loading={loading} />
      </Section>

      <Section
        title="Form"
        description="Input values stay in the real DOM and never reach the IR or the SVG."
      >
        <FormExample loading={loading} />
      </Section>

      <Section
        title="Profile"
        description="An avatar annotation produces an ellipse and a clipped dot grid."
      >
        <Profile loading={loading} />
      </Section>

      <Section
        title="Dashboard"
        description="More elements, more primitives, still inside the default budget."
      >
        <Dashboard loading={loading} />
      </Section>

      <Section
        title="Advanced hook"
        description="No extra wrapper: the hook receives the existing root through a ref."
      >
        <AdvancedCard loading={loading} />
      </Section>

      <Section
        title="Annotations"
        description="Use data-blueprint to ignore decorative nodes or force a classification."
      >
        <Annotations loading={loading} />
      </Section>
    </main>
  );
}

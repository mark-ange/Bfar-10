import { FormEvent, useEffect, useMemo, useState } from "react";

type Commodity = {
  commonName: string;
  scientificName: string;
  quantity: number | string;
  unit: string;
};

type Application = {
  id: string;
  referenceNumber: string;
  applicantName: string;
  destination: string;
  status: string;
  createdAt: string;
  commodities: Commodity[];
};

type Species = {
  id: string;
  commonName: string;
  scientificName: string;
  category: string;
  description: string;
};

type FormState = {
  applicantName: string;
  applicantEmail: string;
  shipperName: string;
  consigneeName: string;
  origin: string;
  destination: string;
  transportMode: string;
  transportId: string;
  departureDate: string;
  commonName: string;
  scientificName: string;
  quantity: string;
  unit: string;
};

const initialForm: FormState = {
  applicantName: "",
  applicantEmail: "",
  shipperName: "",
  consigneeName: "",
  origin: "",
  destination: "",
  transportMode: "Land Transport",
  transportId: "",
  departureDate: "",
  commonName: "",
  scientificName: "",
  quantity: "",
  unit: "kg"
};

async function readJson(response: Response) {
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.message || "The request could not be completed");
  }
  return body;
}

export default function App() {
  const [active, setActive] = useState("dashboard");
  const [applications, setApplications] = useState<Application[]>([]);
  const [species, setSpecies] = useState<Species[]>([]);
  const [form, setForm] = useState(initialForm);
  const [speciesSearch, setSpeciesSearch] = useState("");
  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingSpecies, setLoadingSpecies] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadApplications = async () => {
    setLoadingApps(true);
    setError("");
    try {
      const body = await readJson(await fetch("/api/applications?page=1&limit=100", {
        cache: "no-store"
      }));
      setApplications(body.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load applications");
    } finally {
      setLoadingApps(false);
    }
  };

  const loadSpecies = async (search = "") => {
    setLoadingSpecies(true);
    try {
      const query = search ? `?search=${encodeURIComponent(search)}` : "";
      const body = await readJson(await fetch(`/api/species${query}`, { cache: "no-store" }));
      setSpecies(body.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load species");
    } finally {
      setLoadingSpecies(false);
    }
  };

  useEffect(() => {
    void loadApplications();
  }, []);

  useEffect(() => {
    if (active === "species") void loadSpecies(speciesSearch);
  }, [active]);

  const submittedCount = useMemo(
    () => applications.filter((item) => item.status === "Submitted").length,
    [applications]
  );

  const updateForm = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submitApplication = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setError("");
    const quantity = Number(form.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError("Commodity quantity must be greater than zero.");
      setSubmitting(false);
      return;
    }
    try {
      const payload = {
        clientRequestId: crypto.randomUUID(),
        applicantName: form.applicantName,
        applicantEmail: form.applicantEmail,
        shipperName: form.shipperName,
        consigneeName: form.consigneeName,
        origin: form.origin,
        destination: form.destination,
        transportMode: form.transportMode,
        transportId: form.transportId,
        departureDate: form.departureDate,
        commodities: [{
          commonName: form.commonName,
          scientificName: form.scientificName,
          quantity,
          unit: form.unit
        }]
      };
      const body = await readJson(await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(payload)
      }));
      setMessage(`Application ${body.data.referenceNumber} submitted successfully.`);
      setForm(initialForm);
      await loadApplications();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Application submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const commodityText = (item: Application) =>
    item.commodities.map((commodity) => `${commodity.commonName} (${commodity.quantity} ${commodity.unit})`).join(", ");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">BFAR</div>
          <div><strong>Region X</strong><span>LTP Monitoring</span></div>
        </div>
        <nav aria-label="Main navigation">
          {[
            ["dashboard", "Dashboard"],
            ["new", "New Application"],
            ["applications", "Applications"],
            ["species", "Species Catalog"]
          ].map(([key, label]) => (
            <button key={key} className={active === key ? "active" : ""} onClick={() => setActive(key)}>
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <p>BFAR Region X</p>
            <h1>{active === "dashboard" ? "Monitoring Dashboard" : active === "new" ? "New Local Transport Permit" : active === "applications" ? "Applications" : "Species Catalog"}</h1>
          </div>
          <div className="system-status"><span /> API connected</div>
        </header>

        {message && <div className="notice success" role="status">{message}</div>}
        {error && <div className="notice error" role="alert">{error}</div>}

        {active === "dashboard" && (
          <section className="content">
            <div className="stats">
              <article><span>Total Applications</span><strong>{loadingApps ? "..." : applications.length}</strong></article>
              <article><span>Submitted</span><strong>{loadingApps ? "..." : submittedCount}</strong></article>
              <article><span>Species in Catalog</span><strong>{species.length || "—"}</strong></article>
            </div>
            <div className="panel">
              <div className="panel-heading"><h2>Recent Applications</h2><button onClick={() => setActive("applications")}>View all</button></div>
              {loadingApps ? <p className="loading">Loading applications...</p> : (
                <ApplicationTable applications={applications.slice(0, 5)} commodityText={commodityText} />
              )}
            </div>
          </section>
        )}

        {active === "new" && (
          <section className="content">
            <form className="panel form-grid" onSubmit={submitApplication}>
              <h2>Applicant and Transport Details</h2>
              {([
                ["applicantName", "Applicant name", "text"],
                ["applicantEmail", "Applicant email", "email"],
                ["shipperName", "Shipper name", "text"],
                ["consigneeName", "Consignee name", "text"],
                ["origin", "Origin", "text"],
                ["destination", "Destination", "text"],
                ["transportId", "Transport ID", "text"],
                ["departureDate", "Departure date", "date"]
              ] as [keyof FormState, string, string][]).map(([field, label, type]) => (
                <label key={field}>{label}<input required type={type} value={form[field]} onChange={(event) => updateForm(field, event.target.value)} /></label>
              ))}
              <label>Transport mode
                <select value={form.transportMode} onChange={(event) => updateForm("transportMode", event.target.value)}>
                  <option>Land Transport</option><option>Sea Transport</option><option>Air Transport</option>
                </select>
              </label>
              <h2 className="span-two">Commodity Details</h2>
              {([
                ["commonName", "Commodity common name", "text"],
                ["scientificName", "Scientific name", "text"],
                ["quantity", "Quantity", "number"],
                ["unit", "Unit", "text"]
              ] as [keyof FormState, string, string][]).map(([field, label, type]) => (
                <label key={field}>{label}<input required type={type} min={type === "number" ? "0.01" : undefined} step={type === "number" ? "0.01" : undefined} value={form[field]} onChange={(event) => updateForm(field, event.target.value)} /></label>
              ))}
              <button className="submit-button" type="submit" disabled={submitting}>{submitting ? "Submitting..." : "Submit Application"}</button>
            </form>
          </section>
        )}

        {active === "applications" && (
          <section className="content">
            <div className="panel">
              <div className="panel-heading"><h2>All Applications</h2><button onClick={() => void loadApplications()}>Refresh</button></div>
              {loadingApps ? <p className="loading">Loading applications...</p> : <ApplicationTable applications={applications} commodityText={commodityText} />}
            </div>
          </section>
        )}

        {active === "species" && (
          <section className="content">
            <div className="panel">
              <form className="search-form" onSubmit={(event) => { event.preventDefault(); void loadSpecies(speciesSearch); }}>
                <input aria-label="Search species" value={speciesSearch} onChange={(event) => setSpeciesSearch(event.target.value)} placeholder="Search common or scientific name" />
                <button type="submit">Search</button>
              </form>
              {loadingSpecies ? <p className="loading">Loading species...</p> : (
                <div className="species-grid">
                  {species.map((item) => (
                    <article key={item.id}>
                      <span>{item.category}</span><h3>{item.commonName}</h3><em>{item.scientificName}</em><p>{item.description}</p>
                    </article>
                  ))}
                  {species.length === 0 && <p>No matching species found.</p>}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function ApplicationTable({ applications, commodityText }: { applications: Application[]; commodityText: (item: Application) => string }) {
  if (applications.length === 0) return <p className="empty">No applications submitted yet.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Reference no.</th><th>Applicant</th><th>Destination</th><th>Commodity</th><th>Date submitted</th><th>Status</th></tr></thead>
        <tbody>
          {applications.map((item) => (
            <tr key={item.id}>
              <td><strong>{item.referenceNumber}</strong></td><td>{item.applicantName}</td><td>{item.destination}</td>
              <td>{commodityText(item)}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td>
              <td><span className="status">{item.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


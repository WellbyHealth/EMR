"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { date, money } from "@/lib/format";
import { addBusinessDays, billedOf, DOCS, negEnd, paidOf, recommend, stageOf, timeline, type Dispute } from "@/lib/idr";
import { EmptyState, PageHead } from "@/components/ui";

/** The printable package for one dispute: the open negotiation notice, the offer by line, rate evidence, the complexity draft and an exhibit index. */
export default function IdrPackage() {
  const { data } = useStore();
  const id = useQuery("d");
  const d = data.idr?.disputes.find((x) => x.id === id);
  if (!d) {
    return (
      <div className="page stack s16">
        <PageHead title="Dispute package" />
        <div className="card"><EmptyState icon="flag" title="Pick a dispute first" hint="Open a dispute from the IDR list and choose Package to build its notice and evidence." action={<Link className="btn ink" href="/idr">Go to IDR</Link>} /></div>
      </div>
    );
  }
  return <Pack d={d} />;
}

function Pack({ d }: { d: Dispute }) {
  const { data } = useStore();
  const fees = data.idr!.fees;
  const rec = recommend(d, fees);
  const surgeon = data.providers.find((p) => p.id === d.surgeonId)?.name;
  const s = stageOf(d);
  const notice = s === "candidate" || s === "negotiation";
  const today = new Date().toISOString();
  const noticeBy = addBusinessDays(d.eobAt, 30);
  const codes = [...new Set(d.items.filter((i) => i.mod !== "80" && i.mod !== "SG").map((i) => i.cpt))];
  const bench = codes.map((c) => fees.find((f) => f.cpt === c)).filter((f): f is NonNullable<typeof f> => !!f);
  const missing = DOCS.filter((x) => !d.docs[x.k] && (x.k === "notice" || x.k === "response" ? !!d.negStartedAt : true));
  const d0 = (s?: string) => (s ? date(s, { month: "long", day: "numeric", year: "numeric" }) : "");

  return (
    <div className="page idr-pack">
      <div className="row sb wrap noprint" style={{ gap: 10, marginBottom: 14 }}>
        <Link href={`/idr?d=${d.id}`} className="btn sm ghost">Back to the dispute</Link>
        <div className="row" style={{ gap: 8 }}>
          <span className="tiny muted">Sample data. Review every page before it goes to a plan or the portal.</span>
          <button className="btn sm cta" onClick={() => window.print()}>Print or save as PDF</button>
        </div>
      </div>
      {missing.length > 0 && (
        <div className="card noprint" style={{ marginBottom: 14, background: "var(--bad2)" }}>
          <div className="b small">{missing.length} item{missing.length === 1 ? " is" : "s are"} still missing from this package</div>
          <div className="tiny">{missing.map((m) => m.label).join(", ")}. Add {missing.length === 1 ? "it" : "them"} from the dispute before filing.</div>
        </div>
      )}

      <article className="doc">
        <header className="doc-h">
          <div>
            <div className="tiny muted">{data.practice}</div>
            <h1>{notice ? "Open negotiation notice" : "IDR offer and supporting evidence"}</h1>
            <div className="small muted">{d.ref ? `Dispute ${d.ref} · ` : ""}{d.patientName} · Date of service {d0(d.dos)}</div>
          </div>
          <div className="small right">Prepared {d0(today)}<div className="tiny muted">{d.items.length} line{d.items.length === 1 ? "" : "s"}, each its own item</div></div>
        </header>

        <section>
          <h2>{notice ? "To the plan" : "Summary"}</h2>
          {notice ? (
            <p>
              {data.practice} is starting open negotiation under the No Surprises Act for the out-of-network items below, which {d.payer} paid on {d0(d.eobAt)} under {d.plan}.
              This notice is sent within 30 business days of that payment (by {d0(noticeBy)}). We ask that the plan reply within the 30 business day negotiation period.
              If we can&apos;t agree, either party may start federal IDR in the 4 business days after the period ends{d.negStartedAt ? `, which is ${d0(negEnd(d))}` : ""}.
            </p>
          ) : (
            <p>
              {d.payer} paid {money(paidOf(d))} on {money(billedOf(d))} billed for {d.procedure.toLowerCase()} on {d0(d.dos)}. Open negotiation {d.response?.amount ? `ended with a counteroffer of ${money(d.response.amount)}` : "ended without an offer above the first payment"}.
              {` `}{data.practice} offers {money(rec.total)} across {d.items.length} line{d.items.length === 1 ? "" : "s"}, set out below with the evidence for each.
            </p>
          )}
          <dl className="doc-kv">
            <dt>Patient</dt><dd>{d.patientName}</dd>
            <dt>Plan</dt><dd>{d.plan}</dd>
            <dt>Surgeon</dt><dd>{surgeon ?? "Not recorded"}</dd>
            <dt>Facility</dt><dd>{d.facility || "Not recorded"}</dd>
            <dt>First payment</dt><dd>{d0(d.eobAt)}</dd>
            <dt>Route</dt><dd>{d.route === "federal" ? "Federal IDR" : `${d.state} state process`}</dd>
          </dl>
        </section>

        <section>
          <h2>Offer by line</h2>
          <table className="t dense">
            <thead><tr><th>Service code</th><th>Description</th><th className="right">Billed</th><th className="right">Initial payment</th><th className="right">Our offer</th></tr></thead>
            <tbody>
              {rec.lines.map((l) => (
                <tr key={l.lineId}><td className="mono">{l.cpt}{l.mod ? `-${l.mod}` : ""}</td><td>{l.desc}</td><td className="right">{money(l.billed)}</td><td className="right">{money(l.paid)}</td><td className="right b">{money(l.offer)}</td></tr>
              ))}
              <tr><td className="b" colSpan={2}>Total</td><td className="right b">{money(billedOf(d))}</td><td className="right b">{money(paidOf(d))}</td><td className="right b">{money(rec.total)}</td></tr>
            </tbody>
          </table>
          <p className="tiny muted">The initial payment is the amount on the EOB, which the plan reports as its qualifying payment amount. Our offer is the billed charge, capped at the area 80th percentile where a benchmark applies. Assistant and facility lines ask for their charge.</p>
        </section>

        {bench.length > 0 && (
          <section>
            <h2>Rate evidence</h2>
            <table className="t dense">
              <thead><tr><th>Code</th><th className="right">Our charge</th><th className="right">Area median</th><th className="right">Area 80th percentile</th><th className="right">Initial payment</th></tr></thead>
              <tbody>
                {bench.map((f) => {
                  const paid = d.items.filter((i) => i.cpt === f.cpt && i.mod !== "80" && i.mod !== "SG").reduce((a, i) => a + i.paid, 0);
                  return <tr key={f.cpt}><td className="mono">{f.cpt}</td><td className="right">{money(f.charge)}</td><td className="right">{money(f.p50)}</td><td className="right">{money(f.p80)}</td><td className="right">{money(paid)}</td></tr>;
                })}
              </tbody>
            </table>
            <p className="tiny muted">Benchmarks are sample figures in this demo. In use, they come from the practice&apos;s licensed charge data and its own payment history with {d.payer}.</p>
          </section>
        )}

        {!notice && (
          <section>
            <h2>Why this case was harder</h2>
            {d.docs.circumstances ? (
              <p>
                {surgeon ? `${surgeon} performed` : "The surgeon performed"} {d.procedure.toLowerCase()} at {d.facility || "the facility"}, billed as {d.items.length} separate service code{d.items.length === 1 ? "" : "s"}.
                The signed operative report in the exhibits documents the work behind each code. The surgeon&apos;s summary of training, experience, patient acuity and case complexity is attached as signed.
              </p>
            ) : (
              <p className="b">Not drafted yet. Use Draft from op note in the dispute so the surgeon can review and sign it.</p>
            )}
          </section>
        )}

        <section>
          <h2>Dates</h2>
          <table className="t dense">
            <tbody>
              {timeline(d).filter((t) => t.done || t.due).map((t, i) => (
                <tr key={i}><td>{t.label}</td><td className="right nowrap">{t.at ? d0(t.at) : t.due ? `Due ${d0(t.due)}` : ""}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>Exhibits</h2>
          <ol className="doc-ex">
            {DOCS.filter((x) => (x.k === "notice" || x.k === "response" ? !!d.negStartedAt : true)).map((x, i) => (
              <li key={x.k}><span>Exhibit {String.fromCharCode(65 + i)}. {x.label}</span><span className={d.docs[x.k] ? "muted" : "b down"}>{d.docs[x.k] ? "Attached" : "Missing"}</span></li>
            ))}
          </ol>
        </section>

        <footer className="tiny muted">
          {data.practice} · {s === "candidate" ? "Prepared for open negotiation" : d.filedAt ? `Filed ${d0(d.filedAt)}` : "Prepared for filing"} · Generated by Arrow
        </footer>
      </article>
    </div>
  );
}

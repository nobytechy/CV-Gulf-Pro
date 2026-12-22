import { useState } from "react";
import { SiteFooter, SiteHeader } from "./SiteHeader";
import { Button } from "./ui/button";

const faqs = [
  { q: "Do UAE CVs need a photo?", a: "A photo is optional. Some employers accept a headshot; many prefer none. Follow the posting. You can add or remove a photo in any template." },
  { q: "Should I include my visa status?", a: "Yes. UAE employers screen for Golden Visa, employment, residence, and whether you need sponsorship. It is a first-class field in every template." },
  { q: "Is my Emirates ID required?", a: "No. If you choose to show it, the file always prints a mask, never the full number." },
  { q: "How does the writing assistant work?", a: "Tell it the target role, sector, and a few facts. It drafts a headline, summary, skills, and bullets for you to review. It will not invent employers or metrics." },
  { q: "How current is the salary guidance?", a: "Figures are AI-generated estimates, not a verified salary survey. Confirm them with employers and current published reports." },
  { q: "Which CV templates are included?", a: "Three: Classic, Modern, and Creative. Classic is a single-column executive layout. Modern is a two-column sidebar. Creative uses an asymmetric editorial header. Each one can be English or Arabic." },
  { q: "What is included in the 49 AED once-off?", a: "Lifetime access on your account: unlimited English and Arabic PDF and Word downloads, Classic, Modern, and Creative, the writing assistant, live matched UAE jobs, and WhatsApp job alerts. There is no subscription." },
  { q: "How do I reach support?", a: "Email support@cvgulfpro.com or use the form on the Support page. We reply during UAE business hours, Sunday to Thursday, 9:00–18:00 Gulf Standard Time, usually within one business day." },
  { q: "Can I download PDF and Word before paying?", a: "You can build and preview for free. Download opens the 49 AED lifetime access window. While checkout is being finished, you can unlock files on this device to try them. That unlock is not a completed payment." },
  { q: "Is the cover letter free?", a: "Yes. Generate, edit, copy, and download a cover letter without the lifetime payment." },
  { q: "Are the job lists live?", a: "Live UAE Jobs shows roles gathered from public UAE boards when search is available. If search is not available yet, the page stays empty rather than showing made-up roles." },
  { q: "How do WhatsApp job alerts work?", a: "Lifetime members can save a UAE mobile number, target roles, and how often to hear from us. Messages are sent only after alerts are fully switched on." },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const [query, setQuery] = useState("");
  const shown = faqs.filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <section className="mx-auto max-w-3xl px-6 py-16">
        <div className="mb-12 text-center">
          <div className="mb-6 inline-flex rounded-full bg-gold-600/10 px-3 py-1 text-[13px] font-medium text-gold-700">Frequently asked</div>
          <h1 className="mb-4 font-display text-5xl leading-tight font-medium">Everything you'd ask a UAE recruiter.</h1>
          <p className="text-navy-900/60">Straight answers about Gulf hiring and how this studio fits in.</p>
          <input className="control mt-6" placeholder="Search questions" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="space-y-3">
          {shown.map((item) => {
            const index = faqs.indexOf(item);
            return (
              <div key={item.q} className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
                <Button onClick={() => setOpen(open === index ? null : index)} aria-expanded={open === index} variant="ghost" className="h-auto w-full justify-between px-6 py-5 text-start whitespace-normal">
                  <span className="font-medium">{item.q}</span>
                  <span className="text-2xl text-gold-700">{open === index ? "–" : "+"}</span>
                </Button>
                {open === index && <div className="border-t border-navy-900/5 px-6 pt-4 pb-6 text-sm leading-relaxed text-navy-900/70">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

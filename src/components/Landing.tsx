import { Link } from "react-router-dom";
import { Parallax } from "./Parallax";
import { SiteFooter, SiteHeader } from "./SiteHeader";

const showcases = [
  { id: "classic", name: "Classic", image: "/images/template-classic.png", body: "Traditional executive format. Single column, serif header, champagne-gold divider. For banking, government, oil and gas, and corporate roles." },
  { id: "modern", name: "Modern", image: "/images/template-modern.png", body: "Contemporary two-column layout with a skills and UAE-details sidebar. For technology, finance, consulting, and multinational roles." },
  { id: "creative", name: "Creative", image: "/images/template-creative.png", body: "Editorial asymmetric header in sand, gold, and navy. For marketing, design, hospitality, real estate, and media." },
];

export function Landing() {
  return (
    <div className="min-h-screen bg-sand-50 text-navy-900">
      <SiteHeader />
      <section className="relative min-h-[560px] w-full overflow-hidden bg-hero-background md:min-h-[640px]">
        <Parallax speed={0.5} className="pointer-events-none absolute inset-x-0 -top-16 h-[130%]">
          <img src="/images/dubai-hero-skyline.jpg" alt="" className="h-full w-full object-cover" />
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-navy-950/75 to-black/85" />
        <div className="relative flex min-h-[560px] flex-col items-center justify-center px-6 py-16 text-center md:min-h-[640px]">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] font-medium text-sand-50 ring-1 ring-white/20">
            <span className="size-2 rounded-full bg-gold-600" />
            Built for UAE & GCC professionals
          </div>
          <h1 className="max-w-5xl font-display text-5xl leading-[1.02] font-medium text-sand-50 drop-shadow-2xl md:text-7xl lg:text-8xl">
            <span>CV Gulf Pro</span>
            <span className="mt-3 block text-2xl text-sand-50/90 md:text-3xl">Your UAE-ready CV workspace.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-sand-50/85 md:text-xl">For school leavers, graduates, and executives. Build a CV, save it to your account, and record a one-minute introduction.</p>
          <div className="mt-10 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row">
            <Link to="/builder" className="rounded-xl bg-gold-600 px-7 py-4 text-center font-semibold text-navy-950 no-underline shadow-2xl ring-2 ring-gold-600/30 sm:min-w-56">Start building free</Link>
            <Link to="/signup" className="rounded-xl bg-white/10 px-7 py-4 text-center font-medium text-sand-50 no-underline ring-1 ring-white/25 sm:min-w-56">Create an account</Link>
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-navy-950 py-24 text-sand-50">
        <img src="/images/dubai-marina-twilight.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-navy-950/75 to-black/70" />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <h2 className="font-display text-4xl font-medium">A first job, or a relocation.</h2>
          <p className="mt-4 text-sand-50/80">The UAE guide covers visas, rents, and the first weeks. Save the CV on your account when you are ready to send it.</p>
          <Link to="/uae-guide" className="mt-8 inline-flex rounded-xl bg-gold-600 px-6 py-3 font-semibold text-navy-950 no-underline">Open the UAE guide</Link>
        </div>
      </section>

      <section className="border-b border-navy-900/5 py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <div className="mb-8 inline-flex items-center gap-2 rounded-full bg-gold-600/10 px-3 py-1 text-[13px] font-medium text-gold-700">UAE-focused recruitment templates</div>
            <h2 className="mb-8 font-display text-4xl leading-[1.05] font-medium lg:text-6xl">The standard for <span className="italic">professional</span> growth in the Gulf.</h2>
            <p className="mb-10 max-w-[48ch] text-lg leading-relaxed text-navy-900/70">Precision-engineered templates for the UAE market. Built with native support for Emirates ID, visa status, and regional recruitment standards.</p>
            <div className="flex flex-wrap gap-4">
              <Link to="/builder" className="rounded-lg bg-gold-600 py-3 pr-5 pl-4 font-medium text-navy-950 no-underline ring-2 ring-gold-600/20">Start Your Builder</Link>
              <a href="#templates" className="rounded-lg bg-sand-100 px-6 py-3 font-medium text-navy-900 no-underline ring-1 ring-black/5">View Gallery</a>
            </div>
          </div>
          <div className="relative">
            <div className="rounded-2xl bg-navy-950 p-4 shadow-2xl ring-1 ring-black/20">
              <div className="flex aspect-[3/4] overflow-hidden rounded-lg bg-white shadow-inner">
                <div className="flex w-1/3 shrink-0 flex-col gap-6 border-r border-navy-900/5 bg-sand-50 p-3 sm:p-6">
                  <div className="grid aspect-square w-full place-items-center rounded-xl bg-sand-200"><span className="text-[8px] font-medium text-navy-900/40 uppercase">Photo</span></div>
                  <MiniField label="Visa Status" value="Golden Visa Holder" />
                  <MiniField label="Nationality" value="Lebanese" />
                </div>
                <div className="min-w-0 flex-1 p-4 sm:p-8">
                  <div className="mb-2 h-6 w-full max-w-48 rounded-sm bg-navy-900/10" />
                  <div className="mb-8 h-3 w-full max-w-32 rounded-sm bg-gold-600/20" />
                  <div className="space-y-2"><div className="h-2 w-full rounded-full bg-navy-900/5" /><div className="h-2 w-full rounded-full bg-navy-900/5" /><div className="h-2 w-4/5 rounded-full bg-navy-900/5" /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-20 text-center">
            <h2 className="mb-4 font-display text-4xl font-medium">Designed for Dubai & Beyond</h2>
            <p className="mx-auto max-w-[56ch] text-navy-900/60">Recruiters in the Gulf expect specific details. Choose the regional details relevant to your application — and our free cover letter writer matches your CV to any Gulf job posting.</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            <FeatureCard title="Visa Intelligence" body="Format Golden Visa, employment, or residence status so UAE employers can see availability immediately." />
            <FeatureCard title="Emirates ID Ready" body="An optional identity field that stays masked on the file. Share the full number only through a trusted employer." />
            <FeatureCard title="Free cover letters" body="Generate a UAE-formal cover letter from your CV. Edit it live, then copy or download PDF and Word at no charge." />
          </div>
          <div className="mt-12 text-center">
            <Link to="/cover-letter" className="inline-flex rounded-xl bg-navy-900 px-6 py-3.5 text-sm font-semibold text-sand-50 no-underline">Try the free cover letter</Link>
          </div>
        </div>
      </section>

      <section className="bg-sand-50 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 text-center">
            <h2 className="font-display text-4xl font-medium">Members, in their own words</h2>
            <p className="mx-auto mt-3 max-w-2xl text-navy-900/60">Four seats around the Gulf. The same studio.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {[
              { quote: "The DIFC file finally listed my visa and notice the way the bank asked for them. I sent the PDF the same afternoon.", name: "Hessa", role: "Finance manager, Dubai" },
              { quote: "I started as an English teacher. The education sector and the salary band told me what to ask for before the interview.", name: "Omar", role: "Teacher, Dubai" },
              { quote: "Abu Dhabi engineering interviews wanted a clean single column. Classic did that without stripping the licence or the notice.", name: "Fatima", role: "Engineer, Abu Dhabi" },
              { quote: "Hospitality hiring here still wants a photo and a short letter. I had both, and the resignation letter when I moved hotels.", name: "Yousef", role: "Guest relations, Dubai" },
            ].map((item) => (
              <figure key={item.name} className="flex h-full flex-col rounded-2xl bg-white p-8 text-center ring-1 ring-black/5">
                <div className="text-gold-600 tracking-[0.3em]" aria-hidden="true">★★★★★</div>
                <blockquote className="font-display mt-4 flex-1 text-xl leading-snug">“{item.quote}”</blockquote>
                <figcaption className="mt-6 text-sm"><span className="font-semibold">{item.name}</span><span className="block text-navy-900/55">{item.role}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="templates" className="bg-sand-100 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 text-center">
            <h2 className="font-display text-4xl font-medium">Classic, Modern, and Creative</h2>
            <p className="mx-auto mt-3 max-w-2xl text-navy-900/60">Three UAE layouts. The same facts, a different room. Open any preview in the builder.</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {showcases.map((item) => <TemplateCard key={item.id} {...item} />)}
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-navy-950 py-24 text-sand-50">
        <Parallax speed={0.35} className="pointer-events-none absolute inset-x-0 -top-20 h-[140%]">
          <img src="/images/dubai-difc-parallax.jpg" alt="" className="h-full w-full object-cover opacity-40" />
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-navy-950/75 to-black/70" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl font-medium lg:text-5xl">UAE industry guidance, then a lifetime file.</h2>
            <p className="mt-4 max-w-xl text-sand-50/75">Ask for in-demand skills, an illustrative AED range, and what recruiters check. Figures are guidance, not a salary survey.</p>
            <Link to="/insights" className="mt-8 inline-flex rounded-lg bg-sand-50 px-6 py-3 font-medium text-navy-900 no-underline">Open the salary guide</Link>
          </div>
          <div className="rounded-2xl bg-white/10 p-6 ring-1 ring-white/15">
            <div className="text-[10px] font-semibold tracking-widest text-gold-500 uppercase">Once-off · lifetime</div>
            <div className="font-display mt-2 text-5xl">AED 49</div>
            <p className="mt-2 text-sm text-sand-50/70">Pay once. No monthly plan.</p>
          </div>
        </div>
      </section>

      <section id="pricing" className="bg-navy-900 py-32 text-sand-50">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="mb-6 font-display text-5xl font-medium">49 AED Once-Off — Lifetime Access</h2>
          <p className="mb-10 text-lg text-sand-50/70">No subscription. One payment covers the working life of your account on this studio.</p>
          <div className="mx-auto grid max-w-xl gap-3 text-start text-sm">
            {["Unlimited English and Arabic PDF and Word CV downloads", "Classic, Modern, and Creative templates", "AI writing assistant", "Live matched UAE jobs", "WhatsApp job alerts"].map((item) => (
              <div key={item} className="rounded-xl bg-white/5 px-4 py-3 ring-1 ring-white/10">{item}</div>
            ))}
          </div>
          <Link to="/builder" className="mt-10 inline-flex rounded-xl bg-gold-600 px-10 py-4 font-medium text-navy-950 no-underline">Start building free</Link>
          <p className="mt-6 text-xs text-sand-50/40">Downloads ask for lifetime access. You can unlock files on this device while checkout is being finished.</p>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function MiniField({ label, value }: { label: string; value: string }) {
  return <div className="space-y-1"><div className="text-[10px] font-semibold tracking-wider text-gold-700 uppercase">{label}</div><div className="text-xs font-medium">{value}</div></div>;
}
function FeatureCard({ title, body }: { title: string; body: string }) {
  return <div className="h-full space-y-4 rounded-2xl bg-sand-50 p-8 ring-1 ring-black/5"><h3 className="text-lg font-medium">{title}</h3><p className="text-sm leading-relaxed text-navy-900/60">{body}</p></div>;
}
function TemplateCard({ id, name, image, body }: { id: string; name: string; image: string; body: string }) {
  return (
    <Link to={`/builder?template=${id}`} className="group flex h-full flex-col rounded-2xl bg-white p-4 text-navy-900 no-underline shadow-sm ring-1 ring-black/5">
      <img src={image} alt={`${name} CV preview`} className="aspect-[3/4] w-full rounded-xl object-cover object-top ring-1 ring-black/5" />
      <h3 className="font-display mt-4 text-2xl">{name}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-900/65">{body}</p>
    </Link>
  );
}
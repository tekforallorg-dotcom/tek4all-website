import type { Metadata } from "next";
import Link from "next/link";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";

export const metadata: Metadata = {
  title: "Safeguarding Policy",
  description: "How Tek4All keeps children and adults at risk safe, and how to report a concern.",
};

const mail = (address: string) => <a href={`mailto:${address}`}>{address}</a>;
const LEAD_PHONE = <a href="tel:+2347031064144">+234 703 106 4144</a>;
const DEPUTY_PHONE = <a href="tel:+2349055662724">+234 905 566 2724</a>;
const PRIVATE_INBOX = mail("v.mabia@tekforall.org");

export default function SafeguardingPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Safeguarding Policy"
        description="How we keep children and adults at risk safe, and how to report a concern."
      />
      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-6">
          <FadeIn>
            <div className="prose-t4a [&_h2+h3]:mt-5 [&_li+li]:mt-2 [&_strong]:text-graphite">
              {/* Approved on 13 June 2026. The date is kept here and not shown on the page. */}
              <p className="font-ui text-sm">Approved by the Board of Trustees.</p>
              <p>
                Tek4All does not tolerate harm to any child or adult at risk in our programmes. Everyone who works with us must prevent harm, and report any concern the same day.
              </p>
              <div className="my-8 rounded-[18px] border border-graphite p-5 text-graphite md:p-6">
                <p className="!mt-0 font-semibold">Worried about someone?</p>
                <p className="!mb-0 mt-2">
                  If they are in danger now, call <a href="tel:112">112</a>. Otherwise tell our Safeguarding Lead, Esther Ekpe, today on {LEAD_PHONE}, or write to our private safeguarding inbox at {PRIVATE_INBOX}.
                </p>
              </div>

              <h2>1. Who this covers</h2>
              <p>This policy protects every child and every adult at risk who takes part in a Tek4All activity, in person or online.</p>
              <ul>
                <li><strong>Child:</strong> anyone under 18.</li>
                <li><strong>Adult at risk:</strong> an adult who may be less able to protect themselves, for example because of disability, illness, age or dependence on others.</li>
                <li><strong>Harm:</strong> physical, emotional or sexual abuse, neglect, exploitation, trafficking, bullying or harassment, online or offline.</li>
              </ul>
              <p>
                It binds staff, volunteers, trainers, interns, board members, contractors and partners who work with our learners. When we work in a school, we follow the school&rsquo;s policy as well, and the stricter rule applies.
              </p>

              <h2>2. Who is responsible</h2>
              <ul>
                <li><strong>Safeguarding Lead, Esther Ekpe:</strong> receives concerns, decides next steps, contacts the authorities and keeps the records.</li>
                <li><strong>Deputy Safeguarding Lead, Vitalis Mabia:</strong> reads the private safeguarding inbox and passes each report to the Lead the same day. Acts when the Lead is away, or when a concern is about the Lead.</li>
                <li><strong>Session lead, named for each session:</strong> checks the venue, keeps the two-adult rule, takes attendance and passes on concerns.</li>
                <li><strong>Board of Trustees:</strong> approves this policy, provides training, and reviews the policy at least once a year and after any serious incident.</li>
                <li><strong>Everyone:</strong> follows this policy and reports concerns the same day.</li>
              </ul>

              <h2>3. Before anyone works with children</h2>
              <p>Nobody works with children for Tek4All until they have:</p>
              <ul>
                <li>Applied, and spoken with a member of the team.</li>
                <li>Shown proof of identity.</li>
                <li>Given two references that we have checked.</li>
                <li>Told us about any conviction or past concern involving a child or an adult at risk.</li>
                <li>Been briefed on this policy.</li>
                <li>Signed the <Link href="/volunteer-agreement">Volunteer Agreement</Link>, if they volunteer, and the <Link href="/code-of-conduct">Code of Conduct</Link>.</li>
              </ul>
              <p>Acceptance into the trainer pool does not replace these checks. New people work beside an experienced team member first.</p>

              <h2>4. Keeping sessions safe</h2>
              <h3>In person</h3>
              <ul>
                <li>Follow the two-adult rule for every activity with children. Never be alone with a child or an adult at risk.</li>
                <li>Take attendance, and know who is collecting each young child.</li>
                <li>Check the venue first: exits, toilets, power cables, access for disabled learners and the nearest clinic.</li>
                <li>Keep parent or guardian contacts and a first aid kit within reach.</li>
              </ul>
              <h3>Online</h3>
              <ul>
                <li>Use Tek4All accounts, with two adults in every session with children.</li>
                <li>Do not share personal contact details with learners, and do not message a child privately.</li>
                <li>Record a session only when parents or guardians have agreed.</li>
              </ul>
              <h3>Photos and information</h3>
              <ul>
                <li>Get written consent from a parent or guardian before photographing or recording a child. Respect a no, including from the child.</li>
                <li>Consent can be withdrawn at any time by emailing us. We then take the image down from the channels we control.</li>
                <li>Collect only the details a programme needs, and limit who can see them.</li>
              </ul>

              <h2>5. What to do if you are worried</h2>
              <p>You do not need proof to report. If you see, hear or suspect harm:</p>
              <ul>
                <li><strong>In danger now:</strong> get them safe and call <a href="tel:112">112</a>. Then tell the Safeguarding Lead at once.</li>
                <li><strong>Not in danger now:</strong> tell the Safeguarding Lead the same day.</li>
                <li><strong>Within 24 hours:</strong> write down what you saw or heard.</li>
              </ul>
              <p>
                Call the Safeguarding Lead, Esther Ekpe, on {LEAD_PHONE}, or write to our private safeguarding inbox at {PRIVATE_INBOX} with the subject &ldquo;Safeguarding&rdquo;. Keep names out of the subject line.
              </p>
              <p>
                If the concern is about the Safeguarding Lead, tell only the Deputy, Vitalis Mabia, on {DEPUTY_PHONE} or at {PRIVATE_INBOX}. If it is about the Deputy, do not use the inbox: tell the Safeguarding Lead by phone or in person.
              </p>
              <p>
                The Lead decides the next step and records why. A possible crime or serious harm goes to the police, NAPTIP or social welfare. A lower-level concern gets support, a safety plan and a follow-up date.
              </p>
              <h3>If a child or adult tells you something</h3>
              <ul>
                <li>Stay calm, listen and take it seriously.</li>
                <li>Do not promise to keep it secret. Say who you need to tell, and why.</li>
                <li>Do not ask leading questions, investigate or confront the person accused.</li>
                <li>Write down their own words, the date, the time and what you did.</li>
              </ul>

              <h2>6. Concerns about our own people</h2>
              <p>
                A concern about anyone at Tek4All is handled the same way, whatever their position. The person steps back from all contact with learners while it is looked into. This is not a finding of guilt.
              </p>
              <p>
                Nobody investigates a concern about themselves, a relative or a close friend. We do not settle possible crimes privately, and leaving Tek4All does not end the process. Nobody will be punished for an honest report.
              </p>

              <h2>7. Confidentiality and records</h2>
              <p>
                Only people who need to know are told. Records are kept separately from other files, with access limited to the Safeguarding Lead and Deputy. We share information without consent only when someone is at risk of harm or the law requires it.
              </p>
              <p>We keep records only as long as they are needed:</p>
              <ul>
                <li><strong>A concern where no harm or risk was found:</strong> 3 years after it is closed.</li>
                <li><strong>A child who was harmed or at risk:</strong> until they turn 25, or 75 if the record is about sexual abuse.</li>
                <li><strong>An adult who may be a risk to children:</strong> 10 years, or until they reach pension age, whichever is longer.</li>
              </ul>
              <p>We keep a record longer only while a legal case or official inquiry needs it. After that, it is securely destroyed.</p>

              <h2>8. Emergency and support contacts</h2>
              <ul>
                <li><strong>Someone is in danger now:</strong> <a href="tel:112">112</a>, toll free, 24 hours.</li>
                <li><strong>Trafficking, exploitation, violence or abuse:</strong> NAPTIP on <a href="tel:627">627</a> or <a href="tel:+2347030000203">0703 0000 203</a>.</li>
                <li><strong>Any concern about a Tek4All activity:</strong> {LEAD_PHONE} or {PRIVATE_INBOX}.</li>
              </ul>
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}

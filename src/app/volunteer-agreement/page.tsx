import type { Metadata } from "next";
import Link from "next/link";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";
import { SignAgreement } from "./SignAgreement";

export const metadata: Metadata = {
  title: "Volunteer Agreement",
  description: "What you can expect from Tek4All as a volunteer, and what we ask of you.",
};

// Changing this wording? Change AGREEMENT_VERSION in src/lib/volunteers.ts too.
export default function VolunteerAgreementPage() {
  return (
    <>
      <PageHero
        eyebrow="Volunteering"
        title="Volunteer Agreement"
        description="What you can expect from us, and what we ask of you."
      />
      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-6">
          <FadeIn>
            <div className="prose-t4a [&_li+li]:mt-2 [&_strong]:text-graphite">
              <p>
                Volunteering with Tek4All is a promise on both sides. This page says what you can expect from us and what we ask of you.
              </p>

              <h2>1. What this agreement is</h2>
              <p>
                You give your time freely, and either of us can end the arrangement at any time. This is not a job, and it does not promise one later. Volunteers are not paid.
              </p>

              <h2>2. What you can expect from us</h2>
              <ul>
                <li>A clear role, and a named person to go to for help.</li>
                <li>An orientation before you start, and guidance as you go.</li>
                <li>Respect, a safe place to work, and an honest answer when something goes wrong.</li>
                <li>Your costs paid back when we approved them before you spent the money, and you send us the receipts.</li>
                <li>A signed certificate and a recommendation letter when you complete your agreed role.</li>
              </ul>

              <h2>3. What we ask of you</h2>
              <ul>
                <li>Give the time we agreed together. Most roles need about 4 hours a week, and the hours are flexible.</li>
                <li>Tell us early if you cannot make a session or finish a task.</li>
                <li>Reply to messages within two days.</li>
                <li>Join the orientation, and the team meetings we agree with you.</li>
                <li>Tell us if your contact details, availability or circumstances change.</li>
              </ul>

              <h2>4. Keeping people safe</h2>
              <p>
                You agree to follow the <Link href="/safeguarding">Safeguarding Policy</Link> and the <Link href="/code-of-conduct">Code of Conduct</Link>, and to report any worry about a child or an adult at risk the same day.
              </p>
              <p>
                Signing this does not clear you to work with children. Before that, we speak with you, check your ID and two references, ask about any past concern, and brief you on the policy.
              </p>
              <p>If you are under 18, tell us before you sign. A parent or guardian must agree as well.</p>

              <h2>5. Private information and your work</h2>
              <ul>
                <li>Keep what you learn about learners, donors and partners private, including after you leave.</li>
                <li>Return or delete Tek4All files, accounts and equipment when your role ends.</li>
                <li>
                  Tek4All may use, adapt and share what you make for us, such as lessons, designs and articles. We credit you where we reasonably can, and you may show the work in your portfolio unless it includes private information.
                </li>
                <li>We use your details to manage your volunteering, as our <Link href="/privacy">Privacy Policy</Link> explains.</li>
              </ul>

              <h2>6. If something is not working</h2>
              <p>
                Talk to your named contact first, or email <a href="mailto:impact@tekforall.org">impact@tekforall.org</a>. You can stop at any time, and as much notice as you can give helps us. We may end your role too, and we will tell you why.
              </p>

              <h2>7. Your agreement</h2>
              <p className="border-l-2 border-graphite pl-5 text-graphite">
                I have read this Volunteer Agreement, the Safeguarding Policy and the Code of Conduct. I agree to follow them, and I know how to report a concern.
              </p>
            </div>
          </FadeIn>
          <SignAgreement />
        </div>
      </section>
    </>
  );
}

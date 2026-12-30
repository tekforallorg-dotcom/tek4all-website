import type { Metadata } from "next";
import Link from "next/link";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";

export const metadata: Metadata = {
  title: "Code of Conduct",
  description: "How everyone who represents Tek4All behaves: safely, honestly and with respect.",
};

const mail = (address: string) => <a href={`mailto:${address}`}>{address}</a>;

export default function CodeOfConductPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Code of Conduct"
        description="How everyone who represents Tek4All behaves: safely, honestly and with respect."
      />
      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-6">
          <FadeIn>
            <div className="prose-t4a [&_li+li]:mt-2 [&_strong]:text-graphite">
              {/* Approved on 13 June 2026. The date is kept here and not shown on the page. */}
              <p className="font-ui text-sm">Approved by the Board of Trustees.</p>
              <p>
                You agree to this code before your first session, together with the <Link href="/safeguarding">Safeguarding Policy</Link>.
              </p>

              <h2>1. Who this is for</h2>
              <p>
                This code applies to staff, volunteers, trainers, facilitators, interns, board members, contractors and partners whenever they act for Tek4All. It covers sessions, school visits, events, travel and anything online.
              </p>

              <h2>2. What we always do</h2>
              <ul>
                <li>Treat every person with dignity, whatever their age, sex, disability, religion, ethnic group, language or income.</li>
                <li>Put the safety of children and adults at risk before the lesson plan, the schedule or the photo.</li>
                <li>Work where others can see us, with at least two adults present whenever children are there.</li>
                <li>Arrive prepared and on time, and tell the session lead early if we cannot come.</li>
                <li>Teach honestly: say when we do not know, and credit other people&rsquo;s work.</li>
                <li>Look after equipment, venues and learners&rsquo; information.</li>
                <li>Report a concern the same day, even when we are not sure.</li>
              </ul>

              <h2>3. What we never do</h2>
              <ul>
                <li>Hit, shame, threaten or insult a learner, or use any physical punishment.</li>
                <li>Have any sexual or romantic contact with a child, or with an adult learner in our programme. A child is anyone under 18, and a child&rsquo;s consent is never a defence.</li>
                <li>Be alone with a child out of sight of others, give a child a lift alone, or invite a child to our home.</li>
                <li>Ask for or accept money, gifts, favours or sex in return for a place, a certificate, a device or a job.</li>
                <li>Work under the influence of alcohol or drugs, or bring them or weapons to a session.</li>
                <li>Bully, harass or discriminate against anyone.</li>
                <li>Use a programme to campaign for a political party or to pressure anyone about religion.</li>
              </ul>

              <h2>4. Phones, photos, messages and AI tools</h2>
              <ul>
                <li><strong>Photos and video:</strong> ask before photographing or recording anyone. Publish images of a child only with written consent from a parent or guardian. Send them to Tek4All, then delete them from your own phone.</li>
                <li><strong>Names and places:</strong> never publish a child&rsquo;s full name, school or home area beside their picture.</li>
                <li><strong>Messages:</strong> do not share your personal contact details with learners, or message a child privately. Use a group that includes a parent, teacher or second Tek4All adult.</li>
                <li><strong>Social media:</strong> do not send or accept friend or follow requests with learners under 18.</li>
                <li><strong>AI tools:</strong> do not put a learner&rsquo;s name, photo, voice, work or personal details into an AI tool unless Tek4All has approved it for that use. Sabitek is the only approved tool for now. Esther Ekpe approves any other tool in writing.</li>
                <li><strong>Internet use in class:</strong> stay in the room and watch the screens. Stop and report if anything harmful appears.</li>
              </ul>

              <h2>5. Money, gifts and representing Tek4All</h2>
              <ul>
                <li>Be truthful about hours, attendance, expenses and results.</li>
                <li>Tell us before a session if you, your family or your business could gain from a Tek4All decision.</li>
                <li>Never accept money from learners or their families. A small thank-you, such as a snack or a card, is fine. Do not sell to them, or recruit them for your own business.</li>
                <li>Do not speak to the press, sign anything or collect money for Tek4All unless you have been asked to in writing.</li>
                <li>Keep private information private, including after you leave.</li>
              </ul>

              <h2>6. Speaking up, and what happens if the code is broken</h2>
              <p>
                Tell the session lead or email {mail("impact@tekforall.org")} the same day. If the concern is about a child or an adult at risk, follow the <Link href="/safeguarding">Safeguarding Policy</Link> first.
              </p>
              <p>
                The Safeguarding Team receives every other conduct concern too, including one about a leader. Write to {mail("impact@tekforall.org")}.
              </p>
              <p>
                If the concern is about someone who reads that inbox, write only to the Deputy Safeguarding Lead, Vitalis Mabia, at {mail("v.mabia@tekforall.org")}. If it is about the Deputy, tell the Safeguarding Lead, Esther Ekpe, by phone or in person.
              </p>
              <p>
                Nobody will be punished for raising an honest concern, even if it turns out to be mistaken. Punishing someone for speaking up breaks this code.
              </p>
              <p>
                When a concern is raised, we may ask the person to step back from sessions while we look into it. Stepping back is not a finding of guilt. Outcomes range from a conversation or more training to ending the role, and we report possible crimes to the authorities.
              </p>

              <h2>7. Agreement</h2>
              <p>Everyone signs this code before their first session, then again once a year, with these words:</p>
              <p className="border-l-2 border-graphite pl-5 text-graphite">
                I have read and understood this Code of Conduct and the Tek4All Safeguarding Policy. I agree to follow both, and I know how to report a concern.
              </p>
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}

import { connection } from "next/server";
import { KfConsent } from "@/components/site/kit-forms-fields";
import { FlashClear } from "@/components/site/flash-clear";
import { emailProps, L } from "@/lib/input-limits";
import { mediaUrl } from "@/lib/media";
import { accountLink } from "@/lib/session";
import { assetResolver, currentYear, fmtDate, settingResolver } from "@/lib/site";
import { contactSubmit } from "@/lib/site-actions";
import { getBlog, getChrome, getCollections, getPricing } from "@/lib/site-api";
import { businessDetails } from "@/lib/site-business";
import { getSiteFlash } from "@/lib/site-flash";
import { SITE_STATS } from "@/lib/site-stats";
import { Leaf, Shade } from "./leaf";
import { LessonStory } from "./lesson-story";

export const instant = false;

const NAV = [["About", "/about"], ["Courses", "/courses"], ["Platform", "/features"], ["Stories", "/success-stories"], ["Pricing", "/pricing"], ["Contact", "/contact"]];
const SUBJECTS = [
  ["Mathematics", "Concepts, practice and tests"],
  ["Science", "Physics, chemistry and biology"],
  ["English", "Reading, grammar and writing"],
  ["Hindi", "व्याकरण एवं साहित्य"],
  ["Social Studies", "History, civics and geography"],
  ["Computer Science", "Coding and digital skills"],
  ["EVS / GK", "Environment and awareness"],
  ["Sanskrit", "Language and grammar"],
  ["Mental Maths", "Speed and reasoning"],
];
const STAGES = [["Primary", 1, 5], ["Middle", 6, 8], ["Secondary", 9, 10], ["Senior secondary", 11, 12]] as const;
const FAQS = [
  ["How does our school get started?", "Request a walkthrough below. We set up your school and its School Admin account. The admin then adds teachers, students and parents, creates classes and chooses which curricula the school uses. Teachers and parents can also sign up with your school code and join once the admin approves them."],
  ["What will our teachers use it for day to day?", "Teachers take attendance, schedule live classes, set and grade assignments, and see quiz results for each class. A class view shows which students have watched each lesson and where they are struggling."],
  ["What can parents see?", "Each parent gets their own login, linked to their child by the school. They see lessons watched, quiz scores, attendance, assignments and upcoming live classes, and can message the child's teachers. A parent with more than one child switches between them in the same account."],
  ["Are our lessons and students' files protected?", "Yes. Lesson videos are encrypted and can't be downloaded. Each viewer's name is watermarked on the video, and the Android app blocks screenshots and screen recording. Assignments, photos and other student files are private and open only through short-lived secure links."],
  ["Which devices and languages are supported?", "Any modern browser on a phone, tablet or laptop, and the Bodhira mobile app for students, teachers, parents and School Admins. The app is available in English, Hindi and Telugu."],
];
const STATS = [SITE_STATS.students, SITE_STATS.parents, SITE_STATS.subjects, SITE_STATS.schools];

const latestPosts = () => getBlog("", 1).then((b) => b.posts.slice(0, 3)).catch(() => []);
const trialDays = () => getPricing().then((p) => Math.max(0, ...p.individual.map((x) => x.trial_days))).catch(() => 0);

export default async function HomePreview() {
  await connection();
  const [asset, setting, { header_menu }, { testimonials }, posts, trial, account, year, biz, flash] = await Promise.all([
    assetResolver(), settingResolver(), getChrome(), getCollections(), latestPosts(), trialDays(), accountLink(), currentYear(), businessDetails(), getSiteFlash(),
  ]);
  const nav = header_menu.length ? header_menu.filter((i) => i.url !== "/").map((i) => [i.label, i.url]) : NAV;
  const links = nav.map(([label, url]) => <a key={url} href={url}>{label}</a>);
  const logo = <a href="/" className="logo"><img src={asset("assets/img/logo/bodhira-logo-light.png")} alt="Bodhira.ai home" width={1517} height={324} /></a>;
  const quotes = testimonials.filter((t) => t.quote).slice(0, 3);
  const errors = flash.bag ? {} : flash.errors ?? {};
  const old = flash.bag ? {} : flash.old ?? {};
  const problems = Object.values(errors).flatMap((m) => m ?? []);
  const status = flash.messages?.status;
  const tel = biz.phone.replace(/[^0-9+]/g, "");

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className="top">
        <header className="wrap">
          {logo}
          <nav aria-label="Main">{links}</nav>
          <a className="signin" href={account.href}>{account.label}</a>
          <details className="menu"><summary>Menu</summary><div>{links}<a href={account.href}>{account.label}</a></div></details>
        </header>
        <div className="hero wrap">
          <Shade className="far one" /><Shade className="far two" />
          <Shade className="fall f1" /><Shade className="fall f2" /><Shade className="fall f3" />
          <div className="say">
            <h1>Every child&rsquo;s learning begins here</h1>
            <p>Video lessons, live classes, quizzes and an AI tutor, on one platform shared by the school, the student and the parent.</p>
            <div className="acts">
              <a className="btn" href="/book-demo">Book a demo</a>
              <a className="btn line" href="/register/student">{trial > 0 ? "Start free trial" : "Get started"}</a>
            </div>
          </div>
          <div className="hang"><Leaf /></div>
        </div>
      </div>

      <main id="main">
        <section className="wrap pad">
          <div className="head rise">
            <h2>One question in class, followed all the way home</h2>
            <p>The same lesson reaches the student, the teacher and the parent, so a weak topic is caught well before the exam.</p>
          </div>
          <LessonStory />
        </section>

        <section className="classes pad">
          <div className="wrap">
            <div className="head rise">
              <h2>Every major subject, from Class 1 to Class 12</h2>
              <p>Children stay on one platform as they move up the school.</p>
            </div>
            <div className="stairs">
              {STAGES.map(([name, from, to]) => (
                <a key={name} href="/courses" style={{ flexGrow: to - from + 1 }} aria-label={`${name}, Class ${from} to ${to}: see courses`}>
                  <span className="cols">
                    {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => <i key={n} style={{ height: `${16 + n * 7}%` }}><b>{n}</b></i>)}
                  </span>
                  <span className="stage">{name === "Senior secondary" ? <>Senior<span> secondary</span></> : name}</span>
                </a>
              ))}
            </div>
            <ul className="subjects">
              {SUBJECTS.map(([name, about]) => <li key={name}><strong>{name}</strong><span lang={name === "Hindi" ? "hi" : undefined}>{about}</span></li>)}
            </ul>
          </div>
        </section>

        <section className="school">
          <div className="photo"><img src={asset("assets/img/home/subjects-student.jpg")} alt="A student in a lab coat studying a flask in the school laboratory" width={1200} height={1520} loading="lazy" /></div>
          <div className="text">
            <h2 className="rise">Built around the way your school already teaches</h2>
            <p className="rise">Lessons, quizzes, notes and reports follow your syllabus, your timetable and your teachers.</p>
            <dl>
              <div className="rise"><dt>Lessons with Ask AI</dt><dd>Short lessons by topic, with an AI tutor that answers from the lesson itself.</dd></div>
              <div className="rise"><dt>Quizzes, notes and discussions</dt><dd>Marked chapter quizzes, with notes and class discussions in the same place.</dd></div>
              <div className="rise"><dt>Teacher and parent dashboards</dt><dd>Lessons watched, quiz scores and weak topics, as they happen.</dd></div>
            </dl>
            <a className="go" href="/features">See the whole platform</a>
          </div>
        </section>

        <section className="figures" aria-label="Bodhira.ai in numbers">
          <dl className="wrap">
            {STATS.map((s) => <div key={s.noun}><dt>{s.noun}</dt><dd><span>{s.label}</span></dd></div>)}
          </dl>
        </section>

        {quotes.length > 0 && (
          <section className="wrap pad quotes" aria-label="What people say">
            {quotes.map((t) => <figure key={t.id} className="rise"><blockquote>{t.quote}</blockquote><figcaption>{t.name}<span>{[t.role, t.company].filter(Boolean).join(", ")}</span></figcaption></figure>)}
          </section>
        )}

        <section className="wrap pad faq">
          <div>
            <h2 className="rise">What schools, parents and teachers ask first</h2>
            <img className="rise" src={asset("assets/img/home/faq-students.jpg")} alt="A teacher helping a student at his desk" width={900} height={1200} loading="lazy" />
          </div>
          <div>
            {FAQS.map(([q, a], i) => <details key={q} name="faq" open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
            <a className="go" href="/faq">See all questions</a>
          </div>
        </section>

        {posts.length > 0 && (
          <section className="wrap pad posts">
            <div className="head"><h2>From the blog</h2><a className="go" href="/blog">All articles</a></div>
            <ul>
              {posts.map((p, i) => (
                <li key={p.id} className="rise"><a href={`/blog/${p.slug}`}>
                  <img src={mediaUrl(p.cover_image_url) ?? asset(`assets/img/home/blog-fallback-${i + 1}.jpg`)} alt="" width={800} height={520} loading="lazy" />
                  <h3>{p.title}</h3>{p.published_at && <time dateTime={p.published_at}>{fmtDate(p.published_at, "M d, Y")}</time>}
                </a></li>
              ))}
            </ul>
          </section>
        )}

        <section className="start" id="setup-school">
          <Shade className="far three" />
          <div className="wrap pad">
            <div>
              <h2>Set up your school on Bodhira.ai</h2>
              <p>Tell us your school name and email. We will arrange a walkthrough and help you bring your students on.</p>
              <p className="call">Or call <a href={`tel:${tel}`}>{biz.phone}</a></p>
            </div>
            <form key={JSON.stringify(old)} action={contactSubmit}>
              {status && <p className="ok" role="status">{status}<FlashClear /></p>}
              {problems.length > 0 && <p className="bad" role="alert">{problems.join(" ")}<FlashClear /></p>}
              <input type="hidden" name="subject" value="School onboarding request" />
              <label>School name<input id="name" name="name" required maxLength={L.name} autoComplete="organization" defaultValue={old.name} aria-invalid={errors.name ? true : undefined} /></label>
              <label>Email address<input {...emailProps(L.email)} id="email" name="email" required defaultValue={old.email} aria-invalid={errors.email ? true : undefined} /></label>
              <KfConsent id="home-consent" variant="dark" checked={old.consent === "1"} error={errors.consent?.[0]} purpose="We use these details only to contact you about onboarding your school. We don't add you to any mailing list." />
              <button className="btn" type="submit">Request a walkthrough</button>
            </form>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div>{logo}<p>{setting("footer.about", "A modern learning platform built around the way your school already teaches.")}</p></div>
          <nav aria-label="Footer">{links}<a href="/blog">Blog</a><a href="/faq">FAQ</a><a href="/get-app">Get the app</a><a href={account.href}>{account.label}</a></nav>
          <address><a href={`tel:${tel}`}>{biz.phone}</a><a href={`mailto:${biz.email}`}>{biz.email}</a><span>{biz.address || setting("contact.address", "Pragathi Nagar, Hyderabad")}</span><span>{setting("contact.hours", "Mon - Sat: 8:00 - 15:00")}</span></address>
          <p className="legal"><span>{setting("footer.copyright", `Copyright © ${year} Bodhira.ai. All Rights Reserved.`)}</span><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refund">Refunds</a><a href="/cookies">Cookies</a></p>
        </div>
      </footer>
    </>
  );
}

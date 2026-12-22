import { connection } from "next/server";
import { Icon, type IconName } from "@/components/site/icons";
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
import { Book } from "./book";
import { Count, RoleWatch } from "./motion";
import { SubjectBox } from "./subject-box";

export const instant = false;

const NAV = [["About", "/about"], ["Courses", "/courses"], ["Platform", "/features"], ["Success stories", "/success-stories"], ["Pricing", "/pricing"], ["Contact", "/contact"]];
const FEATURES = ["Video lessons", "Ask AI", "Chapter quizzes", "Live classes", "Attendance", "Assignments", "Parent app", "Class reports", "Badges", "Notes and discussions"];
/** Facts we can stand behind: the D&B profile, the consent forms, the video protection, the app. */
const TRUST: [IconName, string][] = [["award", "D-U-N-S® Registered company"], ["shield", "Encrypted, watermarked lesson videos"], ["check", "Consent-first forms under India’s DPDP Act"], ["smartphone", "Web and mobile app in 3 languages"]];

/** Who uses it, each with a real photo and what they do on Bodhira.ai. */
const ROLES: { who: string; title: string; photo: string; alt: string; points: string[] }[] = [
  {
    who: "Students",
    title: "Lessons they enjoy, and help the moment they are stuck",
    photo: "content-tablet",
    alt: "A smiling student with a headset learning on a laptop",
    points: ["Short video lessons by topic, matched to the syllabus", "Ask AI explains a doubt using the lesson itself", "A quiz after every chapter, and badges as they progress"],
  },
  {
    who: "Teachers",
    title: "Less paperwork, more time with the class",
    photo: "faq-students",
    alt: "A teacher helping a student with his written work",
    points: ["Attendance, live classes and assignments in one place", "Quiz results for every class, marked automatically", "See who watched each lesson and who is struggling"],
  },
  {
    who: "Parents",
    title: "A clear view of their child's day",
    photo: "how-it-works-classroom",
    alt: "A mother and her son following a lesson together on a tablet",
    points: ["Lessons watched, quiz scores and attendance", "Upcoming live classes and assignments", "Message the child's teachers directly"],
  },
  {
    who: "School leaders",
    title: "The whole school, on one dashboard",
    photo: "about-smart-classroom",
    alt: "A teacher leading a biology lesson for students in uniform",
    points: ["Add teachers, students, parents and classes", "Choose the curricula your school uses", "Run more than one branch from the same account"],
  },
];
const STAGES = [
  ["Primary", "Class 1 to 5", "setup-school", "Young students exploring a globe in the school library"],
  ["Middle", "Class 6 to 8", "why-video-lessons", "Two girls working on a lesson at their desks"],
  ["Secondary", "Class 9 and 10", "content-student", "Two students in uniform writing answers in class"],
  ["Senior secondary", "Class 11 and 12", "why-quizzes", "Senior students studying together on the school lawn"],
];
const SAFE: [IconName, string, string][] = [
  ["shield", "Videos stay yours", "Lesson videos are encrypted and can't be downloaded."],
  ["eye", "Every view is named", "Each viewer's name is watermarked on the video they watch."],
  ["smartphone", "No screen copies", "The Android app blocks screenshots and screen recording."],
  ["check", "Private student files", "Assignments and photos open only through short-lived secure links."],
];
const FAQS = [
  ["How does our school get started?", "Request a walkthrough below. We set up your school and its School Admin account. The admin then adds teachers, students and parents, creates classes and chooses which curricula the school uses. Teachers and parents can also sign up with your school code and join once the admin approves them."],
  ["What will our teachers use it for day to day?", "Teachers take attendance, schedule live classes, set and grade assignments, and see quiz results for each class. A class view shows which students have watched each lesson and where they are struggling, so teachers can step in early."],
  ["What can parents see?", "Each parent gets their own login, linked to their child by the school. They see lessons watched, quiz scores, attendance, assignments and upcoming live classes, and can message the child's teachers. A parent with more than one child switches between them in the same account."],
  ["How does Ask AI help students?", "While studying a lesson, a student can ask a question in their own words and get a short, clear explanation based on that lesson, so the answer matches what they are learning. Chapter quizzes then show what they have understood."],
  ["Which devices and languages are supported?", "Bodhira.ai works in any modern browser on a phone, tablet or laptop, and in the Bodhira mobile app for students, teachers, parents and School Admins. The app is available in English, Hindi and Telugu."],
];
const STATS = [SITE_STATS.students, SITE_STATS.parents, SITE_STATS.subjects, SITE_STATS.schools];
const WEEK = [["Mon", 82], ["Tue", 91], ["Wed", 76], ["Thu", 95], ["Fri", 88], ["Sat", 64]] as const;

const latestPosts = () => getBlog("", 1).then((b) => b.posts.slice(0, 3)).catch(() => []);
const trialDays = () => getPricing().then((p) => Math.max(0, ...p.individual.map((x) => x.trial_days))).catch(() => 0);

export default async function HomePreview() {
  await connection();
  const [asset, setting, { header_menu }, { testimonials }, posts, trial, account, year, biz, flash] = await Promise.all([
    assetResolver(), settingResolver(), getChrome(), getCollections(), latestPosts(), trialDays(), accountLink(), currentYear(), businessDetails(), getSiteFlash(),
  ]);
  const photo = (name: string) => asset(`assets/img/home/${name}.jpg`);
  const nav = header_menu.length ? header_menu.filter((i) => i.url !== "/").map((i) => [i.label, i.url]) : NAV;
  const links = nav.map(([label, url]) => <a key={url} href={url}>{label}</a>);
  const logo = (cls: string) => <a href="/" className={cls}><img src={asset("assets/img/logo/bodhira-logo-light.png")} alt="Bodhira.ai home" width={1517} height={324} /></a>;
  const quotes = testimonials.filter((t) => t.quote).slice(0, 3);
  const errors = flash.bag ? {} : flash.errors ?? {};
  const old = flash.bag ? {} : flash.old ?? {};
  const problems = Object.values(errors).flatMap((m) => m ?? []);
  const status = flash.messages?.status;
  const tel = biz.phone.replace(/[^0-9+]/g, "");
  const dnbSeal = mediaUrl(setting("dnb.seal_image")) || asset("assets/img/dnb/duns-registered.jpg");
  const dnbOn = !["0", "false"].includes(setting("dnb.enabled", "1"));

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className="progress" aria-hidden="true" />
      <header className="head">
        <div className="wrap">
          {logo("logo")}
          <nav aria-label="Main">{links}</nav>
          <a className="signin" href={account.href}>{account.label}</a>
          <a className="btn small" href="/book-demo">Book a demo</a>
          <details className="menu">
            <summary aria-label="Menu"><Icon name="menu" size={24} /></summary>
            <div>{links}<a href={account.href}>{account.label}</a><a href="/book-demo">Book a demo</a></div>
          </details>
        </div>
      </header>

      <main id="main">
        {/* First screen: the promise on the left, real photos with sample app cards on the right */}
        <section className="hero">
          <div className="wrap">
            <div className="say">
              <p className="kicker">For schools, students and parents across India</p>
              <h1>{["Every", "child’s", "learning", "begins", "here"].map((w, i) => <span key={w} style={{ "--w": i } as React.CSSProperties}>{w}</span>).flatMap((x, i) => (i ? [" ", x] : [x]))}</h1>
              <p className="lede">Video lessons, live classes, quizzes and an AI tutor that explains from the lesson. One platform for the whole school, from Class 1 to Class 12.</p>
              <div className="acts">
                <a className="btn" href="/book-demo">Book a free demo <Icon name="arrowRight" size={18} /></a>
                <a className="btn ghost" href="/register/student">{trial > 0 ? "Start free trial" : "Get started"}</a>
              </div>
              <ul className="proof">
                <li><strong>{SITE_STATS.schools.label}</strong> schools</li>
                <li><strong>{SITE_STATS.students.label}</strong> students</li>
                <li><strong>3</strong> languages in the app</li>
              </ul>
            </div>
            <Book video={setting("home.video_url") || undefined} p={{ watch: photo("content-tablet"), learn: photo("subjects-student"), practise: photo("why-video-lessons"), teach: photo("faq-students"), home: photo("how-it-works-classroom"), logo: asset("assets/img/logo/bodhira-logo-light.png") }} />
          </div>
        </section>

        <div className="trust" aria-label="Why schools trust Bodhira.ai">
          <ul className="wrap">{TRUST.map(([icon, text]) => <li key={text}><Icon name={icon} size={20} />{text}</li>)}</ul>
        </div>

        <div className="ribbon" aria-label="Platform features">
          <ul>{[...FEATURES, ...FEATURES].map((s, i) => <li key={i} aria-hidden={i >= FEATURES.length || undefined}>{s}</li>)}</ul>
        </div>

        {/* Who it is for: the photo follows the block being read */}
        <section className="roles wrap pad">
          <div className="intro up">
            <p className="kicker">One platform, everyone connected</p>
            <h2>Built for every person in your school</h2>
          </div>
          <div className="split">
            <div className="blocks">
              {ROLES.map((r, i) => (
                <article key={r.who} data-role={i} data-on={i === 0 || undefined}>
                  <img className="inline" src={photo(r.photo)} alt={r.alt} loading="lazy" width={800} height={600} />
                  <p className="who">{r.who}</p>
                  <h3>{r.title}</h3>
                  <ul>{r.points.map((p) => <li key={p}><Icon name="check" size={18} />{p}</li>)}</ul>
                </article>
              ))}
            </div>
            <div className="stage" aria-hidden="true">
              {ROLES.map((r, i) => <img key={r.who} data-shot={i} data-on={i === 0 || undefined} src={photo(r.photo)} alt="" loading="lazy" width={800} height={600} />)}
            </div>
          </div>
          <RoleWatch count={ROLES.length} />
        </section>

        {/* Every subject in one box: tilt, shake, throw */}
        <section className="subjects pad">
          <div className="wrap">
            <div className="intro center up">
              <p className="kicker">Every subject, one platform</p>
              <h2>All your subjects, in one place</h2>
              <p className="lede">{SITE_STATS.subjects.label} subjects and topics for Class 1 to 12. Tilt your phone, move your mouse or shake the box, and watch them move.</p>
            </div>
            <SubjectBox />
          </div>
        </section>

        {/* The product: a teacher's dashboard that settles flat as it scrolls in */}
        <section className="product">
          <div className="wrap pad">
            <div className="intro center up">
              <p className="kicker">See it at a glance</p>
              <h2>Everything a class needs, on one screen</h2>
              <p className="lede">Attendance, lessons, quiz results and the students who need attention, as they happen.</p>
            </div>
            <div className="screen tilt" aria-label="A sample teacher dashboard">
              <div className="chrome"><i /><i /><i /><span>app.bodhira.ai</span></div>
              <div className="app">
                <aside>
                  {logo("mini")}
                  {["Dashboard", "My classes", "Lessons", "Quizzes", "Attendance", "Live classes", "Reports"].map((x, i) => <span key={x} className={i === 0 ? "on" : undefined}>{x}</span>)}
                </aside>
                <div className="board">
                  <p className="hello">Good morning, Mrs. Rao</p>
                  <div className="kpis">
                    <div><span>Attendance today</span><strong>96%</strong><em>+2% this week</em></div>
                    <div><span>Lessons watched</span><strong>1,284</strong><em>+148 this week</em></div>
                    <div><span>Quiz average</span><strong>78%</strong><em>+5% this month</em></div>
                  </div>
                  <div className="panes">
                    <div className="pane">
                      <p>Class 7B attendance this week</p>
                      <div className="bars">{WEEK.map(([d, v]) => <div key={d}><i style={{ height: `${v}%` }} /><span>{d}</span></div>)}</div>
                    </div>
                    <div className="pane">
                      <p>Needs attention</p>
                      <ul className="watch">
                        <li><b>Kavya S.</b><span>Missed 2 lessons</span></li>
                        <li><b>Arjun M.</b><span>Quiz 4 of 10</span></li>
                        <li><b>Riya P.</b><span>Assignment due</span></li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <p className="sample center">Sample dashboard and names</p>
          </div>
        </section>

        <section className="numbers" aria-label="Bodhira.ai in numbers">
          <dl className="wrap">
            {STATS.map((s) => <div key={s.noun} className="up"><dd><Count to={s.count} suffix={s.suffix} /></dd><dt>{s.noun}</dt></div>)}
          </dl>
        </section>

        {/* Classes 1 to 12 */}
        <section className="wrap pad grades">
          <div className="intro up">
            <p className="kicker">From the first day of school to the board exams</p>
            <h2>Every major subject, Class 1 to 12</h2>
          </div>
          <ul className="cards">
            {STAGES.map(([name, classes, img, alt]) => (
              <li key={name} className="turn">
                <a href="/courses">
                  <span className="pic"><img src={photo(img)} alt={alt} loading="lazy" width={800} height={600} /></span>
                  <span className="cap"><strong>{name}</strong><span>{classes}</span><Icon name="arrowRight" size={20} /></span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* Protection */}
        <section className="safe">
          <div className="wrap pad">
            <div className="intro up">
              <p className="kicker">Safe by design</p>
              <h2>Your lessons and your students are protected</h2>
              <p className="lede">Schools trust us with their content and their children. We take both seriously.</p>
            </div>
            <ul>
              {SAFE.map(([icon, title, text]) => <li key={title} className="turn"><Icon name={icon} size={26} /><strong>{title}</strong><span>{text}</span></li>)}
            </ul>
          </div>
        </section>

        {quotes.length > 0 && (
          <section className="wrap pad quotes" aria-label="What people say">
            {quotes.map((t) => (
              <figure key={t.id} className="turn">
                <blockquote>&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption><strong>{t.name}</strong>{[t.role, t.company].filter(Boolean).join(", ")}</figcaption>
              </figure>
            ))}
          </section>
        )}

        <section className="wrap pad faq">
          <div className="intro up">
            <p className="kicker">Questions</p>
            <h2>What schools and parents ask first</h2>
            <p className="lede">Can&rsquo;t find your answer? Call us on <a href={`tel:${tel}`}>{biz.phone}</a>.</p>
            <a className="more" href="/faq">See all questions <Icon name="arrowRight" size={16} /></a>
          </div>
          <div className="list">
            {FAQS.map(([q, a], i) => (
              <details key={q} name="faq" open={i === 0} className="turn">
                <summary>{q}<Icon name="chevronDown" size={22} /></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        {posts.length > 0 && (
          <section className="wrap pad posts">
            <div className="intro row"><h2>From our blog</h2><a className="more" href="/blog">All articles <Icon name="arrowRight" size={16} /></a></div>
            <ul>
              {posts.map((p, i) => (
                <li key={p.id} className="turn"><a href={`/blog/${p.slug}`}>
                  <img src={mediaUrl(p.cover_image_url) ?? asset(`assets/img/home/blog-fallback-${i + 1}.jpg`)} alt="" width={800} height={520} loading="lazy" />
                  {p.published_at && <time dateTime={p.published_at}>{fmtDate(p.published_at, "M d, Y")}</time>}
                  <h3>{p.title}</h3>
                </a></li>
              ))}
            </ul>
          </section>
        )}

        {/* Request a walkthrough, over the school photo */}
        <section className="start" id="setup-school">
          <img className="bg" src={photo("cta-school-campus")} alt="" loading="lazy" width={1000} height={700} />
          <div className="wrap">
            <div className="pitch">
              <h2>Bring Bodhira.ai to your school</h2>
              <p>Tell us your school name and email. We will arrange a walkthrough and help you bring your teachers, students and parents on.</p>
              <ul>{["A free walkthrough for your team", "We set up your school for you", "Help in English, Hindi and Telugu"].map((x) => <li key={x}><Icon name="check" size={18} />{x}</li>)}</ul>
            </div>
            <form key={JSON.stringify(old)} action={contactSubmit}>
              <h3>Request a walkthrough</h3>
              {status && <p className="ok" role="status">{status}<FlashClear /></p>}
              {problems.length > 0 && <p className="bad" role="alert">{problems.join(" ")}<FlashClear /></p>}
              <input type="hidden" name="subject" value="School onboarding request" />
              <label>School name<input id="name" name="name" placeholder="e.g. Sunrise Public School" required maxLength={L.name} autoComplete="organization" defaultValue={old.name} aria-invalid={errors.name ? true : undefined} /></label>
              <label>Email address<input {...emailProps(L.email)} id="email" name="email" placeholder="you@school.edu.in" required defaultValue={old.email} aria-invalid={errors.email ? true : undefined} /></label>
              <KfConsent id="home-consent" variant="light" checked={old.consent === "1"} error={errors.consent?.[0]} purpose="We use these details only to contact you about onboarding your school. We don't add you to any mailing list." />
              <button className="btn" type="submit">Request a walkthrough <Icon name="arrowRight" size={18} /></button>
            </form>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div className="about">
            {logo("logo")}
            <p>{setting("footer.about", "A modern learning platform built around the way your school already teaches.")}</p>
            {dnbOn && dnbSeal && <a className="dnb" href={setting("dnb.profile_url", "https://dunsregistered.dnb.com/DunsRegisteredProfileAnywhere.aspx?Key1=3208746&PaArea=Email")} target="_blank" rel="noopener"><img src={dnbSeal} alt="Dun & Bradstreet D-U-N-S® Registered seal" loading="lazy" /></a>}
          </div>
          <div><h4>Company</h4>{links}</div>
          <div><h4>Explore</h4><a href="/blog">Blog</a><a href="/faq">FAQ</a><a href="/pricing">Plans and pricing</a><a href="/get-app">Get the app</a><a href={account.href}>{account.label}</a></div>
          <address><h4>Contact</h4><a href={`tel:${tel}`}>{biz.phone}</a><a href={`mailto:${biz.email}`}>{biz.email}</a><span>{biz.address || setting("contact.address", "Pragathi Nagar, Hyderabad")}</span><span>{setting("contact.hours", "Mon - Sat: 8:00 - 15:00")}</span></address>
        </div>
        <div className="wrap legal">
          <span>{setting("footer.copyright", `Copyright © ${year} Bodhira.ai. All Rights Reserved.`)}</span>
          <span><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refund">Refunds</a><a href="/cookies">Cookies</a></span>
        </div>
      </footer>
    </>
  );
}

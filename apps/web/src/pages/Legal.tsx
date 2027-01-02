import { useEffect, useRef, type ReactNode } from 'react';
import { Glyph, type IconName } from '../components/Icons';
import { BackButton, PageTitle } from '../components/ui';
import { longDate } from '../lib/dates';
import { t } from '../lib/i18n';

const UPDATED = '2026-12-31';

interface Part {
  title: string;
  body: ReactNode;
}

/** A long text for reading: a summary, numbered contents to jump from, then short sections. */
function LegalPage({
  title,
  intro,
  summary,
  parts,
}: {
  title: string;
  intro: string;
  summary?: readonly { icon: IconName; title: string; text: string }[];
  parts: Part[];
}) {
  const sections = useRef<(HTMLElement | null)[]>([]);
  // Opened in a tab of its own, so the tab carries the page's name.
  useEffect(() => {
    const before = document.title;
    document.title = `${title} · EatHealthee`;
    return () => {
      document.title = before;
    };
  }, [title]);
  return (
    <main className="paper isolate mx-auto max-w-2xl px-4 pt-2 pb-20 sm:px-6 lg:max-w-5xl lg:px-8 lg:pt-6">
      <PageTitle back={<BackButton fallback="/me" />}>{title}</PageTitle>
      <header className="mt-6 lg:mt-2">
        <p className="text-[1.1875rem] leading-snug">{intro}</p>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {t('Last updated:')} {longDate(UPDATED)}
        </p>
      </header>
      {summary && (
        <section aria-labelledby="glance" className="mt-8 rounded-2xl bg-mint p-4 lg:p-5">
          <h2 id="glance" className="text-[1.1875rem] font-semibold">
            {t('Privacy at a glance')}
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summary.map((s) => (
              <li key={s.title} className="flex gap-3">
                <Glyph
                  name={s.icon}
                  className="mt-0.5 size-5.5 shrink-0 text-emerald-strong dark:text-emerald"
                />
                <span>
                  <span className="block font-semibold">{s.title}</span>
                  <span className="block text-sm text-slate-600 dark:text-slate-300">{s.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="lg:mt-8 lg:grid lg:grid-cols-12 lg:gap-x-5">
        <nav
          aria-labelledby="contents"
          className="mt-8 lg:sticky lg:top-16 lg:order-last lg:col-span-5 lg:mt-0 lg:self-start"
        >
          <h2 id="contents" className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {t('On this page')}
          </h2>
          <ol className="mt-1 sm:columns-2 lg:columns-1">
            {parts.map((p, i) => (
              <li key={p.title}>
                <button
                  type="button"
                  className="press flex min-h-11 w-full items-center gap-3 text-left text-emerald-strong hover:opacity-70 dark:text-emerald"
                  onClick={() => {
                    sections.current[i]?.scrollIntoView();
                    sections.current[i]?.focus({ preventScroll: true });
                  }}
                >
                  <span className="w-5 text-right text-slate-500 tabular-nums dark:text-slate-400">
                    {i + 1}
                  </span>
                  {p.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className="lg:col-span-7">
          {parts.map((p, i) => (
            <section
              key={p.title}
              ref={(el) => {
                sections.current[i] = el;
              }}
              tabIndex={-1}
              aria-labelledby={`part-${i + 1}`}
              className="mt-8 scroll-mt-16 space-y-3 border-t border-slate-200 pt-8 lg:first:mt-0 lg:first:border-0 lg:first:pt-0 leading-relaxed focus:outline-none dark:border-white/15 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5"
            >
              <h2 id={`part-${i + 1}`} className="text-[1.375rem] leading-tight font-semibold">
                {i + 1}. {p.title}
              </h2>
              {p.body}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export function Privacy() {
  return (
    <LegalPage
      title={t('Privacy policy')}
      intro={t('How EatHealthee handles your data, in plain words.')}
      summary={
        [
          {
            icon: 'person',
            title: t('Your account'),
            text: t('Your email and password log you in. Your name is optional.'),
          },
          {
            icon: 'fork',
            title: t('Your nutrition data'),
            text: t('Used to work out your targets and show your progress. Never sold.'),
          },
          {
            icon: 'camera',
            title: t('Food photos'),
            text: t(
              'Analysed by Google Gemini, or Cloudflare as a backup. Not kept on our server.',
            ),
          },
          {
            icon: 'shield',
            title: t('Security'),
            text: t('Encrypted in transit. Only your account can open your records.'),
          },
        ] as const
      }
      parts={[
        {
          title: t('Information we collect'),
          body: (
            <>
              <ul>
                <li>
                  {t(
                    'Account: your email, a scrambled form of your password that nobody can read, and your name if you give one. If you log in with Google, we receive your name and email from Google.',
                  )}
                </li>
                <li>
                  {t(
                    'Profile: sex, date of birth, height, weight, goal, target weight, pace and activity level, plus a waist size and a profile picture if you add them.',
                  )}
                </li>
                <li>
                  {t(
                    'Health answers: pregnancy or breastfeeding, eating disorders and kidney disease.',
                  )}
                </li>
                <li>
                  {t('Logs: the food you record, its amounts and nutrients, and your weigh-ins.')}
                </li>
                <li>{t('Use of AI photos: how many photos your account analyses in a day.')}</li>
              </ul>
              <p>
                {t(
                  'Our providers may also note technical details, such as your IP address and browser, to keep the service secure.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('How we use it'),
          body: (
            <>
              <ul>
                <li>{t('To work out your calorie, nutrient and water targets.')}</li>
                <li>{t('To show your logs, progress and tips.')}</li>
                <li>{t('To save your data and sync it between your devices.')}</li>
                <li>{t('To keep the service safe and share the free photo quota fairly.')}</li>
              </ul>
              <p>
                {t(
                  "We do not sell your data or show advertising. Health details are sensitive personal data under Malaysia's Personal Data Protection Act 2010 (PDPA), so we use them only with your explicit consent.",
                )}
              </p>
            </>
          ),
        },
        {
          title: t('AI photo analysis'),
          body: (
            <>
              <p>
                {t(
                  'Nothing is sent until you take or choose a photo and agree. The photo is made smaller on your device, which also removes its location, and passes through our server to Google Gemini, or to Cloudflare Workers AI as a backup, together with any note you type.',
                )}
              </p>
              <p>
                {t(
                  'The photo is not kept, by our server or in your food log. We save the food entries you confirm.',
                )}
              </p>
              <p>
                {t(
                  "We use Google's free service. Its terms allow Google to use uploads to improve its products, and people at Google may review them. Please keep faces and personal details out of the photo.",
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Who we share it with'),
          body: (
            <>
              <p>{t('Only the companies that run the service for us:')}</p>
              <ul>
                <li>{t('Supabase: login and database.')}</li>
                <li>{t('Google Gemini: photo analysis, and Google login if you choose it.')}</li>
                <li>
                  {t(
                    'Cloudflare: delivers this site, backup photo analysis, and Turnstile, which looks at technical details of your browser to tell people from robots.',
                  )}
                </li>
              </ul>
              <p>{t('We may also have to share data when the law requires it.')}</p>
            </>
          ),
        },
        {
          title: t('Storage and security'),
          body: (
            <>
              <p>
                {t(
                  'With an account, your data is kept in our database in Singapore and in a copy on your device, so the app works offline. It travels over an encrypted connection, and access rules let each account read and change only its own records.',
                )}
              </p>
              <p>
                {t(
                  'Without an account, your data stays in this browser. Clearing the browser or changing devices removes it.',
                )}
              </p>
              <p>
                {t('No system is perfectly secure, so please use a password you use nowhere else.')}
              </p>
            </>
          ),
        },
        {
          title: t('Transfers outside Malaysia'),
          body: (
            <>
              <p>
                {t(
                  'Your account data is stored in Singapore. Google and Cloudflare may process data in other countries. By using an account or AI photos you agree to these transfers.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('How long we keep it'),
          body: (
            <>
              <p>
                {t(
                  'We keep your data while you have an account. When you delete your logs or your account, they are removed from our database straight away and cannot be recovered.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Your rights'),
          body: (
            <>
              <ul>
                <li>{t('See and correct your data on the Me page.')}</li>
                <li>{t('Download a report of your logs under Me > Privacy & data.')}</li>
                <li>{t('Delete your logs or your whole account under Me > Privacy & data.')}</li>
                <li>{t('Withdraw your consent at any time by deleting your account.')}</li>
              </ul>
            </>
          ),
        },
        {
          title: t('Cookies and browser storage'),
          body: (
            <>
              <p>
                {t(
                  "We use no advertising or tracking cookies. The app uses your browser's storage to keep you logged in and to remember your data, language and appearance. Cloudflare may set cookies that are needed for security.",
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Age'),
          body: (
            <>
              <p>
                {t(
                  'EatHealthee is only for people aged 18 or over. We do not knowingly collect data from anyone younger.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Changes to this policy'),
          body: (
            <>
              <p>
                {t(
                  'We change the date at the top whenever this policy changes, and tell you in the app if the change is important.',
                )}
              </p>
            </>
          ),
        },
      ]}
    />
  );
}

export function Terms() {
  return (
    <LegalPage
      title={t('Terms of Service')}
      intro={t('The rules for using EatHealthee, in plain words.')}
      parts={[
        {
          title: t('Accepting these terms'),
          body: (
            <>
              <p>
                {t(
                  'By creating an account or using EatHealthee you agree to these terms and to the Privacy Policy. If you do not agree, please do not use the service.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Who can use it'),
          body: (
            <>
              <p>{t('You must be 18 or older.')}</p>
            </>
          ),
        },
        {
          title: t('Your account'),
          body: (
            <>
              <p>
                {t(
                  'Give a correct email, keep your password to yourself, and change it if you think someone else knows it. You are responsible for what is done with your account, unless it was used without your permission through no fault of yours.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('The service'),
          body: (
            <>
              <p>
                {t(
                  'EatHealthee helps you log food and weight and gives estimated calorie, nutrient and water targets. It is free. AI photo analysis has a daily limit.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('AI results are estimates'),
          body: (
            <>
              <p>
                {t(
                  'AI can mistake a food, its amount or its calories, and can miss ingredients. Check every result before you save it. Never rely on it to find allergens.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Not medical advice'),
          body: (
            <>
              <p>
                {t(
                  'EatHealthee is not a medical device and does not diagnose or treat anything. Talk to a doctor or dietitian before you change your diet if you are pregnant or breastfeeding, have a medical condition, take medicine that affects weight or blood sugar, or have had an eating disorder.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Fair use'),
          body: (
            <>
              <p>{t('Please do not:')}</p>
              <ul>
                <li>{t('break the law or harm other people with the service;')}</li>
                <li>
                  {t('try to get into other accounts, or get around limits or security checks;')}
                </li>
                <li>{t('use robots to create accounts or send photos in bulk;')}</li>
                <li>{t('upload photos you have no right to use.')}</li>
              </ul>
            </>
          ),
        },
        {
          title: t('Our content'),
          body: (
            <>
              <p>
                {t(
                  "The app's design, name, logo and code belong to EatHealthee. Food data belongs to its sources, listed under Data sources. You may use the app for yourself, but not copy or resell it.",
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Your content'),
          body: (
            <>
              <p>
                {t(
                  'Your logs and photos remain yours. You let us process them only to run the service for you, as the Privacy Policy explains.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Availability'),
          body: (
            <>
              <p>
                {t(
                  'We try to keep the service running and your data safe, but it may be interrupted, changed or ended. If we plan to end it, we will tell you in the app first where we can, so you can download your data.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Ending your use'),
          body: (
            <>
              <p>
                {t(
                  'You can stop at any time and delete your account under Me > Privacy & data. We may limit or close an account that breaks these terms.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Our responsibility'),
          body: (
            <>
              <p>
                {t(
                  'The targets are estimates, and we do not promise a particular result. As far as the law allows, we are not responsible for losses that come from relying on an estimate without checking it, or from interruptions we could not reasonably prevent.',
                )}
              </p>
              <p>
                {t(
                  'Nothing here takes away rights you have under the Consumer Protection Act 1999 or other laws, or limits responsibility that the law does not allow us to limit.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Changes to these terms'),
          body: (
            <>
              <p>
                {t(
                  'We change the date at the top whenever these terms change, and tell you in the app if the change is important.',
                )}
              </p>
            </>
          ),
        },
        {
          title: t('Law'),
          body: (
            <>
              <p>
                {t(
                  'These terms follow the laws of Malaysia, and its courts deal with any dispute.',
                )}
              </p>
            </>
          ),
        },
      ]}
    />
  );
}

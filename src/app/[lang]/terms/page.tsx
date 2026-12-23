import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { TrailLd } from "@/components/JsonLd";
import { isLocale } from "@/lib/i18n";
import { pageMeta, termsSeo } from "@/lib/seo";

const UPDATED = { bg: "23 декември 2026 г.", en: "23 December 2026" };
const CONTACT = "ekip@vangababa.eu";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMeta(lang, "terms", termsSeo(lang)) : {};
}

export default async function Terms({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg";
  const title = bg ? "Условия за ползване" : "Terms of use";
  const method = <Link href={`/${lang}/methodology/`} className={link}>{bg ? "Методология" : "Methodology"}</Link>;
  // a file, not a page: a plain link
  const robots = <a href="/robots.txt" className={link}>robots.txt</a>;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 px-5 pt-10 sm:px-8 lg:pt-14">
      <TrailLd lang={lang} steps={[{ name: title, path: "terms" }]} />
      <header className="space-y-4">
        <h1 className="t-h1">{title}</h1>
        <P>
          {bg
            ? "babavanga е безплатен за всеки читател, без регистрация и без абонамент. Тук пише какво можете да правите с графиките, прогнозите и инструментите и какво не. С използването на сайта приемате тези условия."
            : "babavanga is free for every reader, with no registration and no subscription. This page says what you may and may not do with the charts, forecasts and tools. By using the site you accept these terms."}
        </P>
        <p className="text-sm text-ink-muted">{bg ? "Последна промяна" : "Last changed"}: {UPDATED[lang]}</p>
      </header>

      {bg ? (
        <>
          <Part title="Какво можете">
            <List>
              <li>Да разглеждате сайта и да използвате инструментите за лични и професионални цели.</li>
              <li>Да цитирате отделни числа, графики и прогнози, включително в медии, доклади и учебни материали, като посочите babavanga и сложите връзка към страницата.</li>
              <li>Да споделяте връзки и картинките с резултати, които инструментите правят.</li>
            </List>
          </Part>
          <Part title="Кое е свободно и кое е защитено">
            <P>
              Самите официални данни не са наши. Те са на институциите, посочени под всяка графика (НСИ, Евростат, ЕЦБ и БНБ), и можете да ги вземете
              направо от тях при техните условия. Отделните факти и данни не са обект на авторско право (чл. 4, т. 4 от Закона за авторското право и
              сродните му права, ЗАПСП).
            </P>
            <P>
              Наши са прогнозите, оценките, текстовете, графиките, инструментите, дизайнът и програмният код. Защитена е и базата данни на babavanga:
              събирането, проверката, съпоставянето и подреждането на данните от различните източници (глава единадесета „а“ от ЗАПСП и Директива
              96/9/ЕО). Без разрешение не може да се извлича или използва повторно цялото ѝ съдържание или съществена част от него, нито да се
              извличат системно малки части, които заедно правят същото.
            </P>
            <P>
              Кодът и данните в GitHub са публични, за да може всеки да провери как работим. Това не е разрешение да ги използвате в свой сайт, продукт или услуга.
            </P>
          </Part>
          <Part title="Какво не е разрешено без писмено съгласие">
            <List>
              <li>Автоматично или масово извличане: скриптове, ботове, програми за изтегляне на цели сайтове, огледални копия.</li>
              <li>Създаване на база данни, сайт, приложение или услуга от съдържанието на babavanga, както и показването му в рамка в друг сайт.</li>
              <li>
                Използване на съдържанието за обучение на модели с изкуствен интелект. Запазваме изрично правата си срещу извличане на текст и данни
                по чл. 4, параграф 3 от Директива (ЕС) 2019/790.
              </li>
              <li>Обхождане на сайта в нарушение на {robots}, където пише кои програми имат достъп.</li>
              <li>Заобикаляне на техническите защити, включително чрез смяна на IP адреси, прокси мрежи или представяне за браузър или за друга програма.</li>
              <li>Представяне на прогнозите ни като официална статистика или като ваши.</li>
            </List>
            <P>
              Търсачките и асистентите, на които robots.txt разрешава достъп, могат да обхождат и показват сайта. Връзка към страница, кратък цитат и
              преглед на връзка в социална мрежа или приложение за съобщения са винаги разрешени. Тези условия не ограничават правата, които законът ви дава.
            </P>
          </Part>
          <Part title="Прогнозите и инструментите не са съвет">
            <P>
              Прогнозите са статистически оценки и могат да се окажат грешни. Сметките за заплата, данъци, кредит и пенсия са ориентировъчни. Нищо тук не
              е финансов, инвестиционен, данъчен или правен съвет. Преди важно решение проверете в официалния източник или попитайте специалист.
              Как смятаме и колко точни сме били пише в {method}.
            </P>
          </Part>
          <Part title="Отговорност">
            <P>
              Стараем се данните да са верни и навременни, но ги предоставяме такива, каквито са, без гаранция. Доколкото законът позволява, не
              отговаряме за вреди от използването им или от прекъсване на сайта. babavanga не е свързан с НСИ, БНБ, ЕЦБ или Евростат и не е одобрен от тях.
            </P>
          </Part>
          <Part title="Какво пазим за вас">
            <P>
              Няма регистрация, реклами или бисквитки за проследяване от нас. Това, което въвеждате в инструментите, се смята на вашето устройство и не се
              изпраща до нас. Браузърът ви помни избрания език и тема, а въведената заплата само докато разделът е отворен. Сайтът се доставя от Cloudflare. Компанията
              обработва IP адреса ви, за да покаже страницата и да спира злоупотреби.
            </P>
          </Part>
          <Part title="При нарушение">
            <P>Можем да ограничим достъпа на програми и адреси, които нарушават условията, и запазваме правото си да търсим защита по съдебен ред, включително обезщетение.</P>
          </Part>
          <Part title="Разрешение и контакт">
            <P>Ако ви трябват данни в по-голям обем, искате разрешение или сте намерили грешка, пишете ни на <Mail />.</P>
          </Part>
          <Part title="Промени и приложимо право">
            <P>
              Условията могат да се променят. Важи версията, публикувана на тази страница. Прилага се българското право. Ако сте потребител в друга държава от ЕС,
              запазвате защитата, която нейният закон ви дава. При разлика между двата езика важи българският текст.
            </P>
          </Part>
        </>
      ) : (
        <>
          <Part title="What you may do">
            <List>
              <li>Read the site and use the tools for personal and professional purposes.</li>
              <li>Quote individual figures, charts and forecasts, including in the media, reports and teaching, if you name babavanga and link to the page.</li>
              <li>Share links and the result pictures that the tools make.</li>
            </List>
          </Part>
          <Part title="What is free and what is protected">
            <P>
              The official data are not ours. They belong to the institutions named under each chart (NSI, Eurostat, the ECB and BNB), and you can take them
              straight from there on their own terms. Individual facts and data are not covered by copyright (Article 4(4) of the Bulgarian Copyright and
              Related Rights Act).
            </P>
            <P>
              The forecasts, estimates, texts, charts, tools, design and code are ours. The babavanga database is protected too: the collecting, checking,
              matching and arranging of data from the different sources (Chapter Eleven “a” of the same Act and Directive 96/9/EC). Without permission you may
              not extract or reuse all of it or a substantial part of it, nor systematically extract small parts that add up to the same.
            </P>
            <P>The code and data on GitHub are public so that anyone can check how we work. That is not permission to use them in your own site, product or service.</P>
          </Part>
          <Part title="What is not allowed without written consent">
            <List>
              <li>Automated or bulk extraction: scripts, bots, programs that download whole sites, mirror copies.</li>
              <li>Building a database, site, app or service from babavanga’s content, or showing it in a frame on another site.</li>
              <li>
                Using the content to train artificial intelligence models. We expressly reserve our rights against text and data mining under Article 4(3) of
                Directive (EU) 2019/790.
              </li>
              <li>Crawling the site against {robots}, which says which programs have access.</li>
              <li>Getting around technical protections, including by changing IP addresses, using proxy networks, or posing as a browser or another program.</li>
              <li>Presenting our forecasts as official statistics or as your own.</li>
            </List>
            <P>
              Search engines and assistants that robots.txt lets in may crawl and show the site. A link to a page, a short quotation, and a link preview in a
              social network or messaging app are always allowed. These terms do not limit rights that the law gives you.
            </P>
          </Part>
          <Part title="Forecasts and tools are not advice">
            <P>
              The forecasts are statistical estimates and can turn out wrong. The results for pay, taxes, loans and pensions are approximate. Nothing here is
              financial, investment, tax or legal advice. Before an important decision, check the official source or ask a professional. How we calculate, and
              how accurate we have been, is set out in {method}.
            </P>
          </Part>
          <Part title="Liability">
            <P>
              We try to keep the data correct and current, but provide them as they are, without a guarantee. As far as the law allows, we are not liable for
              damage from using them or from the site being unavailable. babavanga is not affiliated with or endorsed by NSI, BNB, the ECB or Eurostat.
            </P>
          </Part>
          <Part title="What we keep about you">
            <P>
              There is no registration, no advertising, and no tracking cookies from us. What you enter in the tools is calculated on your device and is not
              sent to us. Your browser remembers the language and theme you chose, and the pay you typed only while the tab is open. The site is delivered by Cloudflare, which
              processes your IP address to show the page and stop abuse.
            </P>
          </Part>
          <Part title="If the terms are broken">
            <P>We may restrict access for programs and addresses that break these terms, and we reserve the right to go to court, including for damages.</P>
          </Part>
          <Part title="Permission and contact">
            <P>If you need data in larger volume, want permission, or have found a mistake, write to us at <Mail />.</P>
          </Part>
          <Part title="Changes and governing law">
            <P>
              These terms may change. The version published on this page applies. Bulgarian law governs them. If you are a consumer in another EU country, you keep
              the protection its law gives you. If the two languages differ, the Bulgarian text applies.
            </P>
          </Part>
        </>
      )}
    </main>
  );
}

const link = "text-ink underline underline-offset-2";

function P({ children }: { children: ReactNode }) {
  return <p className="measure text-ink-muted">{children}</p>;
}

function List({ children }: { children: ReactNode }) {
  return <ul className="measure list-disc space-y-2 pl-5 text-ink-muted">{children}</ul>;
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="t-h2">{title}</h2>
      {children}
    </section>
  );
}

/** The comments stop Cloudflare from rewriting the address, which would leave the page different from what React expects. */
const Mail = () => (
  <span dangerouslySetInnerHTML={{ __html: `<!--email_off--><a href="mailto:${CONTACT}" class="${link}">${CONTACT}</a><!--/email_off-->` }} />
);

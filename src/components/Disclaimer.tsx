import type { Locale } from "@/lib/i18n";

export function Disclaimer({ lang }: { lang: Locale }) {
  return lang === "bg" ? (
    <div className="measure space-y-3 text-sm text-ink-muted">
      <p>
        <strong className="text-ink">Това не е пророчество.</strong> Прогнозите тук са статистическа екстраполация на миналите данни: две прости
        математически модела, осреднени, с ленти на несигурност, получени чрез симулация. Те не знаят нищо за бъдещи закони, лихви, войни или
        настроения на пазара.
      </p>
      <p>
        Не са инвестиционен, финансов или правен съвет. Не взимайте решения за покупка, продажба или кредит само въз основа на тях. Името
        «Баба Ванга» е намигване, не обещание.
      </p>
      <p>
        Данните са от официални източници (НСИ, БНБ, Евростат) и се показват такива, каквито са публикувани, с източник и период под всяка
        графика. babavanga не е свързан с тези институции и не е одобрен от тях.
      </p>
    </div>
  ) : (
    <div className="measure space-y-3 text-sm text-ink-muted">
      <p>
        <strong className="text-ink">This is not a prophecy.</strong> The forecasts here are statistical extrapolations of past data: two simple
        models, averaged, with uncertainty bands from simulation. They know nothing about future laws, interest rates, wars or market mood.
      </p>
      <p>
        They are not investment, financial or legal advice. Do not decide to buy, sell or borrow on the strength of them alone. The name
        “Baba Vanga” is a wink, not a promise.
      </p>
      <p>
        Data come from official sources (NSI, BNB, Eurostat) and are shown as published, with the source and period under every chart.
        babavanga is not affiliated with or endorsed by these institutions.
      </p>
    </div>
  );
}

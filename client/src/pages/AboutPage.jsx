import { Cpu, Search, Sparkles } from 'lucide-react';

const highlights = [
  {
    icon: Cpu,
    title: 'ტექნიკა ერთ სივრცეში',
    text: 'დაათვალიერე კომპიუტერის კომპონენტები და აქსესუარები კატალოგში.',
  },
  {
    icon: Search,
    title: 'მარტივი მოძიება',
    text: 'გამოიყენე ძიება და კატეგორიები სასურველი პროდუქტის საპოვნელად.',
  },
  {
    icon: Sparkles,
    title: 'ჭკვიანი დამხმარე',
    text: 'Smart Assistant დაგეხმარება კომპიუტერის აწყობასთან დაკავშირებული იდეების მოძიებაში.',
  },
];

export default function AboutPage() {
  return (
    <main className="container page-shell about-page">
      <div className="breadcrumb"><span>მთავარი</span> / <b>ჩვენ შესახებ</b></div>
      <header className="page-heading">
        <div>
          <span className="eyebrow">ABOUT DEVSHOP</span>
          <h1>ჩვენ შესახებ</h1>
          <p>კომპიუტერული ტექნიკა და კომპონენტები — უფრო მარტივი არჩევანისთვის.</p>
        </div>
      </header>

      <section className="about-intro">
        <h2>ტექნოლოგია, შენს საჭიროებებზე მორგებული</h2>
        <p>
          DevShop არის კომპიუტერული ტექნიკისა და კომპონენტების ონლაინ სივრცე.
          ჩვენი მიზანია, პროდუქტების მოძიება და კომპიუტერის აწყობაზე ფიქრი
          მომხმარებლისთვის უფრო გასაგები და მოსახერხებელი გავხადოთ — იქნება ეს
          პირველი კომპიუტერი, არსებული სისტემის განახლება თუ კონკრეტული კომპონენტის
          შერჩევა.
        </p>
      </section>

      <section className="about-highlights" aria-label="DevShop-ის შესაძლებლობები">
        {highlights.map(({ icon: Icon, title, text }) => (
          <article className="about-highlight" key={title}>
            <span className="about-highlight-icon"><Icon size={22} /></span>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <section className="about-details">
        <h2>ჩვენი მიდგომა</h2>
        <p>
          გვინდა, რომ სასურველი ტექნიკის პოვნა ზედმეტი სირთულის გარეშე შეძლო.
          ამიტომ შეგიძლია დაათვალიერო კატეგორიები, შეადარო პროდუქტის
          მახასიათებლები, გამოიყენო კალათა და შეკვეთის გაფორმებამდე გადაამოწმო
          შერჩეული ნივთები.
        </p>
        <p>
          თუ არჩევისას კითხვა გაგიჩნდება, დაგვიკავშირდი — სიამოვნებით
          მოგისმენთ და დაგეხმარებით საჭირო ინფორმაციის მოძიებაში.
        </p>
      </section>
    </main>
  );
}

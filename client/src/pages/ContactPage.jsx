import { Link } from 'react-router-dom';
import { Mail, MessageCircle, Phone } from 'lucide-react';

export default function ContactPage() {
  return (
    <main className="container page-shell contact-page">
      <div className="breadcrumb"><span>მთავარი</span> / <b>კონტაქტი</b></div>
      <header className="page-heading">
        <div>
          <span className="eyebrow">CONTACT DEVSHOP</span>
          <h1>დაგვიკავშირდი</h1>
          <p>კითხვები გაქვს პროდუქტზე, შეკვეთაზე ან კომპიუტერის აწყობაზე? მოგვწერე ან დაგვირეკე.</p>
        </div>
      </header>

      <section className="contact-intro">
        <MessageCircle size={22} />
        <div>
          <h2>რით შეგვიძლია დაგეხმაროთ?</h2>
          <p>
            მოგვმართე პროდუქტის მახასიათებლების, კომპონენტების თავსებადობის,
            კალათის ან შეკვეთის შესახებ. რაც უფრო კონკრეტულად აღწერ შენს
            შეკითხვას, მით უფრო მარტივი იქნება საჭირო ინფორმაციის მოძიება.
          </p>
        </div>
      </section>

      <section className="contact-methods" aria-label="საკონტაქტო ინფორმაცია">
        <article className="contact-method">
          <span className="contact-method-icon"><Phone size={22} /></span>
          <div>
            <h2>ტელეფონი</h2>
            <p>დაგვირეკე და გაგვიზიარე, რაში გჭირდება დახმარება.</p>
            <a href="tel:+995599438876">599438876</a>
          </div>
        </article>
        <article className="contact-method">
          <span className="contact-method-icon"><Mail size={22} /></span>
          <div>
            <h2>ელფოსტა</h2>
            <p>მოგვწერე შეკითხვა ან მოგვაწოდე პროდუქტის ბმული.</p>
            <a href="mailto:pcshop0313@gmail.com">pcshop0313@gmail.com</a>
          </div>
        </article>
      </section>

      <section className="contact-note">
        <h2>რომ უფრო სწრაფად დაგეხმაროთ</h2>
        <p>
          პროდუქტის შესახებ შეკითხვისას მიუთითე მისი სახელი ან ბმული. თუ
          კომპიუტერის აწყობას გეგმავ, მოგვწერე რა ნაწილები გაქვს უკვე შერჩეული
          და რისთვის გამოიყენებ სისტემას. შეკვეთასთან დაკავშირებული საკითხისას
          კი, თუ შესაძლებელია, დაურთე შეკვეთის ნომერიც.
        </p>
        <p>
          კატალოგში დაბრუნება შეგიძლია <Link to="/shop">პროდუქტების გვერდიდან</Link>,
          ხოლო ზოგადი ინფორმაციისთვის ეწვიე <Link to="/about">ჩვენ შესახებ</Link> გვერდს.
        </p>
      </section>
    </main>
  );
}

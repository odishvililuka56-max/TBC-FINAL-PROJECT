# DevShop — Fullstack PC Parts Store

ქართული, responsive PC ნაწილების ონლაინ მაღაზია. პროექტი იყენებს React + React Router + CSS frontend-ს, Node.js + Express REST API-ს, MongoDB/Mongoose-ს, bcrypt/JWT ავტორიზაციას, შეკვეთებს, Admin CRUD-ს და MongoDB კატალოგზე დაფუძნებულ deterministic Smart Assistant-ს.

## რა შედის
- მთავარი გვერდი და კატეგორიები
- პროდუქტების კატალოგი: ძიება, კატეგორია, ბრენდი, ფასი, დალაგება
- პროდუქტის დეტალები და ტექნიკური მახასიათებლები
- კალათა (localStorage) და ავტორიზებული Checkout
- შეკვეთების შექმნა და ისტორია
- რეგისტრაცია/შესვლა JWT HttpOnly Cookie-ით, bcrypt პაროლების ჰეშირებით
- პაროლის აღდგენა ერთჯერადი, 15 წუთში ვადაგასული ელფოსტის ბმულით
- Admin Dashboard: პროდუქტების Create/Read/Update/Delete და შეკვეთების სტატუსის მართვა
- DEVSHOP SMART ASSISTANT (`/assistant`): წესებზე დაფუძნებული პროდუქტის რეკომენდაციები, PC კონფიგურატორი და შედარება; გარე AI სერვისი ან API key არ სჭირდება
- ბიუჯეტზე მორგებული PC Build-ები აქტიური, მარაგში არსებული პროდუქტებიდან; ჯამი ბიუჯეტს არ აჭარბებს და არასრული/სატესტო მონაცემები გაფრთხილებით აღინიშნება
- TBC Education ბმული: TBC ლოგოს ნიშანზე დაჭერა ხსნის https://tbceducation.ge/

## პროდუქტის მონაცემები
`server/seed-data/components.json` შეიცავს 100 საწყის ჩანაწერს, ხოლო `server/seed-data/expanded-products.json` — 1,732 დამატებით ჩანაწერს. სრული, იმპორტისთვის გამზადებული გაერთიანებული JSON ექსპორტია `DevShop_Products_1832.json`-ში. MongoDB-ში ახლა 1,832 აქტიური პროდუქტი და ერთი არსებული არააქტიური ჩანაწერია. კატალოგში შედის CPU, GPU, Motherboard, RAM, Storage, PSU, Case, Cooler, Fan, Monitor, Keyboard, Mouse, Headset, Peripheral და Other კატეგორიები.

კატალოგის ნახვა შესაძლებელია გვერდებად: API თითო მოთხოვნაზე მაქსიმუმ 60 პროდუქტს აბრუნებს, UI აჩვენებს საერთო რაოდენობას და წინა/შემდეგ გვერდებზე გადასვლის ღილაკებს.

`imageUrl` შევსებულია ყველა კატალოგის ჩანაწერზე (1,832/1,832). ამჟამინდელ წყაროთა რუკაში 337 ჩანაწერს აქვს კონკრეტულ მოდელთან შესაბამისი პროდუქტის ფოტო (`product-reference`), ხოლო 1,495 ჩანაწერს — შესაბამისი პროდუქტის ოჯახის წარმომადგენლობითი ფოტო (`representative-image`). წარმომადგენლობითი ფოტო არ ნიშნავს, რომ სურათი ზუსტად იმავე SKU-ს, PCB revision-ს ან ფერის ვარიანტს აჩვენებს. მიმდინარე რუკაში გამოყენებულია 52 უნიკალური ფოტოს URL. წყაროების სრული ჩამონათვალია `server/seed-data/product-image-sources.json`. ფოტოების უმეტესობა მწარმოებლის/მაღაზიის საჯარო სურათია; ხელახალი გამოყენების კომერციული უფლება ცალკე არ დადასტურებულა. საჯარო კომერციულ გაშვებამდე გამოიყენეთ ნებართვით მიღებული ფოტოები, მწარმოებლის ოფიციალური feed ან ისეთი წყარო, რომლის ლიცენზიაც აშკარად გაძლევთ გამოყენების უფლებას.

**ფასები, მარაგი და გაფართოებული ჩანაწერები დემო/სავარაუდო მონაცემებია და არ წარმოადგენს რეალურ სავაჭრო შეთავაზებას.** გაფართოებული ჩანაწერები მონიშნულია ველებით `priceIsEstimate`, `stockIsDemo` და `needsReview`. გაყიდვამდე გადაამოწმეთ ზუსტი SKU, ფასი, მარაგი და ტექნიკური მახასიათებლები.

### ფასდაკლებები და საახალწლო დიზაინი
პროდუქტის ფასდაკლება ინახება იმავე `products` კოლექციაში: `regularPrice`, `discountPercent`, `oldPrice`, `isOnSale`, `promotionLabel`, `promotionEndsAt` და `discountIsDemo`. ცალკე დუბლირებული `discountedProducts` კოლექცია საჭირო არ არის. Admin Panel-ში ფასდაკლების პროცენტის 1–90 დიაპაზონში შეყვანისას API ავტომატურად ითვლის ფასდაკლებულ `price`-ს და ძველ ფასს; 0% ფასდაკლებას თიშავს. საჯარო შეთავაზებების API: `GET /api/products/discounted`; ჩვეულებრივი კატალოგის ფილტრი: `GET /api/products?onSale=true`. მთავარი გვერდი აჩვენებს საახალწლო შეთავაზებების სექციას. საწყისი 15 ფასდაკლება დემოა და მთავრდება 2027-01-05; ფასი/ფასდაკლება Admin Panel-იდან გადაამოწმეთ და შეცვალეთ.

`stock` არის რაოდენობის წყარო, ხოლო `stockStatus` MongoDB-ში ცალკე ველად ინახება და ავტომატურად სინქრონდება: `stock > 0` ნიშნავს `in-stock`-ს, `stock === 0` — `out-of-stock`-ს. სტატუსები ცალკე კოლექციებად არ იყოფა, რადგან ისინი პროდუქტის ინვენტარის მდგომარეობაა.

რეგისტრაციისას `POST /api/auth/register` მომხმარებელს ქმნის `users` კოლექციაში. პაროლი bcrypt-ით იჰეშება; ღია ტექსტით არ ინახება. Admin Panel-ის „მომხმარებლები“ ჩანართში ჩანს რეგისტრირებული ანგარიშები. მომხმარებლების ხელით Seed-ით შექმნა არ ხდება; ისინი საიტზე რეგისტრაციისას იქმნებიან.

ეს კატალოგი ბაზარზე არსებული ყველა SKU-ის სრული და გადამოწმებული სია არ არის. პროდუქტის სახელები, სპეციფიკაციები და ზუსტი SKU გაყიდვამდე მწარმოებლის მიხედვით გადაამოწმეთ. `needsReview` ველი და UI გაფრთხილება შესამოწმებელ ჩანაწერებს აღნიშნავს; ახალი პროდუქტების დამატება Admin Panel-იდანაც შეგიძლიათ.

## მოთხოვნები
- Node.js 22 LTS ან უფრო ახალი
- MongoDB local ან MongoDB Atlas

## ინსტალაცია (Windows / VS Code)
1. ZIP ამოარქივე და გახსენი პროექტის საქაღალდე VS Code-ში.
2. დააყენე Node.js.
3. შექმენი `server/.env` `server/.env.example`-ის კოპირებით.
4. დატოვე `MONGODB_URI=mongodb://127.0.0.1:27017/pc_shop` და შეავსე `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Backend და seed სკრიპტი უარს იტყვის სხვა database name-ზე.
5. Terminal 1:
   ```bash
   cd server
   npm install
   npm run seed
   npm run dev
   ```
6. Terminal 2:
   ```bash
   cd client
   npm install
   npm run dev
   ```
7. გახსენი http://localhost:5173

Root საქაღალდეში ასევე არის `npm install:all` helper script (პირველად გაუშვი `npm install` root-ში concurrently-ისთვის, ან დააყენე ცალკე server/client პაკეტები ზემოთ მოცემული ნაბიჯებით).

## Environment variables
`server/.env`:

| Variable | მნიშვნელობა |
|---|---|
| NODE_ENV | development / production |
| PORT | API port, default 5000 |
| CLIENT_URL | Frontend origin; production-ზე ზუსტი Vercel URL |
| MONGODB_URI | `mongodb://127.0.0.1:27017/pc_shop` (backend და seed მხოლოდ `pc_shop`-ს უკავშირდება) |
| JWT_SECRET | გრძელი შემთხვევითი საიდუმლო |
| JWT_EXPIRES_IN | JWT ვადა, default 7d |
| COOKIE_NAME | Cookie სახელი |
| ADMIN_NAME | Seed admin სახელი |
| ADMIN_EMAIL | Seed admin ელფოსტა |
| ADMIN_PASSWORD | Seed admin პაროლი |
| SMTP_HOST | SMTP სერვერის მისამართი პაროლის აღდგენისა და ელფოსტის დადასტურების წერილებისთვის |
| SMTP_PORT | SMTP პორტი (ხშირად 465 ან 587) |
| SMTP_SECURE | `true` implicit TLS-ისთვის (ჩვეულებრივ 465), `false` STARTTLS-ისთვის (ჩვეულებრივ 587) |
| SMTP_USER | SMTP ანგარიშის მომხმარებელი |
| SMTP_PASS | SMTP ანგარიშის პაროლი ან provider-ის app password |
| EMAIL_FROM | გამომგზავნის მისამართი, მაგალითად `DevShop <noreply@example.com>` |
| APP_URL | Frontend-ის საჯარო origin, ლოკალურად `http://localhost:5173` |
| TWILIO_ACCOUNT_SID | Twilio Account SID; ტელეფონის დადასტურების SMS-ებისთვის |
| TWILIO_AUTH_TOKEN | Twilio Auth Token |
| TWILIO_FROM_NUMBER | Twilio-დან მიღებული, SMS-ისთვის აქტიური გამგზავნის ნომერი E.164 ფორმატში |

`client/.env`:
- `VITE_API_URL`: production-ზე `https://YOUR-RENDER-SERVICE.onrender.com/api`; development-ზე ცარიელი დატოვე (Vite proxy იყენებს localhost:5000).

SMTP ცვლადები მხოლოდ `server/.env`-ში შეავსე — არასდროს დაამატო SMTP სერთიფიკატები `client/.env`-ში ან `VITE_` ცვლადებში. SMTP provider-ში ჩართე SMTP წვდომა და გამოიყენე მის მიერ მოწოდებული hostname, პორტი და app password; Gmail-ისთვის, მაგალითად, საჭიროა 2-Step Verification და Google App Password. Production-ზე Render-ის Environment-ში დააყენე იგივე SMTP ცვლადები და სწორი `APP_URL`. SMTP კონფიგურაციის არქონისას backend development რეჟიმში ნათლად აბრუნებს კონფიგურაციის შეცდომას და წარმატებულ გაგზავნას არ აჩვენებს.

Twilio-ის სამი ცვლადი შეავსე მხოლოდ backend-ის `server/.env`-ში და Render-ის Environment-ში; არასდროს განათავსო ისინი frontend-ის ცვლადებში. Twilio ანგარიშის ან რეგიონის შეზღუდვებმა შეიძლება მოითხოვოს მიმღები ნომრის წინასწარი დადასტურება. ნომრის შეცვლისას მიუთითე საერთაშორისო E.164 ფორმატი (`+` და ქვეყნის კოდი). ელფოსტის შეცვლისთვის გამოიყენება ზემოთ აღწერილი SMTP კონფიგურაცია. ნომრის SMS-ის გაგზავნის ჩავარდნისას იგივე კოდი იგზავნება მომხმარებლის ანგარიშზე უკვე მიბმულ ელფოსტაზე, თუ SMTP გამართულია.

არასდროს ატვირთო `.env` GitHub-ზე. `.gitignore` უკვე გამორიცხავს გარემოს ფაილებს.

## Seed
`npm run seed` არის მთავარი idempotent seed ბრძანება: ამუშავებს `components.json`-სა და `expanded-products.json` ფაილებს `slug`-ის მიხედვით, ავსებს `products` კოლექციას და სურვილისამებრ ქმნის/აახლებს Admin ანგარიშს, თუ `ADMIN_EMAIL` და `ADMIN_PASSWORD` შევსებულია. Seed არ შლის სხვა დამატებით პროდუქტებს და ინარჩუნებს Admin-ის მიერ ხელით მითითებულ ფოტოებს, რეალურ ფასებსა და მარაგებს შესაბამისი `manual` / `priceIsEstimate: false` / `stockIsDemo: false` ნიშნების შემთხვევაში.

`npm run catalog:generate` მხოლოდ მაშინ გამოიყენე, თუ გსურს გაფართოებული დემო კატალოგის ხელახლა გენერირება. სკრიპტი იმავე `slug`-ის ჩანაწერებზე ინარჩუნებს ადრე შევსებულ ფოტოებისა და ფასდაკლებების მეტამონაცემებს. ახალი, მანამდე არყოფნილი მოდელებისთვის ფოტოები ცალკე უნდა შეივსოს. `npm run seed:catalog` ძველი დამხმარე ბრძანებაა; ამ განახლებისთვის გამოიყენე ძირითადი `npm run seed`.

Admin user შეიქმნება მხოლოდ მაშინ, როცა `ADMIN_EMAIL` და `ADMIN_PASSWORD` შევსებულია.

## Database models
- Backend და seed სკრიპტი მხოლოდ `pc_shop` database-ს უკავშირდება; მოდელები ცალსახად იყენებს `products`, `users`, `orders` კოლექციებს. ძველი `pc_builder_lab` და `test` database-ები არ იშლება ან იცვლება.
- User: name, email, phone, passwordHash, role, isActive, lastLoginAt, `resetPasswordToken` (SHA-256 hash), `resetPasswordExpires`, `pendingContactChange` (ვადიანი კოდის HMAC hash და მიწოდების არხი), `tokenVersion`, timestamps. პაროლის აღდგენისა და საკონტაქტო მონაცემის დადასტურების ველები არსებულ schema-ს ემატება; users კოლექცია არ იშლება ან თავიდან არ იქმნება.
- Product: name, slug, brand, category, price, regularPrice, oldPrice, discountPercent, isOnSale, promotionLabel, promotionEndsAt, discountIsDemo, stock, imageUrl, imageStatus, imageMatchType, imageAttribution, imageSourceUrl, imageUsageNote, summary, description, specs (Mixed), isFeatured, active, needsReview, reviewNote, priceIsEstimate, stockIsDemo, catalogSource, timestamps. API-ში stockStatus გამოითვლება stock-იდან; sale price ითვლება regularPrice-დან და discountPercent-იდან.
- Order: user ref, item snapshots, customer details, subtotal, deliveryFee, total, idempotency key/hash, paymentMethod, note, timestamps. სტატუსებია `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`; გაუქმებისას მარაგი აღდგება.
- AssistantConversation: owner-scoped chat title, preview, timestamps და მაქსიმუმ 100 user/assistant შეტყობინება თითო ჩანაწერში; assistant პასუხებში ინახება მხოლოდ ეკრანზე საჭირო, შემცირებული პროდუქტის/შედეგის snapshot.
- SavedBuild: owner-scoped სახელი, მოთხოვნის პარამეტრები და backend-ის მიერ MongoDB კატალოგიდან თავიდან გამოთვლილი კონფიგურაციის snapshot. მიმდინარე ფასი და მარაგი შეიძლება შეიცვალოს.

## API endpoints
### Health
- `GET /api/health`

### Auth
- `POST /api/auth/register` (ახალი მომხმარებელი ინახება MongoDB `users` კოლექციაში)
- `POST /api/auth/login`
- `POST /api/auth/forgot-password` (`{ "email": "..." }`; არსებული/არარსებული ელფოსტისთვის ერთნაირი წარმატების პასუხი)
- `POST /api/auth/reset-password/:token` (`{ "password": "..." }`; token 15 წუთში იწურება და ერთჯერადია)
- `POST /api/auth/logout`
- `GET /api/auth/me` (protected)
- `GET /api/users/admin/all` (admin; მომხმარებლების სია)
- `PUT /api/users/me` (protected; პროფილის სახელი/ლოკაცია; ელფოსტა და ახალი ნომერი კოდით იცვლება)
- `POST /api/users/me/contact-change` (`{ "field": "email"|"phone", "value": "..." }`; აგზავნის 6-ნიშნა კოდს)
- `GET /api/users/me/contact-change` (protected; მიმდინარე დადასტურების მოთხოვნა)
- `POST /api/users/me/contact-change/resend` (protected; ახალი კოდის გაგზავნა)
- `POST /api/users/me/contact-change/verify` (`{ "code": "123456" }`; კოდი 10 წუთში იწურება და 5 მცდელობით იზღუდება)

ანგარიშის გვერდიდან ნომრისა და ელფოსტის შეცვლა ცალკე გვერდებიდან იწყება; ახალი საკონტაქტო მონაცემი კოდის დადასტურებამდე არ ინახება.

პაროლის აღდგენის token იქმნება `crypto.randomBytes`-ით, MongoDB-ში ინახება მხოლოდ SHA-256 hash, 15 წუთის შემდეგ იწურება და წარმატებულ reset-ზე ატომურად იშლება, რაც ხელახლა გამოყენებას გამორიცხავს. ახალი პაროლი bcrypt-ით იჰეშება; JWT `tokenVersion` იზრდება და წინა JWT-ები უქმდება. ორივე reset endpoint შეზღუდულია rate limiter-ით. Forgot endpoint-ის პასუხი ანგარიშის არსებობას არ ამხელს. SMTP ავტორიზაცია მხოლოდ backend-ის გარემოს ცვლადებიდან იკითხება.

### Products
- `GET /api/products` (q, category, brand, sort, featured, page, limit, minPrice, maxPrice, availability=in-stock|out-of-stock)
- `GET /api/products?availability=in-stock` (მხოლოდ მარაგში არსებული პროდუქტები)
- `GET /api/products?availability=out-of-stock` (მხოლოდ ამოწურული პროდუქტები)
- `GET /api/products?onSale=true` (მხოლოდ აქტიური ფასდაკლებები)
- `GET /api/products/discounted` (საახალწლო/ფასდაკლებული კატალოგი)
- `GET /api/products/categories` (count, inStock, outOfStock რაოდენობები)
- `GET /api/products/:slug`
- `GET /api/products/admin/all` (admin)
- `POST /api/products` (admin, create)
- `PUT /api/products/:id` (admin, update)
- `DELETE /api/products/:id` (admin, delete)

### Orders
- `POST /api/orders` (protected; backend reads prices, reserves stock, calculates totals and saves to `pc_shop.orders`; requires a checkout idempotency key)
- `GET /api/orders/my` (protected)
- `GET /api/orders/admin/all` (admin; optional `status`, `from=YYYY-MM-DD`, `to=YYYY-MM-DD`)
- `PATCH /api/orders/:id/status` (admin)

Order stock reservations use conditional atomic updates; supported replica-set deployments wrap inventory and order writes in a transaction, while standalone local MongoDB uses compensating stock rollback. A unique per-user idempotency index prevents repeated checkout submissions from creating duplicate orders.

### Delivery address search
- `GET /api/addresses/search?q=...` — ეძებს თბილისის მისამართებს OpenStreetMap-ის Photon სერვისში; შედეგები თბილისის არეალით იზღუდება და შეიცავს უბანს/ქუჩას/სახლის ნომერს, თუ ეს მონაცემი რუკაში არსებობს.
- Checkout-ისა და ანგარიშის ლოკაციის ველებში ძიება იწყება მინიმუმ 2 სიმბოლოზე 400 ms debounce-ით; არჩეული მისამართი პროფილში ინახება და შეკვეთისას უბანი/ქუჩა/ნომერი სწორად ივსება. API თითო IP-ზე 30 მოთხოვნით/წუთშია შეზღუდული. API key არ სჭირდება.
- რუკის ნომრების დაფარვა ყველა მისამართზე ერთნაირი არ არის; თუ ზუსტი სახლის ნომერი არ გამოჩნდა, მისამართის ველი ხელითაც რედაქტირებადია. ძიების ტექსტი Photon-ს გადაეცემა, ხოლო UI OpenStreetMap-ის წყაროს ბმულს აჩვენებს.

### Smart Assistant
- `GET /api/assistant/suggestions` — UI-სთვის შემოთავაზებული კითხვები და quick actions.
- `GET /api/assistant/products?q=...` — შედარების რეჟიმში active კატალოგის პროდუქტების literal-token ძიება (მაქსიმუმ 60 შედეგი; მარაგში არმყოფი პროდუქტებიც ჩანს სტატუსით).
- `POST /api/assistant/recommend` — `{ message?, budget?, category?, brand?, useCase?, priority?, requirements? }`; აბრუნებს მხოლოდ აქტიურ, მარაგში არსებულ MongoDB პროდუქტებს. `useCase`: `gaming`, `office`, `programming`, `video-editing`, `streaming`, `workstation`, `general`; `priority`: `balanced`, `price`, `performance`.
- `POST /api/assistant/build` — `{ budget, useCase?, preferredCpu?, preferredGpu?, ramGb?, storageGb? }`; backend თავად არჩევს პროდუქტებსა და ფასებს, ითვლის ჯამს და აბრუნებს compatibility warnings-ს. არასრული ტექნიკური მონაცემები თავსებადობის დადასტურებად არ ითვლება.
- `POST /api/assistant/compare` — `{ productIds: [id, id, ...] }`; ადარებს 2–4 აქტიურ კატალოგის პროდუქტს და მარაგის სტატუსს, არ იგონებს benchmark-ს.
- Assistant გვერდის რეკომენდაცია, build და comparison სტუმრებისთვისაც მუშაობს. შესული მომხმარებლის მოთხოვნები ავტომატურად ინახება ჩატის ისტორიაში.
- `GET /api/assistant/conversations` და `GET /api/assistant/conversations/:id` (protected) — მხოლოდ მიმდინარე მომხმარებლის ჩატების სია/შინაარსი.
- `DELETE /api/assistant/conversations/:id` (protected) — მომხმარებლის საკუთარი ჩატის წაშლა.
- `GET /api/assistant/saved-builds` (protected) — მიმდინარე მომხმარებლის შენახული PC Build-ები.
- `POST /api/assistant/saved-builds` (protected; `{ budget, useCase?, preferredCpu?, preferredGpu?, ramGb?, storageGb?, name? }`) — backend კვლავ ითვლის Build-ს მიმდინარე MongoDB ფასებით; frontend-ის მიერ გამოგზავნილ ფასს ან ნაწილების სიას არ ენდობა და მხოლოდ ბიუჯეტში მოთავსებულ `ready` კონფიგურაციას ინახავს.
- `DELETE /api/assistant/saved-builds/:id` (protected) — მომხმარებლის საკუთარი Build-ის წაშლა. თითო ანგარიშზე ინახება მაქსიმუმ 50 ჩატი, თითო ჩატში 100 შეტყობინება და 20 Build; ანგარიშის წაშლისას მასთან დაკავშირებული ისტორიაც იშლება.
- `/api/assistant` ყველა endpoint rate-limited-ია; JSON request size Express-ის 1 MB ლიმიტით იზღუდება. ძველი `/api/ai/assistant` და `/api/ai/builds` endpoint-ები თავსებადობისთვის რჩება, მაგრამ external AI-ს არ იყენებს.

რეკომენდაციის engine მუშაობს backend-ზე და იღებს მონაცემს მხოლოდ `products` MongoDB კოლექციიდან. რეკომენდაციაში მოხვედრამდე მოწმდება `active`, `stock > 0`, ფასი, კატეგორია, მოთხოვნილი ბრენდი/ბიუჯეტი და ხელმისაწვდომი სპეციფიკაციები. Build-ის შეფასება ადასტურებს CPU/Motherboard socket-ს და მხოლოდ იმ RAM, storage, GPU clearance, case/form-factor, PSU wattage/connector და cooler ველებს, რომლებიც რეალურადაა შენახული. უცნობი ველები გაფრთხილებად ბრუნდება. `priceIsEstimate` ან `stockIsDemo` პროდუქტებზე UI პირდაპირ აჩვენებს სატესტო მონაცემის შენიშვნას. ეს არის deterministic recommendation სისტემა და არა generative AI მოდელი.

### Smart Assistant-ის მონაცემთა მოთხოვნები და ტესტირება
Assistant იყენებს არსებულ `Product` მოდელს (`name`, `slug`, `brand`, `category`, `price`, `stock`, `active`, `imageUrl`, `summary`, `description`, `specs`, `priceIsEstimate`, `stockIsDemo`). MongoDB უნდა იყოს დაკავშირებული და ჰქონდეს აქტიური კატალოგის პროდუქტები; recommendation/build მხოლოდ მარაგში არსებულ პროდუქტებს აბრუნებს, ხოლო comparison მარაგის სტატუსსაც აჩვენებს. პროდუქტის `specs`-ის მაგალითებია `socket`, `memoryType`, `tdpW`, `wattage`, `gpuConnectors`, `lengthMm`, `maxGpuLengthMm`, `formFactor` და `supportedMotherboardFormFactors`.

```powershell
cd server
npm test
npm run check
```

Engine-ის unit tests ფარავს GPU budget/category filtering-ს, out-of-stock და ცარიელ კატეგორიას, Georgian preference parsing-ს, brand filtering-ს, კონფიგურაციის budget/compatibility-ს, comparison-სა და invalid input-ს. Live MongoDB სცენარების გასაშვებად საჭიროა `server/.env`-ში არსებული MongoDB connection; ამ ავტომატურ ტესტებს external API ან AI key არ სჭირდება.

## TBC logo
`client/public/tbc-logo.svg` არის ამ პროექტისთვის შექმნილი ლოგოს ტექსტური/გრაფიკული placeholder და clickable link მიდის https://tbceducation.ge/. დავალებაში მითითებული Google Drive საქაღალდიდან ოფიციალური ლოგოს ფაილის ავტომატურად ჩამოტვირთვა ვერ მოხერხდა. ოფიციალური SVG/PNG რომ მიიღო, ჩაანაცვლე `client/public/tbc-logo.svg` და შეინარჩუნე ფაილის სახელი.

## Deployment
### MongoDB Atlas
1. შექმენი Atlas cluster და database user.
2. Network Access-ში დაუშვი Render outbound access; სასურველია გამოიყენო უსაფრთხო IP allowlist შესაბამისი ჰოსტინგის შესაძლებლობების მიხედვით.
3. Render Environment-ში ჩასვი `MONGODB_URI`.

### Render (Backend)
1. შექმენი Web Service ამ Git repository-დან.
2. Root Directory: `server`.
3. Build Command: `npm install`.
4. Start Command: `npm start`.
5. დააყენე NODE_ENV, MONGODB_URI, JWT_SECRET, CLIENT_URL, ADMIN_EMAIL და ADMIN_PASSWORD.
6. Health Check Path: `/api/health`.

### Vercel (Frontend)
1. Import Project.
2. Root Directory: `client`.
3. Framework preset: Vite.
4. Build Command: `npm run build`.
5. Output Directory: `dist`.
6. Environment Variable `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api`.
7. Vercel URL ზუსტად ჩაწერე Render-ის `CLIENT_URL`-ში.

Production cross-site cookie-სთვის API იყენებს Secure + SameSite=None; ზუსტი CLIENT_URL CORS-ში აუცილებელია. Vercel-ზე `vercel.json` SPA rewrite არსებობს.

## Testing
- API health: `GET /api/health`
- Product list: `GET /api/products?limit=48`
- Categories: `GET /api/products/categories`
- Register/Login: POST შესაბამის auth endpoints
- Admin CRUD: გამოიყენე Admin UI ან Postman/Thunder Client-ით cookie-authenticated მოთხოვნები.
- Checkout: დაამატე პროდუქტი კალათაში, შეავსე მიმღების მონაცემები და დაადასტურე შეკვეთა. წარმატების გვერდი გამოჩნდება მხოლოდ მაშინ, როცა backend-ის მიერ შექმნილი შეკვეთა მომხმარებლის შეკვეთების API-შიც დადასტურდება.
- მისამართის ძიება: ანგარიშის „ლოკაცია“ ველში და Checkout-ის მისამართში შეიყვანე თბილისის ქუჩის ნაწილი ან სახლის ნომერი (მაგ. `Rustaveli Avenue 12`), აირჩიე შესაბამისი შეთავაზება და გადაამოწმე, რომ ქუჩა/ნომერი/უბანი ველში ჩაიწერა. თუ რუკაში ნომერი არ არის, ველი ხელით შეავსე.
- Smart Assistant: გახსენი `/assistant`, მოითხოვე GPU 1500 GEL-მდე, CPU 1000 GEL-მდე, კონკრეტული ბრენდი ან out-of-stock კატეგორია; სცადე PC build 3000 GEL-მდე, შეადარე ორი GPU, დაამატე რეკომენდებული პროდუქტი კალათაში და გახსენი მისი პროდუქტის გვერდი. ანგარიშში შესვლის შემდეგ გადაამოწმე ჩატის შექმნა/გახსნა/წაშლა და Build-ის შენახვა/ნახვა/წაშლა. სცადე სხვა ანგარიშით სხვისი ჩანაწერის ID — API-მ ის არ უნდა დააბრუნოს ან შეცვალოს. Invalid budget-ის API მოთხოვნა უნდა დაბრუნდეს 400-ით. ყველა product result-ის ID უნდა ემთხვეოდეს MongoDB ჩანაწერს.
- Admin orders: გახსენი Admin Panel → „შეკვეთები“, გამოიყენე სტატუსისა და თარიღის ფილტრები, ნახე შეკვეთის დეტალები და შეცვალე სტატუსი. `cancelled`-ზე გადასვლა მარაგს ერთხელ აბრუნებს.

### Forgot Password — ლოკალური შემოწმება
1. `server/.env`-ში შეავსე `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` და `APP_URL=http://localhost:5173`. MongoDB URI და არსებული მონაცემთა ბაზა უცვლელი რჩება; სქემის ცვლილება არსებულ მომხმარებლებს/კოლექციას არ შლის და არ გადააკეთებს.
2. გადატვირთე backend (`npm run dev` server საქაღალდეში) და frontend (`npm run dev` client საქაღალდეში).
3. `/login` გვერდზე დააჭირე „დაგავიწყდა პაროლი?“, შეიყვანე რეგისტრირებული ელფოსტა და შეამოწმე მიღებული DevShop წერილი.
4. გახსენი წერილში მოცემული ბმული, მიუთითე ახალი პაროლი ორჯერ და შეინახე. წარმატების შემდეგ საიტი `/login`-ზე გადაგიყვანს.
5. შედი ახალი პაროლით და გადაამოწმე, რომ ძველი აღარ მუშაობს. იგივე ბმული მეორედ უნდა უარყოფილ იქნას; 15 წუთზე ძველი ბმულიც უარყოფილია.
6. ასევე სცადე არარსებული ელფოსტა (UI/API წარმატების შეტყობინება არ უნდა ამხელდეს არსებობას), არასწორი/ვადაგასული token, 8 სიმბოლოზე ნაკლები და ერთმანეთთან შეუსაბამო პაროლები.

SMTP წერილის რეალური მიწოდების შემოწმებას სჭირდება შენ მიერ კონფიგურირებული, მოქმედი SMTP provider. აქ provider-ის სერთიფიკატები არ არის მითითებული, ამიტომ ელფოსტის რეალური მიწოდება ამ გარემოში დადასტურებული არ არის.

## Notes
- Checkout ქმნის შეკვეთას და მარაგს ამცირებს. რეალური ონლაინ ბარათით გადახდა ინტეგრირებული არ არის; გადახდის მეთოდებია კურიერთან გადახდა ან საბანკო გადარიცხვა.
- ამ ვერსიაში 3D ფუნქციონალი საერთოდ არ გამოიყენება.
- `stock` განსაზღვრავს რაოდენობას, ხოლო `stockStatus` ინახება MongoDB-ში და განახლდება Admin/Order API-ებით. მაღაზიის კატალოგში ხელმისაწვდომია `availability=in-stock` და `availability=out-of-stock` ფილტრები.
- რეგისტრაციისას მომხმარებელი ავტომატურად ინახება MongoDB-ის `users` კოლექციაში. Admin Panel-ის მომხმარებლების ჩანართი იყენებს `GET /api/users/admin/all` endpoint-ს.
- ეს პროექტი არის სასწავლო Fullstack DevShop და არ წარმოადგენს მოქმედ კომერციულ მაღაზიას.

## Postman / Thunder Client
Import `postman/DevShop.postman_collection.json` into Postman. First select the collection and run Health, Products, Register, Login, then the protected endpoints. Postman should retain the HttpOnly cookie for the same local API origin. For Admin endpoints, log in using the seeded admin credentials. Replace the sample product and order IDs in collection variables/bodies before update/delete/order requests.

The brief's official TBC logo folder is https://drive.google.com/drive/folders/1IW8LtBSbARwk6ZWP1MF-xxzBqG5P2WUA?usp=sharing. Its contents could not be downloaded through this environment, so the repository includes an editable placeholder SVG; replace it with the official logo file while keeping the filename `tbc-logo.svg`. The logo remains linked to https://www.tbceducation.ge/.

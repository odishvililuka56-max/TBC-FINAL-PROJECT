# MongoDB Compass-ით პროდუქტების იმპორტი

რეკომენდებული გზა არის `cd server` → `npm run seed`, რადგან Seed პროდუქტებს `slug`-ით upsert-ავს და არსებულ პროდუქტებს არ დუბლირებს.

თუ ცარიელ `pc_shop.products` კოლექციაში ხელით იმპორტი გსურს:
1. გახსენი MongoDB Compass → `pc_shop` → `products`.
2. აირჩიე **ADD DATA → Import JSON or CSV file**.
3. მიუთითე `server/seed-data/components.json`.
4. აირჩიე JSON და გაუშვი Import.

თუ კოლექციაში უკვე არის პროდუქტები, პირდაპირ Import-მა შეიძლება duplicate `slug` შეცდომა გამოიწვიოს. ასეთ შემთხვევაში გამოიყენე Seed სკრიპტი.

`stock` არის რაოდენობა: 1 ან მეტი ნიშნავს In Stock-ს; 0 ნიშნავს Out of Stock-ს. ფასები და მარაგი დემოა და Admin Panel-ში უნდა გადაამოწმო/განაახლო.

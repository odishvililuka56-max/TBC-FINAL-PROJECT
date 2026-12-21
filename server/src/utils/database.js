import mongoose from 'mongoose';

export const PC_SHOP_DATABASE = 'pc_shop';

export async function connectToShopDatabase(uri) {
  if (!uri) throw new Error('MONGODB_URI is missing in server/.env');

  let databaseName;
  try {
    databaseName = decodeURIComponent(new URL(uri).pathname.slice(1));
  } catch {
    throw new Error('MONGODB_URI is invalid.');
  }
  if (databaseName !== PC_SHOP_DATABASE) {
    throw new Error(`MONGODB_URI must target the ${PC_SHOP_DATABASE} database.`);
  }

  await mongoose.connect(uri, { dbName: PC_SHOP_DATABASE, serverSelectionTimeoutMS: 10000 });
  if (mongoose.connection.name !== PC_SHOP_DATABASE) {
    await mongoose.disconnect();
    throw new Error(`Connected database must be ${PC_SHOP_DATABASE}.`);
  }
  return mongoose.connection;
}

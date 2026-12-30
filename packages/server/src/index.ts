import { createApp } from "./app.js";
import { createDb } from "./db/index.js";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const port = Number(process.env.PORT ?? 3000);

createApp(createDb(url), process.env.ADMIN_TOKEN).listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});

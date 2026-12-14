import app from "./app";
import config from "./config/env";
import { initDB } from "./config/db";

const main = async () => {
  initDB();
  app.listen(config.port, () => {
   // console.log(`The EventHive Express server is running on the port ${config.port}`);
  });
};

main();

import { crawlPage } from "./crawl";

async function main() {
  const args = process.argv.slice(2); // Remove first two elements (node and script path)

  if (args.length < 1) {
    console.error("Error: No baseURL provided");
    process.exit(1);
  }

  if (args.length > 1) {
    console.error("Error: Too many arguments provided");
    process.exit(1);
  }

  const baseURL = args[0];
  console.log(`Starting crawler at baseURL: ${baseURL}`);

  // Call crawlPage with the base_url
  const pages = await crawlPage(baseURL);
  console.log(pages);

  process.exit(0);
}

main();

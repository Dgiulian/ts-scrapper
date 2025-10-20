import { crawlSiteAsync } from "./crawl";
import { writeCSVReport } from "./report";

async function main() {
  const args = process.argv.slice(2); // Remove first two elements (node and script path)

  if (args.length < 1) {
    console.error("Error: No baseURL provided");
    console.error("Usage: npm start <baseURL> [maxConcurrency] [maxPages]");
    process.exit(1);
  }

  if (args.length > 3) {
    console.error("Error: Too many arguments provided");
    console.error("Usage: npm start <baseURL> [maxConcurrency] [maxPages]");
    process.exit(1);
  }

  const baseURL = args[0];
  const maxConcurrency = args[1] ? parseInt(args[1], 10) : 10;
  const maxPages = args[2] ? parseInt(args[2], 10) : undefined;

  console.log(`Starting crawler at baseURL: ${baseURL}`);
  console.log(`Max concurrency: ${maxConcurrency}`);
  if (maxPages) {
    console.log(`Max pages: ${maxPages}`);
  }

  const pageData = await crawlSiteAsync(baseURL, maxConcurrency, maxPages);

  console.log(`\nCrawl complete! Found ${Object.keys(pageData).length} pages.`);
  writeCSVReport(pageData);

  process.exit(0);
}

main();

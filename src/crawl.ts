import { JSDOM } from "jsdom";
import pLimit from "p-limit";

export interface ExtractedPageData {
  url: string;
  h1: string;
  first_paragraph: string;
  outgoing_links: string[];
  image_urls: string[];
}

export function normalizeURL(url: string): string {
  try {
    // Create a URL object to parse the URL
    const urlObj = new URL(url);

    // Get the hostname and remove 'www.' prefix if present
    let hostname = urlObj.hostname;
    while (hostname.startsWith("www.")) {
      hostname = hostname.substring(4);
    }

    // Build the normalized URL
    let normalized = hostname;

    // Add port if it's not the default port for the protocol
    if (
      (urlObj.protocol === "https:" && urlObj.port && urlObj.port !== "443") ||
      (urlObj.protocol === "http:" && urlObj.port && urlObj.port !== "80")
    ) {
      normalized += ":" + urlObj.port;
    }

    // Add pathname, removing trailing slash if present (unless it's the root path)
    let pathname = urlObj.pathname;
    // Normalize multiple slashes to single slashes
    pathname = pathname.replace(/\/+/g, "/");
    // Remove trailing slash if present (unless it's the root path)
    if (pathname.length > 1 && pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }
    // Handle root path case
    if (pathname === "/") {
      pathname = "";
    }
    normalized += pathname;

    // Convert to lowercase
    return normalized.toLowerCase();
  } catch (error) {
    // If URL parsing fails, return the original URL
    return url.toLowerCase();
  }
}

export function getURLsFromHTML(html: string, baseURL: string): string[] {
  try {
    // Create a new JSDOM instance
    const dom = new JSDOM(html);

    // Get all anchor elements within the body
    const anchorElements = dom.window.document.body.querySelectorAll("a");

    // Array to store the URLs
    const urls: string[] = [];

    // Iterate through each anchor element
    for (const anchor of anchorElements) {
      const href = anchor.getAttribute("href");
      if (href) {
        try {
          // Check if href is already an absolute URL (starts with http:// or https://)
          if (href.startsWith("http://") || href.startsWith("https://")) {
            // For absolute URLs, use as-is but handle trailing slash logic
            if (href.endsWith("/")) {
              urls.push(href);
            } else {
              // Remove trailing slash if the original href didn't have one
              const url = new URL(href);
              if (url.pathname === "/" && !href.endsWith("/")) {
                urls.push(href);
              } else {
                urls.push(href);
              }
            }
          } else {
            // For relative URLs, resolve them relative to baseURL
            // Ensure baseURL ends with / for proper relative resolution
            const normalizedBaseURL = baseURL.endsWith("/")
              ? baseURL
              : baseURL + "/";
            const absoluteURL = new URL(href, normalizedBaseURL).href;

            // Handle trailing slash logic for relative URLs
            if (href.endsWith("/")) {
              urls.push(absoluteURL);
            } else {
              // Remove trailing slash if the original href didn't have one
              // unless it's just the root path
              if (absoluteURL.endsWith("/") && absoluteURL.length > 1) {
                const urlObj = new URL(absoluteURL);
                if (urlObj.pathname !== "/") {
                  urls.push(absoluteURL.slice(0, -1));
                } else {
                  urls.push(absoluteURL);
                }
              } else {
                urls.push(absoluteURL);
              }
            }
          }
        } catch (error) {
          // If URL parsing fails, push the original href
          urls.push(href);
        }
      }
    }

    return urls;
  } catch (error) {
    // If JSDOM parsing fails, return an empty array
    return [];
  }
}

export async function getHTML(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "BootCrawler/1.0",
      },
    });

    // Check if HTTP status code is an error-level code (400+)
    if (response.status >= 400) {
      console.error(`Error: HTTP ${response.status} - ${response.statusText}`);
      return "";
    }

    // Check if content-type header is text/html
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("text/html")) {
      console.error(
        `Error: Content-Type is not text/html. Got: ${contentType}`
      );
      return "";
    }

    // Return the HTML body as a string
    return await response.text();
  } catch (error) {
    console.error(`Error fetching URL: ${error}`);
    return "";
  }
}

// Recursive crawlPage function
export async function crawlPage(
  baseURL: string,
  currentURL: string = baseURL,
  pages: Record<string, number> = {}
): Promise<Record<string, number>> {
  // Make sure currentURL is on the same domain as baseURL
  try {
    const baseURLObj = new URL(baseURL);
    const currentURLObj = new URL(currentURL);

    // Compare hostnames (after removing www prefix)
    const baseHostname = baseURLObj.hostname.replace(/^www\./, "");
    const currentHostname = currentURLObj.hostname.replace(/^www\./, "");

    if (baseHostname !== currentHostname) {
      return pages;
    }
  } catch (error) {
    console.error(`Error parsing URLs: ${error}`);
    return pages;
  }

  // Get a normalized version of the currentURL
  const normalizedURL = normalizeURL(currentURL);

  // If we've already seen this URL, increment count and return
  if (pages[normalizedURL]) {
    pages[normalizedURL]++;
    return pages;
  }

  // Add entry to pages object with count of 1
  pages[normalizedURL] = 1;

  // Print statement to watch crawler in real-time
  console.log(`Crawling: ${currentURL}`);

  // Get the HTML from the current URL
  const html = await getHTML(currentURL);

  // If we couldn't get HTML, return current pages
  if (!html) {
    return pages;
  }

  // Get all the URLs from the response body HTML
  const urls = getURLsFromHTML(html, baseURL);

  // Recursively crawl each URL found on the page
  for (const url of urls) {
    pages = await crawlPage(baseURL, url, pages);
  }

  // Return the updated pages object
  return pages;
}

// ConcurrentCrawler class
export class ConcurrentCrawler {
  private baseURL: string;
  private pages: Record<string, ExtractedPageData>;
  private limit: ReturnType<typeof pLimit>;
  private maxPages?: number;

  constructor(baseURL: string, maxConcurrency: number = 1, maxPages?: number) {
    this.baseURL = baseURL;
    this.pages = {};
    this.limit = pLimit(maxConcurrency);
    this.maxPages = maxPages;
  }

  private hasVisited(normalizedURL: string): boolean {
    return normalizedURL in this.pages;
  }

  private canAddPage(): boolean {
    // Check if we've reached the maximum number of pages
    return !this.maxPages || Object.keys(this.pages).length < this.maxPages;
  }

  private async getHTML(currentURL: string): Promise<string> {
    return await this.limit(async () => {
      try {
        const response = await fetch(currentURL, {
          headers: {
            "User-Agent": "BootCrawler/1.0",
          },
        });

        // Check if HTTP status code is an error-level code (400+)
        if (response.status >= 400) {
          console.error(
            `Error: HTTP ${response.status} - ${response.statusText}`
          );
          return "";
        }

        // Check if content-type header is text/html
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("text/html")) {
          console.error(
            `Error: Content-Type is not text/html. Got: ${contentType}`
          );
          return "";
        }

        // Return the HTML body as a string
        return await response.text();
      } catch (error) {
        console.error(`Error fetching URL: ${error}`);
        return "";
      }
    });
  }

  private async crawlPage(currentURL: string): Promise<void> {
    // Check if currentURL is on the same domain as baseURL
    try {
      const baseURLObj = new URL(this.baseURL);
      const currentURLObj = new URL(currentURL);

      // Compare hostnames (after removing www prefix)
      const baseHostname = baseURLObj.hostname.replace(/^www\./, "");
      const currentHostname = currentURLObj.hostname.replace(/^www\./, "");

      if (baseHostname !== currentHostname) {
        return;
      }

      // Normalize the current URL
      const normalizedURL = normalizeURL(currentURL);

      // If we've already visited this page or reached max pages, return early
      if (this.hasVisited(normalizedURL) || !this.canAddPage()) {
        return;
      }

      // Mark as visited by adding a placeholder (will be replaced with actual data)
      this.pages[normalizedURL] = {
        url: currentURL,
        h1: "",
        first_paragraph: "",
        outgoing_links: [],
        image_urls: [],
      };

      // Print statement to watch crawler in real-time
      console.log(`Crawling: ${currentURL}`);

      // Get HTML from the current URL
      const html = await this.getHTML(currentURL);

      // If we couldn't get HTML, return
      if (!html) {
        return;
      }

      // Extract page data and store it
      const pageData = extractPageData(html, currentURL);
      this.pages[normalizedURL] = pageData;

      // Get all URLs from the HTML
      const urls = getURLsFromHTML(html, this.baseURL);

      // Create an array of promises for each URL by calling this.crawlPage(nextURL)
      const crawlPromises = urls.map((url) => this.crawlPage(url));

      // Use Promise.all() to await all the concurrent crawl promises
      await Promise.all(crawlPromises);
    } catch (error) {
      console.error(`Error crawling ${currentURL}: ${error}`);
    }
  }

  public async crawl(): Promise<Record<string, ExtractedPageData>> {
    await this.crawlPage(this.baseURL);
    return this.pages;
  }
}

// Function to crawl a site asynchronously
export async function crawlSiteAsync(
  baseURL: string,
  maxConcurrency: number = 1,
  maxPages?: number
): Promise<Record<string, ExtractedPageData>> {
  const crawler = new ConcurrentCrawler(baseURL, maxConcurrency, maxPages);
  return await crawler.crawl();
}

export function getH1FromHTML(html: string): string {
  try {
    const dom = new JSDOM(html);
    const doc = dom.window.document;
    const h1 = doc.querySelector("h1");
    return (h1?.textContent ?? "").trim();
  } catch {
    return "";
  }
}

export function getFirstParagraphFromHTML(html: string): string {
  try {
    const dom = new JSDOM(html);
    const doc = dom.window.document;

    const main = doc.querySelector("main");
    const p = main?.querySelector("p") ?? doc.querySelector("p");
    return (p?.textContent ?? "").trim();
  } catch {
    return "";
  }
}

export function getImageURLsFromHTML(html: string, baseURL: string): string[] {
  try {
    const dom = new JSDOM(html);
    const imageElements = dom.window.document.body.querySelectorAll("img");

    const urls: string[] = [];

    for (const img of imageElements) {
      const src = img.getAttribute("src");
      if (src) {
        try {
          if (src.startsWith("http://") || src.startsWith("https://")) {
            urls.push(src);
          } else {
            const normalizedBaseURL = baseURL.endsWith("/")
              ? baseURL
              : baseURL + "/";
            const absoluteURL = new URL(src, normalizedBaseURL).href;
            urls.push(absoluteURL);
          }
        } catch (error) {
          // If URL parsing fails, skip this image
        }
      }
    }

    return urls;
  } catch (error) {
    return [];
  }
}

export function extractPageData(
  html: string,
  pageURL: string
): ExtractedPageData {
  return {
    url: pageURL,
    h1: getH1FromHTML(html),
    first_paragraph: getFirstParagraphFromHTML(html),
    outgoing_links: getURLsFromHTML(html, pageURL),
    image_urls: getImageURLsFromHTML(html, pageURL),
  };
}

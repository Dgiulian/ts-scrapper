import { JSDOM } from "jsdom";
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
          // Convert relative URLs to absolute URLs
          const absoluteURL = new URL(href, baseURL).href;
          // For getURLsFromHTML, we want to match test expectations
          // Remove trailing slash if the original href didn't have one
          let normalizedURL = absoluteURL;
          if (absoluteURL.endsWith("/") && absoluteURL.length > 1) {
            // If the original href didn't have a trailing slash, remove it
            if (!href.endsWith("/")) {
              normalizedURL = absoluteURL.slice(0, -1);
            }
          }
          urls.push(normalizedURL);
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

export async function getHTML(url: string): Promise<void> {
  try {
    const response = await fetch(url);

    // Check if HTTP status code is an error-level code (400+)
    if (response.status >= 400) {
      console.error(`Error: HTTP ${response.status} - ${response.statusText}`);
      return;
    }

    // Check if content-type header is text/html
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("text/html")) {
      console.error(
        `Error: Content-Type is not text/html. Got: ${contentType}`
      );
      return;
    }

    // Print the HTML body as a string
    const html = await response.text();
    console.log(html);
  } catch (error) {
    console.error(`Error fetching URL: ${error}`);
  }
}

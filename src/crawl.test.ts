import { describe, expect, it, test } from "vitest";
import {
  getFirstParagraphFromHTML,
  getH1FromHTML,
  getURLsFromHTML,
  normalizeURL,
  extractPageData,
  type ExtractedPageData,
} from "./crawl";

describe("normalizeURL", () => {
  it("should normalize a simple URL", () => {
    expect(normalizeURL("https://blog.boot.dev/path")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with www prefix", () => {
    expect(normalizeURL("https://www.blog.boot.dev/path")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with trailing slash", () => {
    expect(normalizeURL("https://blog.boot.dev/path/")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with both www and trailing slash", () => {
    expect(normalizeURL("https://www.blog.boot.dev/path/")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with capital letters", () => {
    expect(normalizeURL("HTTPS://BLOG.BOOT.DEV/PATH")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with capital letters in path", () => {
    expect(normalizeURL("https://blog.boot.dev/PATH/TO/RESOURCE")).toBe(
      "blog.boot.dev/path/to/resource"
    );
  });

  it("should normalize a URL with http protocol", () => {
    expect(normalizeURL("http://blog.boot.dev/path")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with port number", () => {
    expect(normalizeURL("https://blog.boot.dev:443/path")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with default https port", () => {
    expect(normalizeURL("https://blog.boot.dev:443/path")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with default http port", () => {
    expect(normalizeURL("http://blog.boot.dev:80/path")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with non-default port", () => {
    expect(normalizeURL("https://blog.boot.dev:3000/path")).toBe(
      "blog.boot.dev:3000/path"
    );
  });

  it("should normalize a URL with query parameters", () => {
    expect(normalizeURL("https://blog.boot.dev/path?query=1&param=2")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with fragment", () => {
    expect(normalizeURL("https://blog.boot.dev/path#section")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with query parameters and fragment", () => {
    expect(normalizeURL("https://blog.boot.dev/path?query=1#section")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should normalize a URL with special characters in path", () => {
    expect(
      normalizeURL("https://blog.boot.dev/path/to/resource-(with)-parentheses")
    ).toBe("blog.boot.dev/path/to/resource-(with)-parentheses");
  });

  it("should handle URLs with multiple slashes in path", () => {
    expect(normalizeURL("https://blog.boot.dev//path//to//resource")).toBe(
      "blog.boot.dev/path/to/resource"
    );
  });

  it("should handle URLs with encoded characters", () => {
    expect(
      normalizeURL("https://blog.boot.dev/path/to/resource%20with%20spaces")
    ).toBe("blog.boot.dev/path/to/resource%20with%20spaces");
  });

  it("should handle URLs with internationalized domain names", () => {
    expect(normalizeURL("https://example.com/path")).toBe("example.com/path");
  });

  it("should handle URLs without path", () => {
    expect(normalizeURL("https://blog.boot.dev")).toBe("blog.boot.dev");
  });

  it("should handle URLs without path but with trailing slash", () => {
    expect(normalizeURL("https://blog.boot.dev/")).toBe("blog.boot.dev");
  });

  // Edge cases
  it("should handle URLs with multiple www prefixes", () => {
    expect(normalizeURL("https://www.www.blog.boot.dev/path")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should handle URLs with username:password", () => {
    expect(normalizeURL("https://user:pass@blog.boot.dev/path")).toBe(
      "blog.boot.dev/path"
    );
  });

  it("should handle complex URLs with multiple components", () => {
    expect(
      normalizeURL(
        "https://user:pass@www.blog.boot.dev:3000/path/to/resource?query=1&param=2#section"
      )
    ).toBe("blog.boot.dev:3000/path/to/resource");
  });
});

test("getH1FromHTML basic", () => {
  const inputBody = `<html><body><h1>Test Title</h1></body></html>`;
  const actual = getH1FromHTML(inputBody);
  const expected = "Test Title";
  expect(actual).toEqual(expected);
});

test("getFirstParagraphFromHTML main priority", () => {
  const inputBody = `
    <html><body>
      <p>Outside paragraph.</p>
      <main>
        <p>Main paragraph.</p>
      </main>
    </body></html>
  `;
  const actual = getFirstParagraphFromHTML(inputBody);
  const expected = "Main paragraph.";
  console.log(actual);
  expect(actual).toEqual(expected);
});

describe("getURLsFromHTML", () => {
  test("getURLsFromHTML absolute", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body><a href="https://blog.boot.dev"><span>Boot.dev</span></a></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = ["https://blog.boot.dev"];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML relative to absolute", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body><a href="/path"><span>Path</span></a></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = ["https://blog.boot.dev/path"];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML relative path", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body><a href="path/to/resource"><span>Resource</span></a></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = ["https://blog.boot.dev/path/to/resource"];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML current directory relative", () => {
    const inputURL = "https://blog.boot.dev/path";
    const inputBody = `<html><body><a href="./to/resource"><span>Resource</span></a></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = ["https://blog.boot.dev/path/to/resource"];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML parent directory relative", () => {
    const inputURL = "https://blog.boot.dev/path/to";
    const inputBody = `<html><body><a href="../resource"><span>Resource</span></a></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = ["https://blog.boot.dev/path/resource"];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML multiple links", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body>
      <a href="https://blog.boot.dev">Home</a>
      <a href="/about">About</a>
      <a href="contact">Contact</a>
    </body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = [
      "https://blog.boot.dev",
      "https://blog.boot.dev/about",
      "https://blog.boot.dev/contact",
    ];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML with query parameters", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body><a href="/search?q=javascript&page=1">Search</a></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = ["https://blog.boot.dev/search?q=javascript&page=1"];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML with fragments", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body><a href="/page#section">Section</a></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = ["https://blog.boot.dev/page#section"];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML no links", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body><p>No links here</p></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected: string[] = [];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML empty HTML", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = "";

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected: string[] = [];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML malformed HTML", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body><a href="https://blog.boot.dev">Valid</a><a href="relative">Also valid</a><p>Unclosed tag<a href="/incomplete`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = [
      "https://blog.boot.dev",
      "https://blog.boot.dev/relative",
    ];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML protocol relative URLs", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `<html><body><a href="//example.com/path">External</a></body></html>`;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = ["https://example.com/path"];

    expect(actual).toEqual(expected);
  });

  test("getURLsFromHTML nested in complex HTML", () => {
    const inputURL = "https://example.com";
    const inputBody = `
      <html>
        <head><title>Test</title></head>
        <body>
          <header><a href="/">Home</a></header>
          <main>
            <article>
              <p>Check out <a href="/blog">our blog</a> and <a href="https://external.com">external site</a></p>
              <nav>
                <a href="/category/tech">Tech</a>
                <a href="../category/news">News</a>
              </nav>
            </article>
          </main>
          <footer><a href="/contact">Contact</a></footer>
        </body>
      </html>
    `;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = [
      "https://example.com/",
      "https://example.com/blog",
      "https://external.com",
      "https://example.com/category/tech",
      "https://example.com/category/news",
      "https://example.com/contact",
    ];

    expect(actual).toEqual(expected);
  });
});

describe("extractPageData", () => {
  test("extractPageData basic", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `
      <html><body>
        <h1>Test Title</h1>
        <p>This is the first paragraph.</p>
        <a href="/link1">Link 1</a>
        <img src="/image1.jpg" alt="Image 1">
      </body></html>
    `;

    const actual = extractPageData(inputBody, inputURL);
    const expected = {
      url: "https://blog.boot.dev",
      h1: "Test Title",
      first_paragraph: "This is the first paragraph.",
      outgoing_links: ["https://blog.boot.dev/link1"],
      image_urls: ["https://blog.boot.dev/image1.jpg"],
    };

    expect(actual).toEqual(expected);
  });

  test("extractPageData with no h1", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `
      <html><body>
        <p>This is the first paragraph.</p>
        <a href="/link1">Link 1</a>
        <img src="/image1.jpg" alt="Image 1">
      </body></html>
    `;

    const actual = extractPageData(inputBody, inputURL);
    const expected = {
      url: "https://blog.boot.dev",
      h1: "",
      first_paragraph: "This is the first paragraph.",
      outgoing_links: ["https://blog.boot.dev/link1"],
      image_urls: ["https://blog.boot.dev/image1.jpg"],
    };

    expect(actual).toEqual(expected);
  });

  test("extractPageData with no paragraph", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `
      <html><body>
        <h1>Test Title</h1>
        <a href="/link1">Link 1</a>
        <img src="/image1.jpg" alt="Image 1">
      </body></html>
    `;

    const actual = extractPageData(inputBody, inputURL);
    const expected = {
      url: "https://blog.boot.dev",
      h1: "Test Title",
      first_paragraph: "",
      outgoing_links: ["https://blog.boot.dev/link1"],
      image_urls: ["https://blog.boot.dev/image1.jpg"],
    };

    expect(actual).toEqual(expected);
  });

  test("extractPageData with no links or images", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `
      <html><body>
        <h1>Test Title</h1>
        <p>This is the first paragraph.</p>
      </body></html>
    `;

    const actual = extractPageData(inputBody, inputURL);
    const expected = {
      url: "https://blog.boot.dev",
      h1: "Test Title",
      first_paragraph: "This is the first paragraph.",
      outgoing_links: [],
      image_urls: [],
    };

    expect(actual).toEqual(expected);
  });

  test("extractPageData with absolute URLs", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `
      <html><body>
        <h1>Test Title</h1>
        <p>This is the first paragraph.</p>
        <a href="https://external.com/link1">External Link</a>
        <img src="https://cdn.example.com/image1.jpg" alt="Image 1">
      </body></html>
    `;

    const actual = extractPageData(inputBody, inputURL);
    const expected = {
      url: "https://blog.boot.dev",
      h1: "Test Title",
      first_paragraph: "This is the first paragraph.",
      outgoing_links: ["https://external.com/link1"],
      image_urls: ["https://cdn.example.com/image1.jpg"],
    };

    expect(actual).toEqual(expected);
  });

  test("extractPageData with main tag priority for paragraph", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `
      <html><body>
        <h1>Test Title</h1>
        <p>Outside paragraph.</p>
        <main>
          <p>Main paragraph.</p>
        </main>
        <a href="/link1">Link 1</a>
        <img src="/image1.jpg" alt="Image 1">
      </body></html>
    `;

    const actual = extractPageData(inputBody, inputURL);
    const expected = {
      url: "https://blog.boot.dev",
      h1: "Test Title",
      first_paragraph: "Main paragraph.",
      outgoing_links: ["https://blog.boot.dev/link1"],
      image_urls: ["https://blog.boot.dev/image1.jpg"],
    };

    expect(actual).toEqual(expected);
  });

  test("extractPageData with empty HTML", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = "";

    const actual = extractPageData(inputBody, inputURL);
    const expected = {
      url: "https://blog.boot.dev",
      h1: "",
      first_paragraph: "",
      outgoing_links: [],
      image_urls: [],
    };

    expect(actual).toEqual(expected);
  });

  test("extractPageData with malformed HTML", () => {
    const inputURL = "https://blog.boot.dev";
    const inputBody = `
      <html><body>
        <h1>Test Title</h1>
        <p>Unclosed paragraph
        <a href="/link1">Link 1</a>
        <img src="/image1.jpg" alt="Image 1">
      </body></html>
    `;

    const actual = extractPageData(inputBody, inputURL);
    const expected = {
      url: "https://blog.boot.dev",
      h1: "Test Title",
      first_paragraph: "Unclosed paragraph\n        Link 1",
      outgoing_links: ["https://blog.boot.dev/link1"],
      image_urls: ["https://blog.boot.dev/image1.jpg"],
    };

    expect(actual).toEqual(expected);
  });
});

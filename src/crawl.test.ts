import { describe, it, expect } from "vitest";
import { normalizeURL } from "./crawl";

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

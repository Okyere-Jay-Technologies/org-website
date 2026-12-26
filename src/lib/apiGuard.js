/**
 * Guards API routes against wrong method and oversized bodies.
 * Returns true if the request should proceed, writes the error response and returns false otherwise.
 */
export function guardPost(req, res, { maxBytes = 1024 * 50 } = {}) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "Method not allowed." });
    return false;
  }
  const contentLength = parseInt(req.headers["content-length"] ?? "0", 10);
  if (contentLength > maxBytes) {
    res.status(413).json({ error: "Request too large." });
    return false;
  }
  return true;
}

// Answers only for www.vangababa.eu: sends every address to the same page on vangababa.eu, for good.
export default {
  fetch(request) {
    const url = new URL(request.url);
    url.protocol = "https:";
    url.hostname = "vangababa.eu";
    url.port = "";
    return new Response(null, { status: 301, headers: { Location: url.href, "Cache-Control": "public, max-age=3600" } });
  },
};

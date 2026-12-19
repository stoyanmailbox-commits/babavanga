// "/" → "/bg/" (or "/en/" if the browser prefers English). Static export has no
// server redirects, so this is a tiny inline script with a plain link fallback.
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function Root() {
  const js = `(function(){var l=(navigator.languages||[navigator.language||'bg']).join(',').toLowerCase();var p=/(^|,)bg/.test(l)||!/(^|,)en/.test(l)?'bg':'en';try{var s=localStorage.getItem('bv-lang');if(s==='bg'||s==='en')p=s}catch(e){}location.replace('${base}/'+p+'/')})()`;
  return (
    <main style={{ padding: 24, fontFamily: "system-ui" }}>
      <script dangerouslySetInnerHTML={{ __html: js }} />
      <p>
        <a href={`${base}/bg/`}>Към сайта на български</a> · <a href={`${base}/en/`}>Continue in English</a>
      </p>
    </main>
  );
}

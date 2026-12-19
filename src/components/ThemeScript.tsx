// Runs before first paint: applies saved theme, else the OS preference. No flash.
export function ThemeScript() {
  const js = `(function(){try{var t=localStorage.getItem('bv-theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}

/**
 * Applies the saved (or system) colour mode before first paint so pages never
 * flash light-then-dark. Rendered in <head> of the root layout.
 */
export function ThemeScript() {
  const code = `(function(){try{var k='cha-theme';var s=localStorage.getItem(k);var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;var e=document.documentElement;e.classList.toggle('dark',d);e.style.colorScheme=d?'dark':'light';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#081226':'#12308F');}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

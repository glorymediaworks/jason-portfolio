/* Loads the words and lists from the content folder. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const filePath = p => /^https?:/.test(p) ? p : String(p).replace(/^\/+/, '');      // works in a sub-folder address too
function loadContent(names){
  if (location.protocol === 'file:') {
    document.body.innerHTML = '<p style="font:18px/1.6 sans-serif;padding:15vh 8vw">To see the site on this computer, double-click <b>Preview website.bat</b> in the Jason Portfolio folder.</p>';
    return new Promise(() => {});
  }
  return Promise.all(names.map(n => fetch(`content/${n}.json`, {cache:'no-cache'})
    .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
    .catch(e => { console.error(`content/${n}.json could not be read`, e); return null; })
    .then(d => [n, n === 'site' ? d || {} : Array.isArray(d) ? d : []])
  )).then(Object.fromEntries);
}

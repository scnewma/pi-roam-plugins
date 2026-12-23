// Classic head script: no plugin host or page bundle is available signed out.
export const source = String.raw`(() => {
 if (location.protocol !== 'https:' || !(navigator.standalone || window.matchMedia('(display-mode: standalone)').matches)) return;

 // Compare raw text, not a URL parser's normalized path/authority. Pi 1.10:
 // UUIDv7 person, dot, 16 random bytes in unpadded base64url.
 const prefix = location.origin + '/_pi-roam/sign-in/link/#';
 const fragment = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[A-Za-z0-9_-]{21}[AQgw]$/;
 function valid(text) {
  return text.startsWith(prefix) && fragment.test(text.slice(prefix.length));
 }

 function mount() {
  const title = document.querySelector('.pi-roam-signed-out h1');
  if (!title) return;
  observer.disconnect();
  const box = document.createElement('section');
  box.style.marginTop = '1rem';
  const label = document.createElement('label');
  label.textContent = 'Paste a fresh device link you made yourself for ' + location.host + '.';
  label.style.overflowWrap = 'anywhere';
  const input = document.createElement('input');
  input.type = 'password';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.autocapitalize = 'off';
  input.placeholder = 'Device link';
  input.style.display = 'block';
  input.style.width = '100%';
  input.style.marginBlock = '0.5rem';
  label.append(input);
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Sign in here';
  for (const control of [input, button]) {
   control.style.fontSize = '16px';
   control.style.minHeight = '44px';
   control.style.borderRadius = '8px';
   control.style.paddingInline = '12px';
  }
  const error = document.createElement('div');
  error.setAttribute('role', 'alert');
  function clear() {
   input.value = '';
   button.disabled = true;
  }
  function reject() {
   clear();
   error.textContent = 'Use the complete link from Sign in another device on this Pi.';
  }
  // Inspect only a user paste, before single-line inputs can strip newlines.
  input.addEventListener('paste', event => {
   event.preventDefault();
   const text = event.clipboardData?.getData('text/plain') || '';
   if (!valid(text)) return reject();
   error.textContent = '';
   input.value = text;
   button.disabled = false;
  });
  input.addEventListener('input', clear);
  window.addEventListener('pagehide', clear);
  button.addEventListener('click', () => {
   const link = input.value;
   clear();
   if (!valid(link)) return reject();
   location.replace(link);
  });
  clear();
  box.append(label, error, button);
  title.parentElement.append(box);
 }
 // React renders the signed-out view after the head script runs.
 const observer = new MutationObserver(mount);
 observer.observe(document.documentElement, { childList: true, subtree: true });
 mount();
})();`;

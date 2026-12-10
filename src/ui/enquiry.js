/** Netlify Forms submission (works without JS too via the native POST). */
export function initEnquiry() {
  const form = document.getElementById('enquiry'), status = document.getElementById('form-status');
  if (!form || form.dataset.bound) return; form.dataset.bound = '1';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true; status.className = 'status'; status.textContent = 'Sending…';
    try {
      const body = new URLSearchParams(new FormData(form)).toString();
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      if (!res.ok) throw new Error(String(res.status));
      form.reset(); status.className = 'status ok'; status.textContent = 'Thank you. Our team will be in touch shortly.';
    } catch {
      status.className = 'status err'; status.textContent = 'Could not send right now. Please try again or call our sales office.';
    } finally { btn.disabled = false; }
  });
}

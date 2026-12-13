// Optional shared counter. Set these values after creating the Supabase project.
// The key is the project's public anon key; never put a service-role key here.
window.SHARK_COUNTER = {
  url: 'https://wevdzzamgpogqoyebfeo.supabase.co',
  anonKey: 'sb_publishable_uIHjJ9BTi29NCQuVzSutYw_txQzt3dB',
};

// Optional email forwarding for Shark ID feedback (in addition to Supabase).
// Uses FormSubmit by default for emailTo (first submission sends a 1-time
// confirmation email to that address). You can also use formspreeUrl or web3formsKey.
window.SHARK_FEEDBACK = {
  emailTo: 'theoddbuttons@gmail.com',
  formspreeUrl: '',
  web3formsKey: '',
};

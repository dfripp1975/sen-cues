/* Contact page: preselect the topic from ?topic= and show the organisation field for partners. */
(function () {
  const sel = document.getElementById('c-topic');
  const org = document.getElementById('org-field');
  if (!sel) return;
  const topic = new URLSearchParams(location.search).get('topic');
  if (topic && sel.querySelector(`option[value="${CSS.escape(topic)}"]`)) sel.value = topic;
  const sync = () => { org.hidden = sel.value !== 'partner'; };
  sel.addEventListener('change', sync);
  sync();
})();

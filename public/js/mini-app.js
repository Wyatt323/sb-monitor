(() => {
  const tg = window.Telegram?.WebApp;
  if (tg) {
    tg.ready();
    tg.expand();
    tg.setHeaderColor('#08131f');
    tg.setBackgroundColor('#08131f');
    document.getElementById('closeButton').addEventListener('click', () => tg.close());
  } else {
    document.getElementById('closeButton').style.display = 'none';
  }

  const state = { subscriptions: [] };
  const input = document.getElementById('keywordInput');
  const form = document.getElementById('keywordForm');
  const list = document.getElementById('keywordList');
  const empty = document.getElementById('emptyState');
  const badge = document.getElementById('countBadge');
  const message = document.getElementById('formMessage');
  const toast = document.getElementById('toast');
  let toastTimer;

  function initData() {
    return tg?.initData || new URLSearchParams(location.search).get('initData') || '';
  }
  async function request(path, options = {}) {
    const response = await fetch(`/api/mini-app${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': initData(), ...(options.headers || {}) },
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || '请求失败');
    return data.data;
  }
  function showToast(text) {
    toast.textContent = text; toast.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }
  function escapeHtml(value) {
    const div = document.createElement('div'); div.textContent = value ?? ''; return div.innerHTML;
  }
  function render() {
    badge.textContent = state.subscriptions.length;
    empty.style.display = state.subscriptions.length ? 'none' : 'block';
    list.innerHTML = state.subscriptions.map((sub) => `
      <article class="keyword-item">
        <div class="keyword-icon">⌕</div>
        <div class="keyword-text">${escapeHtml(sub.keyword1 || sub.rule || '')}</div>
        <div class="keyword-time">持续监听</div>
        <button class="delete-button" data-id="${sub.id}" aria-label="删除关键词">×</button>
      </article>`).join('');
    list.querySelectorAll('.delete-button').forEach((button) => button.addEventListener('click', () => removeKeyword(button.dataset.id)));
  }
  async function load() {
    try {
      const data = await request('/me');
      state.subscriptions = data.subscriptions || [];
      document.getElementById('userName').textContent = data.user.first_name || data.user.username || 'Telegram 用户';
      render();
    } catch (error) {
      message.textContent = error.message;
      input.disabled = true; document.getElementById('addButton').disabled = true;
    }
  }
  async function addKeyword(event) {
    event.preventDefault();
    const keyword = input.value.trim();
    if (!keyword) { message.textContent = '请输入关键词'; input.focus(); return; }
    message.textContent = ''; document.getElementById('addButton').disabled = true;
    try {
      const sub = await request('/keywords', { method: 'POST', body: JSON.stringify({ keyword }) });
      state.subscriptions.unshift(sub); input.value = ''; render(); showToast('关键词已添加');
    } catch (error) { message.textContent = error.message; }
    finally { document.getElementById('addButton').disabled = false; }
  }
  async function removeKeyword(id) {
    try { await request(`/keywords/${id}`, { method: 'DELETE' }); state.subscriptions = state.subscriptions.filter((sub) => String(sub.id) !== String(id)); render(); showToast('关键词已删除'); }
    catch (error) { showToast(error.message); }
  }
  document.getElementById('helpButton').addEventListener('click', () => showToast('关键词命中标题、摘要或正文后，会通过 Telegram 推送给你。'));
  form.addEventListener('submit', addKeyword);
  load();
})();

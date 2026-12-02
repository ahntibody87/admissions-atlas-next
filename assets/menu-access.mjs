// This verifies entry in the browser for the public GitHub Pages prototype.
const salt = 'fa47b3f6ad58b945ae6cb96793b7e1bb';
const digest = 'cc897bbd8c127d2a484b32239ce936ebec7f982c9c090225df37d2831efaabf1';
const iterations = 210000;
const storageKey = 'ataa-menu-entry';
let entered = false;
let dialog;
let currentRequest;

export function hasMenuEntry() {
  if (entered) return true;
  try {
    return sessionStorage.getItem(storageKey) === digest;
  } catch {
    return false;
  }
}

async function verifyPassword(password) {
  const bytes = hex => Uint8Array.from(hex.match(/../g), value => Number.parseInt(value, 16));
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']
  );
  const derived = new Uint8Array(await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: bytes(salt), iterations, hash: 'SHA-256',
  }, key, 256));
  const expected = bytes(digest);
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= derived[i] ^ expected[i];
  return difference === 0;
}

function createDialog() {
  const element = document.createElement('dialog');
  element.id = 'access-dialog';
  element.setAttribute('aria-labelledby', 'access-title');
  element.setAttribute('aria-describedby', 'access-description');
  element.innerHTML = `<form>
    <h2 id="access-title">비밀번호 입력</h2>
    <p id="access-description"></p>
    <label for="access-password">비밀번호</label>
    <input id="access-password" name="password" type="password" autocomplete="current-password" maxlength="128" required autofocus aria-describedby="access-error">
    <p id="access-error" role="alert"></p>
    <div class="access-actions">
      <button id="access-cancel" type="button">취소</button>
      <button id="access-submit" type="submit">들어가기</button>
    </div>
  </form>`;
  document.body.append(element);
  const form = element.querySelector('form');
  const input = form.elements.password;
  const message = form.querySelector('#access-error');
  const submit = form.querySelector('#access-submit');
  const clearError = () => {
    message.textContent = '';
    input.removeAttribute('aria-invalid');
  };
  const cancel = () => {
    const onCancel = currentRequest?.onCancel;
    closeMenuEntry();
    onCancel?.();
  };
  input.addEventListener('input', clearError);
  element.querySelector('#access-cancel').addEventListener('click', cancel);
  element.addEventListener('cancel', event => {
    event.preventDefault();
    cancel();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const request = currentRequest;
    if (!request || submit.disabled) return;
    clearError();
    submit.disabled = true;
    try {
      const valid = await verifyPassword(input.value);
      if (currentRequest !== request) return;
      if (!valid) {
        input.setAttribute('aria-invalid', 'true');
        message.textContent = '비밀번호가 올바르지 않습니다.';
        input.focus();
        input.select();
        return;
      }
      entered = true;
      try { sessionStorage.setItem(storageKey, digest); } catch {}
      closeMenuEntry();
      request.onEnter();
    } catch {
      if (currentRequest === request) {
        message.textContent = '비밀번호를 확인하지 못했습니다. 새로고침한 뒤 다시 시도해 주세요.';
      }
    } finally {
      if (currentRequest === request) submit.disabled = false;
    }
  });
  return { element, form, input, submit, clearError };
}

export function isMenuEntryOpen() {
  return dialog?.element.open === true;
}

export function closeMenuEntry() {
  currentRequest = null;
  if (!dialog) return;
  dialog.form.reset();
  dialog.clearError();
  dialog.submit.disabled = false;
  if (dialog.element.open) dialog.element.close();
}

export function requestMenuEntry(label, onEnter, onCancel) {
  if (hasMenuEntry()) {
    onEnter();
    return;
  }
  dialog ??= createDialog();
  closeMenuEntry();
  currentRequest = { onEnter, onCancel };
  dialog.element.querySelector('#access-description').textContent = label + '에 들어가려면 비밀번호를 입력하세요.';
  dialog.element.showModal();
  dialog.input.focus();
}

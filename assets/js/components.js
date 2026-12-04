(function () {
  let toastTimer;
  let returnFocusTo = null;
  let backgroundInertState = [];

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.add('hidden'), 3200);
  }

  function openDialog(dialog) {
    if (!dialog) return;
    returnFocusTo = document.activeElement;
    backgroundInertState = Array.from(document.body.children)
      .filter((element) => element !== dialog)
      .map((element) => ({ element, wasInert: element.inert }));
    backgroundInertState.forEach(({ element }) => { element.inert = true; });
    dialog.classList.remove('hidden');
    document.body.classList.add('dialog-open');
    const firstInput = dialog.querySelector('input, button, select, textarea');
    if (firstInput) firstInput.focus();
  }

  function closeDialog(dialog) {
    if (!dialog || dialog.classList.contains('hidden')) return;
    dialog.classList.add('hidden');
    document.body.classList.remove('dialog-open');
    backgroundInertState.forEach(({ element, wasInert }) => { element.inert = wasInert; });
    backgroundInertState = [];
    if (returnFocusTo && typeof returnFocusTo.focus === 'function') returnFocusTo.focus();
    returnFocusTo = null;
  }

  document.addEventListener('keydown', (event) => {
    const dialog = document.querySelector('[role="dialog"]:not(.hidden)');
    if (!dialog) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (window.App) window.App.closeActiveModal();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(dialog.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'))
      .filter((element) => !element.closest('.hidden'));
    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.UIComponents = { showToast, openDialog, closeDialog };
}());

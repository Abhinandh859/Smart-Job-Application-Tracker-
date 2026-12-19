
'use strict';

const STORAGE_KEY = 'careertrack_applications_v1';
const $ = (id) => document.getElementById(id);

const form = $('applicationForm');
const dialog = $('applicationDialog');

let applications = loadApplications();
let toastTimer;

function loadApplications() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    return Array.isArray(saved)
      ? saved.filter(isValidApplication)
      : [];
  } catch (error) {
    console.warn('Could not read saved applications:', error);
    return [];
  }
}

function isValidApplication(item) {
  return item &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.company === 'string';
}

function persist() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(applications)
  );
}

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function dateLabel(value) {
  if (!value) return '—';

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
}

function showToast(message) {
  const toast = $('toast');

  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2600);
}

function statusClass(status) {
  return `status-${String(status).toLowerCase()}`;
}

function render() {
  const query = $('searchInput').value.trim().toLowerCase();
  const filter = $('statusFilter').value;
  const sort = $('sortSelect').value;

  const visible = applications.filter((app) => {
    const matchesQuery = [
      app.title,
      app.company,
      app.location,
      app.notes
    ].some((value) =>
      String(value || '').toLowerCase().includes(query)
    );

    return matchesQuery &&
      (filter === 'all' || app.status === filter);
  });

  visible.sort((a, b) => {
    if (sort === 'company') {
      return a.company.localeCompare(b.company);
    }

    if (sort === 'oldest') {
      return a.dateApplied.localeCompare(b.dateApplied);
    }

    return b.dateApplied.localeCompare(a.dateApplied);
  });

  $('totalCount').textContent = applications.length;

  $('progressCount').textContent =
    applications.filter(a =>
      ['Applied', 'Interview'].includes(a.status)
    ).length;

  $('interviewCount').textContent =
    applications.filter(a => a.status === 'Interview').length;

  $('offerCount').textContent =
    applications.filter(a => a.status === 'Offer').length;

  $('resultCount').textContent =
    `Showing ${visible.length} of ${applications.length} application${applications.length === 1 ? '' : 's'}`;

  $('emptyState').style.display =
    visible.length ? 'none' : 'block';

  $('applicationsBody').innerHTML = visible.map(app => `
    <tr>
      <td>
        ${escapeHTML(app.title)}
        ${app.location
          ? `<div class="sub-cell">${escapeHTML(app.location)}</div>`
          : ''}
      </td>

      <td>
        <div class="company-cell">
          <span class="company-logo">
            ${escapeHTML(app.company.trim().charAt(0).toUpperCase() || '?')}
          </span>
          <span class="company-name">
            ${escapeHTML(app.company)}
          </span>
        </div>
      </td>

      <td>${dateLabel(app.dateApplied)}</td>

      <td>
        <span class="status-pill ${statusClass(app.status)}">
          ${escapeHTML(app.status)}
        </span>
      </td>

      <td>${escapeHTML(app.nextStep || '—')}</td>

      <td>
        <div class="action-menu">
          <button class="icon-button"
            data-action="edit"
            data-id="${escapeHTML(app.id)}"
            aria-label="Edit ${escapeHTML(app.title)}"
            title="Edit">✎</button>

          <button class="icon-button"
            data-action="delete"
            data-id="${escapeHTML(app.id)}"
            aria-label="Delete ${escapeHTML(app.title)}"
            title="Delete">⌫</button>
        </div>
      </td>
    </tr>
  `).join('');

  renderUpcoming();
}

function renderUpcoming() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcoming = applications
    .filter(app =>
      app.interviewDate &&
      app.status === 'Interview' &&
      new Date(`${app.interviewDate}T00:00:00`) >= today
    )
    .sort((a, b) =>
      a.interviewDate.localeCompare(b.interviewDate)
    )
    .slice(0, 4);

  $('upcomingList').innerHTML = upcoming.length
    ? upcoming.map(app => {
        const date = new Date(`${app.interviewDate}T00:00:00`);

        return `
          <div class="upcoming-item">
            <div class="date-block">
              <strong>${date.getDate()}</strong>
              <small>${date.toLocaleDateString(undefined, {
                month: 'short'
              })}</small>
            </div>

            <div class="upcoming-info">
              <strong>${escapeHTML(app.title)}</strong>
              <small>
                ${escapeHTML(app.company)} ·
                ${date.toLocaleDateString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric'
                })}
              </small>
            </div>
          </div>
        `;
      }).join('')
    : '<div class="upcoming-empty">No upcoming interviews yet. Add an interview date to see it here.</div>';
}

function openNewDialog() {
  form.reset();

  $('applicationId').value = '';
  $('dialogTitle').textContent = 'Add application';

  $('dateApplied').value =
    new Date().toISOString().slice(0, 10);

  $('status').value = 'Applied';

  dialog.showModal();
  $('jobTitle').focus();
}

function openEditDialog(id) {
  const app = applications.find(item => item.id === id);

  if (!app) return;

  $('applicationId').value = app.id;
  $('dialogTitle').textContent = 'Edit application';

  $('jobTitle').value = app.title;
  $('company').value = app.company;
  $('location').value = app.location || '';
  $('dateApplied').value = app.dateApplied;
  $('status').value = app.status;
  $('interviewDate').value = app.interviewDate || '';
  $('nextStep').value = app.nextStep || '';
  $('jobUrl').value = app.jobUrl || '';
  $('notes').value = app.notes || '';

  dialog.showModal();
}

function closeDialog() {
  dialog.close();
}

function handleSave(event) {
  event.preventDefault();

  if (!form.reportValidity()) return;

  const id = $('applicationId').value ||
    (crypto.randomUUID
      ? crypto.randomUUID()
      : `app-${Date.now()}-${Math.random().toString(16).slice(2)}`);

  const existing = applications.find(app => app.id === id);

  const record = {
    id,
    title: $('jobTitle').value.trim(),
    company: $('company').value.trim(),
    location: $('location').value.trim(),
    dateApplied: $('dateApplied').value,
    status: $('status').value,
    interviewDate: $('interviewDate').value,
    nextStep: $('nextStep').value.trim(),
    jobUrl: $('jobUrl').value.trim(),
    notes: $('notes').value.trim(),
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    applications = applications.map(app =>
      app.id === id ? record : app
    );
  } else {
    applications.unshift(record);
  }

  persist();
  render();
  closeDialog();

  showToast(
    existing
      ? 'Application updated.'
      : 'Application added.'
  );
}

function handleTableAction(event) {
  const button = event.target.closest('button[data-action]');

  if (!button) return;

  const { action, id } = button.dataset;

  if (action === 'edit') {
    openEditDialog(id);
  }

  if (action === 'delete') {
    const app = applications.find(item => item.id === id);

    if (!app || !confirm(
      `Delete the application for ${app.title} at ${app.company}?`
    )) return;

    applications = applications.filter(item => item.id !== id);

    persist();
    render();
    showToast('Application deleted.');
  }
}

function exportJSON() {
  const blob = new Blob(
    [JSON.stringify(applications, null, 2)],
    { type: 'application/json' }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download =
    `careertrack-applications-${new Date().toISOString().slice(0, 10)}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);

  showToast('Your data has been exported.');
}

async function importJSON(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  try {
    const parsed = JSON.parse(await file.text());

    if (
      !Array.isArray(parsed) ||
      !parsed.every(isValidApplication)
    ) {
      throw new Error(
        'The file format is not a CareerTrack application export.'
      );
    }

    const existingIds = new Set(
      applications.map(app => app.id)
    );

    const incoming = parsed.map(item =>
      existingIds.has(item.id)
        ? {
            ...item,
            id: `${item.id}-import-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`
          }
        : item
    );

    applications = [...incoming, ...applications];

    persist();
    render();

    showToast(`${incoming.length} application(s) imported.`);
  } catch (error) {
    alert(`Import failed: ${error.message}`);
  } finally {
    event.target.value = '';
  }
}

// Initialize application

$('todayLabel').textContent =
  new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

$('addTopButton').addEventListener('click', openNewDialog);
$('addPanelButton').addEventListener('click', openNewDialog);
$('emptyAddButton').addEventListener('click', openNewDialog);

$('closeDialog').addEventListener('click', closeDialog);
$('cancelDialog').addEventListener('click', closeDialog);

form.addEventListener('submit', handleSave);

$('applicationsBody').addEventListener(
  'click',
  handleTableAction
);

$('searchInput').addEventListener('input', render);
$('statusFilter').addEventListener('change', render);
$('sortSelect').addEventListener('change', render);

$('exportButton').addEventListener('click', exportJSON);
$('importFile').addEventListener('change', importJSON);

dialog.addEventListener('click', event => {
  if (event.target === dialog) closeDialog();
});

render();

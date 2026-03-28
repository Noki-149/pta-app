/* =========== Storage =========== */
const Storage = {
  getSchedules: () => JSON.parse(localStorage.getItem('pta_schedules')) || [],
  saveSchedules: (schedules) => localStorage.setItem('pta_schedules', JSON.stringify(schedules)),
  getTemplates: () => {
    const defaultTemplates = [
      { id: '1', name: '定例役員会', location: '会議室', memo: '前月の報告と次月の予定確認' },
      { id: '2', name: 'PTA総会', location: '体育館', memo: '総会資料持参' },
      { id: '3', name: '広報委員会', location: '図書室', memo: '広報誌の編集作業' }
    ];
    return JSON.parse(localStorage.getItem('pta_templates')) || defaultTemplates;
  }
};

/* =========== State =========== */
let schedules = [];
let templates = [];
let searchText = '';
let currentDate = new Date();
let currentLogDate = new Date();

/* =========== Elements =========== */
let els = {};

document.addEventListener('DOMContentLoaded', () => {
  schedules = Storage.getSchedules();
  templates = Storage.getTemplates();

  els = {
    navItems: document.querySelectorAll('.nav-item'),
    views: document.querySelectorAll('.view'),
    addBtn: document.getElementById('add-btn'),
    modalOverlay: document.getElementById('modal-overlay'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    modalTitle: document.getElementById('modal-title'),
    saveBtn: document.getElementById('save-btn'),
    
    // Form Elements
    scheduleForm: document.getElementById('schedule-form'),
    templateSelect: document.getElementById('template-select'),
    eventId: document.getElementById('event-id'),
    eventDate: document.getElementById('event-date'),
    eventName: document.getElementById('event-name'),
    eventLocation: document.getElementById('event-location'),
    eventMemo: document.getElementById('event-memo'),
    eventParticipants: document.getElementById('event-participants'),
    eventTags: document.getElementById('event-tags'),
    
    completionSection: document.getElementById('completion-section'),
    eventIsCompleted: document.getElementById('event-is-completed'),
    postRecordingFields: document.getElementById('post-recording-fields'),
    eventImplementation: document.getElementById('event-implementation'),
    eventTime: document.getElementById('event-time'),
    eventHandover: document.getElementById('event-handover'),
    
    // View Containers
    viewList: document.getElementById('view-list'),
    searchInput: document.getElementById('search-input'),
    
    // Calendar
    prevMonth: document.getElementById('prev-month'),
    nextMonth: document.getElementById('next-month'),
    calendarMonthYear: document.getElementById('calendar-month-year'),
    calendarDays: document.getElementById('calendar-days'),
    
    // Log View
    logMonthYear: document.getElementById('log-month-year'),
    prevLogMonth: document.getElementById('prev-log-month'),
    nextLogMonth: document.getElementById('next-log-month'),
    monthlyTimeTotal: document.getElementById('monthly-time-total'),
    logList: document.getElementById('log-list')
  };

  initApp();
});

function initApp() {
  bindNav();
  bindModal();
  bindForm();
  populateTemplates();
  renderList();
  renderCalendar();
  renderLog();
  
  els.searchInput.addEventListener('input', (e) => {
    searchText = e.target.value.trim().toLowerCase();
    renderList();
  });
}

function bindNav() {
  els.navItems.forEach(item => {
    item.addEventListener('click', () => {
      els.navItems.forEach(n => n.classList.remove('active'));
      els.views.forEach(v => v.classList.remove('active'));
      
      item.classList.add('active');
      const viewId = `view-${item.dataset.view}`;
      document.getElementById(viewId).classList.add('active');
      if (viewId === 'view-calendar') renderCalendar();
      if (viewId === 'view-log') renderLog();
    });
  });

  els.prevMonth.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
  });
  els.nextMonth.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
  });

  els.prevLogMonth.addEventListener('click', () => {
    currentLogDate.setMonth(currentLogDate.getMonth() - 1);
    renderLog();
  });
  els.nextLogMonth.addEventListener('click', () => {
    currentLogDate.setMonth(currentLogDate.getMonth() + 1);
    renderLog();
  });
}

function bindModal() {
  els.addBtn.addEventListener('click', () => openModal());
  els.closeModalBtn.addEventListener('click', closeModal);
  els.modalOverlay.addEventListener('click', (e) => {
    if (e.target === els.modalOverlay) closeModal();
  });
  
  els.eventIsCompleted.addEventListener('change', (e) => {
    if (e.target.checked) {
      els.postRecordingFields.classList.remove('hidden');
    } else {
      els.postRecordingFields.classList.add('hidden');
    }
  });

  els.templateSelect.addEventListener('change', (e) => {
    const tId = e.target.value;
    if (!tId) return;
    const template = templates.find(t => t.id === tId);
    if (template) {
      els.eventName.value = template.name || '';
      els.eventLocation.value = template.location || '';
      els.eventMemo.value = template.memo || '';
    }
  });
}

function bindForm() {
  els.saveBtn.addEventListener('click', () => {
    if (!els.scheduleForm.checkValidity()) {
      els.scheduleForm.reportValidity();
      return;
    }

    const isCompleted = els.eventIsCompleted.checked;
    
    const newEvent = {
      id: els.eventId.value || Date.now().toString(),
      date: els.eventDate.value,
      name: els.eventName.value,
      location: els.eventLocation.value,
      memo: els.eventMemo.value,
      participants: els.eventParticipants.value,
      tags: els.eventTags.value.split(',').map(t => t.trim()).filter(t => t),
      isCompleted: isCompleted,
      implementation: isCompleted ? els.eventImplementation.value : '',
      timeRequired: isCompleted ? (parseInt(els.eventTime.value) || 0) : 0,
      handover: isCompleted ? els.eventHandover.value : ''
    };

    if (els.eventId.value) {
      const idx = schedules.findIndex(s => s.id === newEvent.id);
      if (idx !== -1) schedules[idx] = newEvent;
    } else {
      schedules.push(newEvent);
    }

    Storage.saveSchedules(schedules);
    closeModal();
    renderList();
    renderCalendar();
    renderLog();
  });
}

function openModal(scheduleId = null) {
  els.scheduleForm.reset();
  els.eventId.value = '';
  els.postRecordingFields.classList.add('hidden');
  els.completionSection.classList.add('hidden');
  els.modalTitle.textContent = '予定の登録';
  els.templateSelect.value = '';

  if (scheduleId) {
    const s = schedules.find(s => s.id === scheduleId);
    if (s) {
      els.modalTitle.textContent = '予定の編集';
      els.eventId.value = s.id;
      els.eventDate.value = s.date;
      els.eventName.value = s.name;
      els.eventLocation.value = s.location || '';
      els.eventMemo.value = s.memo || '';
      els.eventParticipants.value = s.participants || '';
      els.eventTags.value = (s.tags || []).join(', ');
      
      els.completionSection.classList.remove('hidden');
      els.eventIsCompleted.checked = s.isCompleted || false;
      if (s.isCompleted) {
        els.postRecordingFields.classList.remove('hidden');
        els.eventImplementation.value = s.implementation || '';
        els.eventTime.value = s.timeRequired || '';
        els.eventHandover.value = s.handover || '';
      }
    }
  } else {
    // default to today
    els.eventDate.value = new Date().toISOString().split('T')[0];
  }

  els.modalOverlay.classList.remove('hidden');
}

function closeModal() {
  els.modalOverlay.classList.add('hidden');
}

function populateTemplates() {
  els.templateSelect.innerHTML = '<option value="">-- 未選択 --</option>';
  templates.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.name;
    els.templateSelect.appendChild(opt);
  });
}

function renderList() {
  els.viewList.innerHTML = '';

  let filtered = schedules;
  if (searchText) {
    filtered = filtered.filter(s => 
      s.name.toLowerCase().includes(searchText) || 
      (s.tags && s.tags.some(t => t.toLowerCase().includes(searchText)))
    );
  }

  // Sort by date defaults to ascending
  filtered.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (filtered.length === 0) {
    els.viewList.innerHTML = `
      <div class="empty-state">
        <i class="far fa-calendar-times"></i>
        <p>予定がありません</p>
      </div>`;
    return;
  }

  filtered.forEach(s => {
    const card = document.createElement('div');
    card.className = `schedule-card ${s.isCompleted ? 'completed' : ''}`;
    
    // Tags HTML
    const tagsHtml = (s.tags && s.tags.length > 0) 
      ? `<div class="tag-list">${s.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>` : '';

    const dateStr = new Date(s.date).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', weekday: 'short' });

    card.innerHTML = `
      <div class="schedule-date">
        <span><i class="far fa-calendar"></i> ${dateStr}</span>
        ${s.isCompleted ? '<span style="color:var(--success)"><i class="fas fa-check-circle"></i> 完了</span>' : ''}
      </div>
      <div class="schedule-title">${s.name}</div>
      <div class="schedule-details">
        ${s.location ? `<span><i class="fas fa-map-marker-alt"></i> ${s.location}</span>` : ''}
        ${s.participants ? `<span><i class="fas fa-users"></i> ${s.participants}</span>` : ''}
      </div>
      ${tagsHtml}
    `;

    card.addEventListener('click', () => openModal(s.id));
    els.viewList.appendChild(card);
  });
}

function renderCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  els.calendarMonthYear.textContent = `${year}年 ${month + 1}月`;
  els.calendarDays.innerHTML = '';
  
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  
  // Empty slots
  for (let i = 0; i < firstDay; i++) {
    const emptySlot = document.createElement('div');
    emptySlot.className = 'calendar-day empty';
    els.calendarDays.appendChild(emptySlot);
  }
  
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayEl = document.createElement('div');
    dayEl.className = 'calendar-day';
    if (year === today.getFullYear() && month === today.getMonth() && day === today.getDate()) {
      dayEl.classList.add('today');
    }
    
    const numEl = document.createElement('div');
    numEl.className = 'day-number';
    numEl.textContent = day;
    dayEl.appendChild(numEl);
    
    const dayEvents = schedules.filter(s => s.date === dateStr);
    dayEvents.forEach(s => {
      const evEl = document.createElement('div');
      evEl.className = `calendar-event ${s.isCompleted ? 'completed' : ''}`;
      evEl.textContent = s.name;
      evEl.addEventListener('click', (e) => {
        e.stopPropagation();
        openModal(s.id);
      });
      dayEl.appendChild(evEl);
    });
    
    dayEl.addEventListener('click', () => {
      openModal();
      els.eventDate.value = dateStr;
    });
    
    els.calendarDays.appendChild(dayEl);
  }
}

function renderLog() {
  const year = currentLogDate.getFullYear();
  const month = currentLogDate.getMonth();
  els.logMonthYear.textContent = `${year}年 ${month + 1}月`;
  els.logList.innerHTML = '';
  
  const logEvents = schedules.filter(s => {
    if (!s.isCompleted) return false;
    const d = new Date(s.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
  
  logEvents.sort((a, b) => new Date(b.date) - new Date(a.date));
  let totalMinutes = 0;
  
  if (logEvents.length === 0) {
    els.logList.innerHTML = `<div class="empty-state">
        <i class="fas fa-history"></i>
        <p>この月の実施ログはありません</p>
      </div>`;
    els.monthlyTimeTotal.textContent = '0';
    return;
  }
  
  logEvents.forEach(s => {
    const time = parseInt(s.timeRequired) || 0;
    totalMinutes += time;
    
    const card = document.createElement('div');
    card.className = 'log-item';
    const dateStr = new Date(s.date).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', weekday: 'short' });
    
    card.innerHTML = `
      <div class="log-item-header">
        <div class="log-date">${dateStr}</div>
        <div class="tag"><i class="far fa-clock"></i> ${time} 分</div>
      </div>
      <div class="log-title">${s.name}</div>
      ${s.implementation ? `
      <div class="log-detail-group">
        <div class="log-detail-label">実施内容</div>
        <div class="log-detail-text">${s.implementation.replace(/\n/g, '<br>')}</div>
      </div>` : ''}
      ${s.handover ? `
      <div class="log-detail-group">
        <div class="log-detail-label">次回への引き継ぎ</div>
        <div class="log-detail-text">${s.handover.replace(/\n/g, '<br>')}</div>
      </div>` : ''}
    `;
    
    els.logList.appendChild(card);
  });
  
  els.monthlyTimeTotal.textContent = totalMinutes;
}

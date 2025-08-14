// SARAMINE SAM — FX script
// - Footer year update
// - Scroll-reveal animations with IntersectionObserver
// - Respects reduced-motion preferences

(function () {
  document.addEventListener('DOMContentLoaded', function () {
    // 1) Footer year
    var y = document.getElementById('year');
    if (y) y.textContent = String(new Date().getFullYear());

    // 2) Scroll reveal
    var prefersReduced = false;
    try {
      prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) { }

    var selectors = [
      '.hero-copy',
      '.hero-visual',
      '#services .container > h2',
      '#services .section-intro',
      '#stylists .container > h2',
      '#stylists .section-intro',
      '#booking .container > h2',
      '#booking .section-intro',
      '#appointments .container > h2',
      '#appointments .section-intro',
      '.cards > *',
      '.list > *',
      'form',
      '.site-footer .footer-inner > *'
    ];

    var targets = Array.prototype.slice.call(document.querySelectorAll(selectors.join(',')));

    if (!targets.length) return;

    if (prefersReduced) {
      // If user prefers reduced motion, skip animation and ensure visible
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    // Prepare elements by adding the base class for the animation
    targets.forEach(function (el) { el.classList.add('reveal-up'); });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -10% 0px' });

    targets.forEach(function (el) { io.observe(el); });

    // 3) Stylists data + render
    var stylistsData = [
      { id: 'sara-mina', name: 'Sara Mina', specialties: ['Skin Fades', 'Classic Cuts'], years: 6, rating: 4.9, bio: 'Detail-focused with a soft finish.', photo: 'v904-nunny-010-e.jpg' },
      { id: 'amine-idir', name: 'Amine El Idrissi', specialties: ['Beard Shaping', 'Skin Fades'], years: 7, rating: 4.8, bio: 'Beard sculpting and sharp fades.', photo: 'v904-nunny-010-e.jpg' },
      { id: 'sam-rahmani', name: 'Sam Rahmani', specialties: ['Color', 'Modern Styles'], years: 8, rating: 4.9, bio: 'Color specialist and contemporary looks.', photo: 'v904-nunny-010-e.jpg' },
      { id: 'lina-haddad', name: 'Lina Haddad', specialties: ['Kids Cuts', 'Classic Styles'], years: 5, rating: 4.7, bio: 'Patient and precise styling for all ages.', photo: 'v904-nunny-010-e.jpg' },
      { id: 'youssef-benali', name: 'Youssef Benali', specialties: ['Textured Cuts', 'Curly Hair'], years: 9, rating: 4.8, bio: 'Enhancing natural texture with control.', photo: 'v904-nunny-010-e.jpg' },
      { id: 'nadia-zaki', name: 'Nadia Zaki', specialties: ['Styling', 'Blowouts'], years: 6, rating: 4.7, bio: 'Polished styling for any occasion.', photo: 'v904-nunny-010-e.jpg' }
    ];

    function renderStylists() {
      var grid = document.getElementById('stylistsGrid');
      if (!grid) return;

      var html = stylistsData.map(function (s) {
        var spec = s.specialties.join(' · ');
        return (
          '<div class="stylist-card" role="listitem">'
          + '<img class="stylist-photo" src="' + (s.photo || 'v904-nunny-010-e.jpg') + '" alt="' + s.name + ' portrait" loading="lazy" />'
          + '<h3>' + s.name + '</h3>'
          + '<p>' + spec + '</p>'
          + '<p>Experience: ' + s.years + ' yrs · Rating: ' + s.rating + '/5</p>'
          + '<a class="btn btn-sm btn-primary" href="#booking" aria-label="Book with ' + s.name + '">Book with ' + s.name.split(' ')[0] + '</a>'
          + '</div>'
        );
      }).join('');

      grid.innerHTML = html;

      // Attach reveal to new cards
      try {
        var newCards = grid.querySelectorAll('.stylist-card');
        newCards.forEach(function (el) {
          el.classList.add('reveal-up');
          if (io && typeof io.observe === 'function') io.observe(el);
        });
      } catch (e) { }

      // Populate stylist select dropdown
      var select = document.getElementById('stylist');
      if (select) {
        var options = '<option value="">Select a stylist</option>' + stylistsData.map(function (s) {
          return '<option value="' + s.id + '">' + s.name + '</option>';
        }).join('');
        select.innerHTML = options;
      }
    }

    renderStylists();

    function renderServices() {
      var grid = document.getElementById('servicesGrid');
      if (!grid) return;
      var html = servicesData.map(function (svc) {
        return (
          '<div class="service-card">'
          + '<h3>' + svc.name + '</h3>'
          + '<p class="service-meta">' + svc.duration + ' min · ' + svc.price + ' MAD</p>'
          + '<a class="btn btn-sm btn-ghost" href="#booking" data-service="' + svc.id + '" aria-label="Select ' + svc.name + '">Select</a>'
          + '</div>'
        );
      }).join('');
      grid.innerHTML = html;
      try {
        grid.querySelectorAll('.service-card').forEach(function (el) { el.classList.add('reveal-up'); if (io && typeof io.observe === 'function') io.observe(el); });
      } catch (e) { }
      // quick select service
      grid.querySelectorAll('a[data-service]').forEach(function (a) {
        a.addEventListener('click', function () {
          var id = a.getAttribute('data-service');
          if (serviceSelect) { serviceSelect.value = id; serviceSelect.dispatchEvent(new Event('change')); }
        });
      });
    }

    // 4) Services data + booking flow
    var servicesData = [
      { id: 'cut-basic', name: 'Basic Cut', duration: 30, price: 80 },
      { id: 'skin-fade', name: 'Skin Fade', duration: 45, price: 120 },
      { id: 'beard-trim', name: 'Beard Trim', duration: 20, price: 60 },
      { id: 'color', name: 'Hair Color', duration: 90, price: 250 },
      { id: 'kids-cut', name: 'Kids Cut', duration: 25, price: 70 }
    ];

    var bookingForm = document.getElementById('bookingForm');
    var serviceSelect = document.getElementById('service');
    var stylistSelect = document.getElementById('stylist');
    var dateInput = document.getElementById('date');
    var timeSelect = document.getElementById('time');
    var slotsMeta = document.getElementById('slotsMeta');
    var appointmentsList = document.getElementById('appointmentsList');

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    function todayISO() {
      var d = new Date();
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }

    function setMinDate() {
      if (dateInput) dateInput.min = todayISO();
    }

    function populateServices() {
      if (!serviceSelect) return;
      var options = '<option value="">Select a service</option>' + servicesData.map(function (s) {
        return '<option value="' + s.id + '" data-duration="' + s.duration + '">' + s.name + ' — ' + s.duration + ' min · ' + s.price + ' MAD</option>';
      }).join('');
      serviceSelect.innerHTML = options;
    }

    function parseSelectedServiceDuration() {
      var opt = serviceSelect && serviceSelect.options[serviceSelect.selectedIndex];
      if (!opt) return null;
      var d = opt.getAttribute('data-duration');
      return d ? parseInt(d, 10) : null;
    }

    function generateTimeSlots(duration, dateStr) {
      if (!duration || !dateStr) return [];
      var start = 9 * 60; // 09:00
      var end = 19 * 60; // 19:00
      var step = 15; // minutes
      var slots = [];
      var now = new Date();
      var isToday = dateStr === todayISO();
      for (var t = start; t + duration <= end; t += step) {
        var hh = Math.floor(t / 60), mm = t % 60;
        if (isToday) {
          var dt = new Date();
          dt.setHours(hh, mm, 0, 0);
          if (dt <= now) continue;
        }
        slots.push(pad(hh) + ':' + pad(mm));
      }
      return slots;
    }

    function updateTimeOptions() {
      if (!timeSelect) return;
      var duration = parseSelectedServiceDuration();
      var dateStr = dateInput && dateInput.value;
      var slots = generateTimeSlots(duration, dateStr);
      var html = '<option value="">' + (duration && dateStr ? 'Select a time' : 'Select service and date first') + '</option>'
        + slots.map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join('');
      timeSelect.innerHTML = html;
      // Disable time selection until both service and date are selected
      timeSelect.disabled = !(duration && dateStr);
      timeSelect.title = timeSelect.disabled ? 'Select service and date first' : '';
      // Ensure no stale/invalid selection persists
      if (timeSelect.disabled) {
        timeSelect.value = '';
      } else if (timeSelect.value && slots.indexOf(timeSelect.value) === -1) {
        timeSelect.value = '';
      }

      if (slotsMeta) {
        if (!duration || !dateStr) {
          slotsMeta.textContent = 'Select a service and date to see available times.';
        } else {
          slotsMeta.textContent = slots.length ? (slots.length + ' time slots available for ' + dateStr + '.') : 'No slots available for this date.';
        }
      }
    }

    function loadAppointments() {
      try { return JSON.parse(localStorage.getItem('appointments') || '[]'); } catch (e) { return []; }
    }

    function saveAppointments(arr) {
      try { localStorage.setItem('appointments', JSON.stringify(arr)); } catch (e) { }
    }

    function renderAppointments() {
      if (!appointmentsList) return;
      var appts = loadAppointments();
      if (!appts.length) {
        appointmentsList.innerHTML = '<div>No appointments yet.</div>';
        return;
      }
      appointmentsList.innerHTML = appts.map(function (a, idx) {
        return '<div class="appointment">'
          + '<strong>' + a.serviceName + '</strong> with ' + a.stylistName + '<br/>'
          + a.date + ' at ' + a.time + '<br/>'
          + 'For: ' + a.name + ' — ' + a.phone + ' — ' + a.email
          + ' <button class="btn btn-sm btn-ghost" data-index="' + idx + '">Cancel</button>'
          + '</div>';
      }).join('');

      // attach cancel handlers
      appointmentsList.querySelectorAll('button[data-index]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = parseInt(btn.getAttribute('data-index'), 10);
          var appts = loadAppointments();
          appts.splice(i, 1);
          saveAppointments(appts);
          renderAppointments();
        });
      });
    }

    function getServiceById(id) {
      for (var i = 0; i < servicesData.length; i++) { if (servicesData[i].id === id) return servicesData[i]; }
      return null;
    }

    function showError(id, msg) {
      var el = document.getElementById(id);
      if (el) el.textContent = msg || '';
    }

    function validateForm() {
      var valid = true;
      var name = document.getElementById('name');
      var email = document.getElementById('email');
      var phone = document.getElementById('phone');

      if (!name.value.trim()) { showError('nameError', 'Please enter your full name.'); valid = false; } else showError('nameError', '');
      if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { showError('emailError', 'Enter a valid email.'); valid = false; } else showError('emailError', '');
      if (!phone.value.trim() || phone.value.replace(/\D/g, '').length < 8) { showError('phoneError', 'Enter a valid phone number.'); valid = false; } else showError('phoneError', '');

      if (!serviceSelect.value) { showError('serviceError', 'Select a service.'); valid = false; } else showError('serviceError', '');
      if (!stylistSelect.value) { showError('stylistError', 'Select a stylist.'); valid = false; } else showError('stylistError', '');
      if (!dateInput.value) { showError('dateError', 'Select a date.'); valid = false; } else showError('dateError', '');
      if (!timeSelect.value) { showError('timeError', 'Select a time.'); valid = false; } else {
        var _dur = parseSelectedServiceDuration();
        var _dateStr = dateInput && dateInput.value;
        var _slots = generateTimeSlots(_dur, _dateStr);
        if (_slots.indexOf(timeSelect.value) === -1) {
          showError('timeError', 'Time is no longer available. Please select another.');
          valid = false;
        } else {
          showError('timeError', '');
        }
      }

      return valid;
    }

    function onSubmit(e) {
      e.preventDefault();
      if (!validateForm()) return;

      var service = getServiceById(serviceSelect.value);
      var stylistName = stylistSelect.options[stylistSelect.selectedIndex].textContent;

      var appt = {
        id: Date.now(),
        name: document.getElementById('name').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        serviceId: service.id,
        serviceName: service.name,
        duration: service.duration,
        stylistId: stylistSelect.value,
        stylistName: stylistName,
        date: dateInput.value,
        time: timeSelect.value,
        notes: document.getElementById('notes').value.trim()
      };

      var appts = loadAppointments();
      appts.push(appt);
      saveAppointments(appts);
      renderAppointments();

      // simple feedback
      alert('Booking confirmed for ' + appt.date + ' at ' + appt.time + ' with ' + appt.stylistName + '.');

      if (bookingForm) bookingForm.reset();
      updateTimeOptions();
    }

    // wire up events
    setMinDate();
    populateServices();
    renderServices();
    updateTimeOptions();
    renderAppointments();

    if (serviceSelect) serviceSelect.addEventListener('change', updateTimeOptions);
    if (dateInput) dateInput.addEventListener('change', updateTimeOptions);
    if (bookingForm) bookingForm.addEventListener('submit', onSubmit);
    var resetBtn = document.getElementById('resetForm');
    if (resetBtn) resetBtn.addEventListener('click', function () { setTimeout(updateTimeOptions, 0); });
  });
})();

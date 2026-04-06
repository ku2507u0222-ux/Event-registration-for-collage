/* ── YOUR FIREBASE CONFIG ── */
const firebaseConfig = {
  apiKey: "AIzaSyD28NllK7J3CCgmAS8ssO2yfTIJgCS5xgk",
  authDomain: "event-registration-collage.firebaseapp.com",
  projectId: "event-registration-collage",
  storageBucket: "event-registration-collage.firebasestorage.app",
  messagingSenderId: "771393841054",
  appId: "1:771393841054:web:fafa154d36ae08a0b8d88f",
  measurementId: "G-8BQFKPN4ZP"
};

/* ── INIT ── */
firebase.initializeApp(firebaseConfig);
const db        = firebase.firestore();
const analytics = firebase.analytics();

/* Update HUD */
const fbStatusEl = document.getElementById('fbStatus');
fbStatusEl.textContent = 'CONNECTED';
fbStatusEl.style.color = 'var(--green)';

/* Live registration count */
db.collection("registrations").get()
  .then(snap => { document.getElementById('regCount').textContent = snap.size; })
  .catch(()  => { document.getElementById('regCount').textContent = '—'; });

/* ── CLOCK ── */
setInterval(() => {
  document.getElementById('clockHud').textContent = new Date().toTimeString().slice(0, 8);
}, 1000);

/* ── TOAST ── */
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = 'toast ' + type;
  t.style.display = 'block';
  setTimeout(() => { t.style.display = 'none'; }, 4000);
}

/* ── STATE ── */
let selEvent = '', selYear = '';

document.querySelectorAll('.ypill').forEach(p => {
  p.addEventListener('click', () => {
    document.querySelectorAll('.ypill').forEach(x => x.classList.remove('active'));
    p.classList.add('active');
    selYear = p.dataset.y;
    document.getElementById('errYear').style.display = 'none';
  });
});

document.querySelectorAll('.ecard').forEach(c => {
  c.addEventListener('click', () => {
    document.querySelectorAll('.ecard').forEach(x => x.classList.remove('sel'));
    c.classList.add('sel');
    selEvent = c.dataset.ev;
    document.getElementById('errEvent').style.display = 'none';
  });
});

/* ── VALIDATE ── */
function validate() {
  let ok = true;
  [
    ['firstName', 'errFirst', v => v.trim().length > 0],
    ['lastName',  'errLast',  v => v.trim().length > 0],
    ['email',     'errEmail', v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)],
    ['studentId', 'errId',    v => v.trim().length > 0],
    ['dept',      'errDept',  v => v !== ''],
  ].forEach(([id, eid, fn]) => {
    const el = document.getElementById(id), err = document.getElementById(eid);
    if (!fn(el.value)) { el.classList.add('invalid');    err.style.display = 'block'; ok = false; }
    else               { el.classList.remove('invalid'); err.style.display = 'none'; }
  });
  if (!selYear)  { document.getElementById('errYear').style.display  = 'block'; ok = false; }
  if (!selEvent) { document.getElementById('errEvent').style.display = 'block'; ok = false; }
  return ok;
}

/* ── SUBMIT → FIRESTORE ── */
async function handleSubmit() {
  if (!validate()) return;

  const btn = document.getElementById('submitBtn');
  const txt = document.getElementById('btnText');
  btn.disabled    = true;
  txt.textContent = 'WRITING TO FIRESTORE...';

  const firstName = document.getElementById('firstName').value.trim();
  const lastName  = document.getElementById('lastName').value.trim();

  const data = {
    firstName,
    lastName,
    fullName:     firstName + ' ' + lastName,
    email:        document.getElementById('email').value.trim(),
    phone:        document.getElementById('phone').value.trim() || 'N/A',
    studentId:    document.getElementById('studentId').value.trim(),
    department:   document.getElementById('dept').value,
    year:         selYear,
    eventName:    selEvent,
    message:      document.getElementById('message').value.trim() || '',
    timestamp:    firebase.firestore.FieldValue.serverTimestamp(),
    registeredAt: new Date().toISOString()
  };

  try {
    const docRef = await db.collection("registrations").add(data);

    /* Refresh count */
    const snap = await db.collection("registrations").get();
    document.getElementById('regCount').textContent = snap.size;

    /* Show success */
    document.getElementById('formWrapper').style.display   = 'none';
    document.getElementById('successScreen').style.display = 'block';
    document.getElementById('sEvent').textContent  = selEvent.toUpperCase();
    document.getElementById('sRegId').textContent  = 'DOC-' + docRef.id.slice(0, 8).toUpperCase();
    document.getElementById('sDetail').innerHTML   =
      `NAME &nbsp;→ <span>${data.fullName}</span><br>` +
      `EMAIL → <span>${data.email}</span><br>` +
      `DEPT &nbsp;→ <span>${data.department} / ${data.year}</span><br>` +
      `ID &nbsp;&nbsp;&nbsp;→ <span>${data.studentId}</span>`;

    showToast('✓ REGISTRATION SAVED TO FIRESTORE', 'success');
    analytics.logEvent('event_registration', { event_name: selEvent, department: data.department });

  } catch (err) {
    console.error('Firestore error:', err);
    showToast('✗ ERROR: ' + err.message, 'error');
  } finally {
    btn.disabled    = false;
    txt.textContent = 'INITIALIZE REGISTRATION';
  }
}

/* ── RESET ── */
function resetForm() {
  document.getElementById('successScreen').style.display = 'none';
  document.getElementById('formWrapper').style.display   = 'block';
  ['firstName', 'lastName', 'email', 'phone', 'studentId', 'message']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  document.getElementById('dept').value = '';
  document.querySelectorAll('.ecard').forEach(c => c.classList.remove('sel'));
  document.querySelectorAll('.ypill').forEach(p => p.classList.remove('active'));
  selEvent = ''; selYear = '';
}

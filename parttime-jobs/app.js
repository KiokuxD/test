/* ============================================================
   Student Part-Time Jobs — minimal 2D explainer + teleprompter
   4 speakers × 4 jobs · 370 000 ms (6:10) deterministic timeline
   ============================================================ */
(() => {
  'use strict';

  const DUR = 378000;

  const SPEAKERS = {
    tri:    { id: 'tri',    num: '01', name: 'Nguyễn Minh Trí',     role: 'Speaker 1 · Dog walker',       accent: '#2563EB', job: 'Dog Walker' },
    khang:  { id: 'khang',  num: '02', name: 'Nguyễn Phúc Khang',   role: 'Speaker 2 · Teaching assistant', accent: '#F0642D', job: 'Teaching Assistant' },
    phuong: { id: 'phuong', num: '03', name: 'Trịnh Trúc Phương',   role: 'Speaker 3 · Product consultant', accent: '#C2255C', job: 'Product Consultant' },
    anh:    { id: 'anh',    num: '04', name: 'Huỳnh Trần Thùy Anh', role: 'Speaker 4 · Waitress',         accent: '#0F8B8D', job: 'Waitress' }
  };

  /* ---------- Build proportional cue timestamps from word counts ---------- */
  function buildParts(cues) {
    const counts = cues.map(c => c.text.trim().split(/\s+/).length);
    const total = counts.reduce((a, b) => a + b, 0);
    let acc = 0;
    return cues.map((c, i) => {
      const at = i === 0 ? 0 : +(acc / total).toFixed(4);
      acc += counts[i];
      return { at, text: c.text };
    });
  }

  /* ---------- 4 Speaker Job Definitions (matching SCRIPT.md v3) ---------- */
  const JOBS = {
    tri: {
      id: 'tri', el: 'sc-tri', start: 10000, end: 100000, label: 'Trí · Dog Walker',
      speaker: SPEAKERS.tri,
      nextCue: 'Nguyễn Phúc Khang — Teaching assistant',
      dutiesTitle: 'Daily duties.',
      duties: [
        'Pick up dogs on time',
        'Keep them safe on a leash',
        'Exercise & bathroom breaks',
        'Clean up & text owners'
      ],
      shots: [
        { at: 0.000, type: 'title', kicker: '01 · PART-TIME JOB', title: 'Dog<br>walker.', sub: 'Walking dogs in my neighborhood.', kw: 'Neighborhood walks', photo: 'dog-walk.jpg', cap: 'Walking dogs in the neighborhood', pose: 'wave', expr: 'happy' },
        { at: 0.144, type: 'focus', tag: 'WHAT IT IS', head: 'What the job is.', kw: 'While owners<br>are away', note: 'Early morning or late afternoon, around school hours.', photo: 'owner-busy.jpg', cap: 'Owners busy at work or away', pose: 'holdLeash', expr: 'happy' },
        { at: 0.361, type: 'duties', duty: 0, kw: 'On time', photo: 'dog-walk.jpg', cap: 'Picking up dogs on schedule', pose: 'walk', expr: 'happy' },
        { at: 0.415, type: 'duties', duty: 1, kw: 'Safe on a leash', photo: 'dog-leash.jpg', cap: 'Keeping dogs safe on a leash', pose: 'holdLeash', expr: 'happy' },
        { at: 0.467, type: 'duties', duty: 2, kw: 'Active walks', photo: 'dog-play.jpg', cap: 'Plenty of exercise & breaks', pose: 'walk', expr: 'happy' },
        { at: 0.539, type: 'duties', duty: 3, kw: 'Clean & update', photo: 'text-owner.jpg', cap: 'Clean up & text owners updates', pose: 'holdPhone', expr: 'happy' },
        { at: 0.661, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Love<br>animals', note: 'Stay patient, warm, and gentle with every dog.', photo: 'love-animals.jpg', cap: 'Caring for animals', pose: 'hug', expr: 'happy' },
        { at: 0.728, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Watch<br>traffic', note: 'Keep a sharp eye on cars and other dogs on the street.', photo: 'traffic-eye.jpg', cap: 'Staying alert near streets', pose: 'point', expr: 'neutral' },
        { at: 0.794, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Manage<br>time well', note: 'Be reliable so you are never late for a walk.', photo: 'time-manage.jpg', cap: 'Planning walks around school', pose: 'holdClock', expr: 'happy' },
        { at: 0.856, type: 'focus', tag: 'BENEFITS', head: 'Why I love it.', kw: 'Extra<br>money', note: 'Pocket money plus flexible hours around classes.', photo: 'pocket-money.jpg', cap: 'Earning student pocket money', pose: 'coin', expr: 'happy' },
        { at: 0.905, type: 'focus', tag: 'BENEFITS', head: 'Why I love it.', kw: 'Outdoor<br>exercise', note: 'Fresh air and movement every single day.', photo: 'outdoor.jpg', cap: 'Daily outdoor exercise', pose: 'stretch', expr: 'happy' },
        { at: 0.950, type: 'focus', tag: 'BENEFITS', head: 'Why I love it.', kw: 'Stress<br>relief', note: 'A cheerful way to relax after studying.', photo: 'stress-relief.jpg', cap: 'Relaxing after classes', pose: 'thumbsUp', expr: 'happy' }
      ],
      parts: buildParts([
        { text: "Hello everyone, my name is Nguyễn Minh Trí." },
        { text: "Today I want to share about my part-time job as a dog walker in my neighborhood." },
        { text: "In this job, I take dogs out for walks when their owners are busy at work or away from home." },
        { text: "Most of my walks are in the early morning or late afternoon, so they fit well around my school hours." },
        { text: "My main duties are picking up the dogs on time, keeping them safely on a leash," },
        { text: "giving them enough exercise and bathroom breaks, and cleaning up after them." },
        { text: "I also text the owners with a quick photo or message if I notice anything unusual about their dog's health or behavior." },
        { text: "To do this job well, I need to love animals, stay patient and reliable," },
        { text: "and keep a sharp eye on traffic and other dogs on the street." },
        { text: "Good time management is also important so I am never late." },
        { text: "Finally, this job gives me extra pocket money, flexible hours," },
        { text: "daily outdoor exercise, and a nice way to relax after studying." }
      ])
    },

    khang: {
      id: 'khang', el: 'sc-khang', start: 100000, end: 190000, label: 'Khang · Teaching Assistant',
      speaker: SPEAKERS.khang,
      nextCue: 'Trịnh Trúc Phương — Product consultant',
      dutiesTitle: 'Main duties.',
      duties: [
        'Prepare study materials',
        'Check student attendance',
        'Grade simple homework',
        'Guide students in class'
      ],
      shots: [
        { at: 0.000, type: 'title', kicker: '02 · PART-TIME JOB', title: 'Teaching<br>assistant.', sub: 'Supporting teachers and students.', kw: 'Classroom support', photo: 'ta-class.jpg', cap: 'Teaching assistant in class', pose: 'wave', expr: 'happy' },
        { at: 0.149, type: 'focus', tag: 'WHAT IT IS', head: 'What the job is.', kw: 'Evening &<br>weekend help', note: 'Supporting teachers at an English center without affecting school.', photo: 'ta-class.jpg', cap: 'Working in extra classes', pose: 'holdBook', expr: 'happy' },
        { at: 0.331, type: 'duties', duty: 0, kw: 'Prepare materials', photo: 'ta-materials.jpg', cap: 'Preparing handouts & slides', pose: 'holdBook', expr: 'happy' },
        { at: 0.382, type: 'duties', duty: 1, kw: 'Check attendance', photo: 'ta-attendance.jpg', cap: 'Checking the class list', pose: 'checkList', expr: 'neutral' },
        { at: 0.431, type: 'duties', duty: 2, kw: 'Grade homework', photo: 'ta-grade.jpg', cap: 'Checking simple exercises', pose: 'gradePaper', expr: 'happy' },
        { at: 0.492, type: 'duties', duty: 3, kw: 'Guide students', photo: 'ta-help.jpg', cap: 'Explaining lessons slowly', pose: 'point', expr: 'happy' },
        { at: 0.608, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Subject<br>knowledge', note: 'Understand the lesson well so you can explain it clearly.', photo: 'ta-materials.jpg', cap: 'Strong subject knowledge', pose: 'holdBook', expr: 'thinking' },
        { at: 0.674, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Patience &<br>clarity', note: 'Speak clearly and stay calm when students ask questions.', photo: 'ta-help.jpg', cap: 'Patient and approachable', pose: 'stand', expr: 'happy' },
        { at: 0.724, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Time<br>management', note: 'Balance class support with your own study schedule.', photo: 'time-manage.jpg', cap: 'Managing class and study time', pose: 'holdClock', expr: 'happy' },
        { at: 0.779, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'Review<br>knowledge', note: 'Earn extra income while reviewing what you learned.', photo: 'pocket-money.jpg', cap: 'Extra income & review', pose: 'coin', expr: 'happy' },
        { at: 0.862, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'Public<br>speaking', note: 'Build real confidence speaking in front of a group.', photo: 'ta-speak.jpg', cap: 'Confident speaking in class', pose: 'thumbsUp', expr: 'happy' },
        { at: 0.928, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'Strong<br>future CV', note: 'Valuable teaching and teamwork experience for your CV.', photo: 'ta-cv.jpg', cap: 'Great experience for your CV', pose: 'wave', expr: 'happy' }
      ],
      parts: buildParts([
        { text: "Hello everyone, my name is Nguyễn Phúc Khang." },
        { text: "Today I want to talk about one of the most useful part-time jobs for students: working as a teaching assistant." },
        { text: "In this role, I support teachers at an English center or in extra classes." },
        { text: "I usually work in the evenings or at weekends, so it does not affect my main classes at school." },
        { text: "My main duties include preparing study materials before class, checking student attendance," },
        { text: "grading simple homework, and guiding students when they do exercises." },
        { text: "Whenever a student does not understand a lesson, I sit beside them and explain it slowly in an easier way." },
        { text: "To do this job well, I need strong subject knowledge, patience, clear communication, and good time management." },
        { text: "Being friendly and approachable also helps students feel comfortable asking me questions." },
        { text: "Beyond earning extra income, being a teaching assistant helps me review what I have learned," },
        { text: "build confidence when speaking in front of a group," },
        { text: "and gain valuable experience for my future CV." }
      ])
    },

    phuong: {
      id: 'phuong', el: 'sc-phuong', start: 190000, end: 280000, label: 'Phương · Product Consultant',
      speaker: SPEAKERS.phuong,
      nextCue: 'Huỳnh Trần Thùy Anh — Waitress',
      dutiesTitle: 'Main duties.',
      duties: [
        'Greet customers warmly',
        'Listen to what they need',
        'Explain & show products',
        'Checkout & neat shelves'
      ],
      shots: [
        { at: 0.000, type: 'title', kicker: '03 · PART-TIME JOB', title: 'Product<br>consultant.', sub: 'Helping customers choose the right item.', kw: 'Retail advice', photo: 'pc-store.jpg', cap: 'Working in a retail store', pose: 'wave', expr: 'happy' },
        { at: 0.143, type: 'focus', tag: 'WHAT IT IS', head: 'What the job is.', kw: 'Guide<br>every choice', note: 'Phones, cosmetics, books, or clothes — on part-time shifts.', photo: 'pc-explain.jpg', cap: 'Helping shoppers choose products', pose: 'holdProduct', expr: 'happy' },
        { at: 0.368, type: 'duties', duty: 0, kw: 'Warm greeting', photo: 'pc-greet.jpg', cap: 'Welcoming customers warmly', pose: 'greet', expr: 'happy' },
        { at: 0.412, type: 'duties', duty: 1, kw: 'Active listening', photo: 'pc-listen.jpg', cap: 'Listening to customer needs', pose: 'observe', expr: 'neutral' },
        { at: 0.456, type: 'duties', duty: 2, kw: 'Explain & demo', photo: 'pc-explain.jpg', cap: 'Explaining features clearly', pose: 'holdProduct', expr: 'happy' },
        { at: 0.522, type: 'duties', duty: 3, kw: 'Neat shelves', photo: 'pc-shelves.jpg', cap: 'Checkout & tidy displays', pose: 'tidy', expr: 'happy' },
        { at: 0.610, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Listen &<br>communicate', note: 'Active listening and patience help every customer.', photo: 'pc-listen.jpg', cap: 'Clear communication skills', pose: 'greet', expr: 'happy' },
        { at: 0.676, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Product<br>knowledge', note: 'Know how items work so you can answer quickly.', photo: 'pc-explain.jpg', cap: 'Knowing product features', pose: 'holdProduct', expr: 'thinking' },
        { at: 0.720, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Honest<br>attitude', note: 'A friendly, honest style builds customer trust.', photo: 'pc-greet.jpg', cap: 'Friendly and honest advice', pose: 'thumbsUp', expr: 'happy' },
        { at: 0.808, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'Flexible<br>shifts', note: 'Easy to fit around classes while earning extra income.', photo: 'flex-hours.jpg', cap: 'Shifts that fit around school', pose: 'holdClock', expr: 'happy' },
        { at: 0.874, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'Talk with<br>confidence', note: 'Feel comfortable speaking with strangers every day.', photo: 'pc-greet.jpg', cap: 'Confidence talking to people', pose: 'wave', expr: 'happy' },
        { at: 0.934, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'Customer<br>service', note: 'Real-world experience in sales and service.', photo: 'pc-store.jpg', cap: 'Sales & service experience', pose: 'thumbsUp', expr: 'happy' }
      ],
      parts: buildParts([
        { text: "Hello everyone, my name is Trịnh Trúc Phương." },
        { text: "Today I want to introduce a great part-time job for students: working as a product consultant." },
        { text: "In this job, I work in a retail store and help customers understand products such as phones, cosmetics, books, or clothes," },
        { text: "so they can choose what fits their needs best. I usually work part-time shifts after school or on weekends." },
        { text: "My main duties include greeting customers warmly, listening to what they are looking for," },
        { text: "explaining product features clearly, and showing them how to use an item." },
        { text: "Sometimes I also help at the checkout counter and keep the display shelves neat and clean." },
        { text: "To do this job well, I need good communication and active listening skills, patience, and clear product knowledge." },
        { text: "A friendly and honest attitude is also very important so customers can trust my advice." },
        { text: "Finally, this job brings many benefits for students: flexible shifts around classes, extra income," },
        { text: "more confidence when talking to strangers, and real experience in customer service." }
      ])
    },

    anh: {
      id: 'anh', el: 'sc-anh', start: 280000, end: 370000, label: 'Thùy Anh · Waitress',
      speaker: SPEAKERS.anh,
      nextCue: 'Thank you & Questions',
      dutiesTitle: 'Main duties.',
      duties: [
        'Welcome guests & give menu',
        'Take orders carefully',
        'Serve food & drinks',
        'Clear & wipe tables clean'
      ],
      shots: [
        { at: 0.000, type: 'title', kicker: '04 · PART-TIME JOB', title: 'Part-time<br>waitress.', sub: 'Serving guests in a small restaurant.', kw: 'Restaurant service', photo: 'wt-order.jpg', cap: 'Serving guests in a restaurant', pose: 'holdTray', expr: 'happy' },
        { at: 0.145, type: 'focus', tag: 'WHAT IT IS', head: 'What the job is.', kw: 'Active<br>evening shifts', note: 'Welcoming guests and serving food when the restaurant is busy.', photo: 'wt-order.jpg', cap: 'Active job in the evenings', pose: 'wave', expr: 'happy' },
        { at: 0.369, type: 'duties', duty: 0, kw: 'Welcome guests', photo: 'pc-greet.jpg', cap: 'Greeting guests at the door', pose: 'greet', expr: 'happy' },
        { at: 0.415, type: 'duties', duty: 1, kw: 'Take orders', photo: 'wt-serve.jpg', cap: 'Writing orders carefully', pose: 'takeOrder', expr: 'neutral' },
        { at: 0.460, type: 'duties', duty: 2, kw: 'Serve food', photo: 'wt-order.jpg', cap: 'Bringing dishes to the table', pose: 'holdTray', expr: 'happy' },
        { at: 0.514, type: 'duties', duty: 3, kw: 'Wipe tables', photo: 'wt-table.jpg', cap: 'Clearing & wiping tables clean', pose: 'wipeTable', expr: 'happy' },
        { at: 0.626, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Fast &<br>polite', note: 'Stay calm and friendly even during busy rush hours.', photo: 'wt-order.jpg', cap: 'Polite during rush hours', pose: 'holdTray', expr: 'happy' },
        { at: 0.690, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Remember<br>orders', note: 'Keep track of every dish and table accurately.', photo: 'wt-serve.jpg', cap: 'Clear memory for orders', pose: 'takeOrder', expr: 'thinking' },
        { at: 0.754, type: 'focus', tag: 'QUALITIES & SKILLS', head: 'What it takes.', kw: 'Teamwork', note: 'Work smoothly with the kitchen and other staff.', photo: 'wt-team.jpg', cap: 'Teamwork with staff', pose: 'thumbsUp', expr: 'happy' },
        { at: 0.821, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'Extra<br>money', note: 'Good part-time income plus stronger communication.', photo: 'pocket-money.jpg', cap: 'Extra student income', pose: 'coin', expr: 'happy' },
        { at: 0.880, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'New<br>friends', note: 'Meet friendly teammates and learn together.', photo: 'wt-team.jpg', cap: 'Making friends at work', pose: 'wave', expr: 'happy' },
        { at: 0.935, type: 'focus', tag: 'BENEFITS', head: 'Why it helps.', kw: 'Handle<br>busy times', note: 'Useful experience staying calm under pressure.', photo: 'wt-table.jpg', cap: 'Ready for busy situations', pose: 'thumbsUp', expr: 'happy' }
      ],
      parts: buildParts([
        { text: "Hello everyone, my name is Huỳnh Trần Thùy Anh." },
        { text: "Today I want to share about my part-time job as a waitress in a small restaurant." },
        { text: "In this role, I welcome guests and serve food and drinks, mostly in the evenings and at weekends when the restaurant is busy." },
        { text: "It is an active job that keeps me moving rather than sitting all day." },
        { text: "My main duties include greeting guests at the door, giving them the menu," },
        { text: "taking their orders carefully, and bringing food and drinks to the table." },
        { text: "After guests leave, I also clear and wipe the tables so everything is clean and ready for the next customer." },
        { text: "To do this job well, I need to work fast, stay polite and calm even during rush hours, and remember orders clearly." },
        { text: "Good teamwork with the kitchen and other staff is also essential." },
        { text: "Finally, working as a waitress gives me extra money, better communication skills," },
        { text: "new friends at work, and useful experience in handling busy situations." }
      ])
    }
  };

  const SCENES = [
    {
      id: 'intro', el: 'sc-intro', start: 0, end: 10000, label: 'Introduction',
      speaker: { name: 'Group Presentation', role: '4 speakers · 4 jobs', accent: '#FF5A36' },
      shots: [{ at: 0 }],
      parts: [
        { at: 0, text: 'Welcome to our English speaking presentation on Student Part-Time Jobs.' },
        { at: 0.48, text: 'Four speakers, four real jobs: Dog Walker, Teaching Assistant, Product Consultant, and Waitress.' }
      ],
      nextCue: 'Nguyễn Minh Trí — Dog walker'
    },
    JOBS.tri,
    JOBS.khang,
    JOBS.phuong,
    JOBS.anh,
    {
      id: 'outro', el: 'sc-outro', start: 370000, end: 378000, label: 'Outro',
      speaker: { name: 'Thank You', role: 'Group Credits', accent: '#FF5A36' },
      shots: [{ at: 0 }],
      parts: [
        { at: 0, text: 'Thank you for watching and listening to our presentation!' },
        { at: 0.5, text: 'Created by Nguyễn Minh Trí, Nguyễn Phúc Khang, Trịnh Trúc Phương, and Huỳnh Trần Thùy Anh.' }
      ],
      nextCue: null
    }
  ];

  /* ---------- DOM helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clamp01 = v => clamp(v, 0, 1);
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
  const easeInOutCubic = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOutBack = x => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };
  const pad2 = n => String(Math.floor(n)).padStart(2, '0');
  const fmtTime = ms => `${pad2(ms / 60000)}:${pad2((ms / 1000) % 60)}`;

  const params = new URLSearchParams(location.search);
  const RENDER = params.get('render') === '1';
  if (RENDER) document.documentElement.classList.add('render');
  if (params.get('tele') === '0') document.documentElement.classList.add('no-tele');

  /* ---------- Hydrate 4 job scenes ---------- */
  function hydrateJobScene(job) {
    const root = document.getElementById(job.el);
    if (!root) return;
    const sp = job.speaker;
    const dutiesHtml = job.duties.map((d, i) =>
      `<li class="duty-item"><span class="duty-num">0${i + 1}</span><span class="duty-label">${d}</span></li>`
    ).join('');

    const shotsHtml = job.shots.map((sh, i) => {
      if (sh.type === 'title') {
        return `
          <div class="shot shot--title" data-shot="${i}">
            <div class="scene-head">
              <div class="kicker" data-r="0.02">${sh.kicker}</div>
              <h2 class="display" data-r="0.08">${sh.title}</h2>
              <p class="scene-sub" data-r="0.18">${sh.sub}</p>
            </div>
            <figure class="photo-card ph-a" data-pop="0.01">
              <img src="assets/photos/${sh.photo}" alt="${sh.cap}">
              <figcaption>${sh.cap}</figcaption>
            </figure>
            <div class="char char-a" data-char="${sp.id}" data-pose="${sh.pose}" data-expr="${sh.expr}" data-pop="0.02"></div>
            <div class="keyword kw-a" data-pop="0.04">${sh.kw}</div>
          </div>`;
      }
      if (sh.type === 'duties') {
        return `
          <div class="shot shot--duties" data-shot="${i}" data-duty="${sh.duty}">
            <div class="scene-head">
              <div class="section-pill"><i></i>02 · MAIN RESPONSIBILITIES</div>
              <h2 class="display">${job.dutiesTitle}</h2>
            </div>
            <ol class="duty-list">${dutiesHtml}</ol>
            <figure class="photo-card ph-a" data-pop="0.01">
              <img src="assets/photos/${sh.photo}" alt="${sh.cap}">
              <figcaption>${sh.cap}</figcaption>
            </figure>
            <div class="char char-a" data-char="${sp.id}" data-pose="${sh.pose}" data-expr="${sh.expr}" data-pop="0.02"></div>
            <div class="keyword kw-a" data-pop="0.04">${sh.kw}</div>
          </div>`;
      }
      return `
        <div class="shot shot--focus" data-shot="${i}">
          <div class="scene-head">
            <div class="section-pill"><i></i>${sh.tag}</div>
            <h2 class="display">${sh.head}</h2>
          </div>
          <div class="char char-a" data-char="${sp.id}" data-pose="${sh.pose}" data-expr="${sh.expr}" data-pop="0.02"></div>
          <h3 class="keyword kw-a" data-r="0.02">${sh.kw}</h3>
          <p class="shot-note" data-r="0.04">${sh.note}</p>
          <figure class="photo-card ph-a" data-pop="0.01">
            <img src="assets/photos/${sh.photo}" alt="${sh.cap}">
            <figcaption>${sh.cap}</figcaption>
          </figure>
        </div>`;
    }).join('');

    root.innerHTML = `<div class="speaker-chip" style="--hc:${sp.accent}"><i></i>SPEAKER ${sp.num} · ${sp.name.toUpperCase()}</div>${shotsHtml}`;
  }

  Object.values(JOBS).forEach(hydrateJobScene);

  /* ---------- Characters ---------- */
  function fallbackSvg(id, pose) {
    return `<svg viewBox="0 0 240 360" aria-hidden="true">
      <g fill="none" stroke="#14161A" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="120" cy="82" r="42" fill="#fff"/>
        <path d="M120 124 L120 250 M120 160 L80 ${pose === 'point' ? 140 : 205} M120 160 L160 205 M120 250 L88 330 M120 250 L152 330"/>
      </g></svg>`;
  }

  function injectChars() {
    $$('[data-char]').forEach(holder => {
      const id = holder.dataset.char;
      const pose = holder.dataset.pose || 'stand';
      const expr = holder.dataset.expr || 'happy';
      let svg = '';
      try {
        if (window.STICKMAN && typeof window.STICKMAN.svg === 'function') svg = window.STICKMAN.svg(id, pose, expr);
      } catch (e) { svg = ''; }
      holder.innerHTML = svg || fallbackSvg(id, pose);
    });
  }
  injectChars();

  /* ---------- Refs ---------- */
  const refs = {};
  let globalShotBase = 0;
  SCENES.forEach((sc, si) => {
    const root = document.getElementById(sc.el);
    const r = {
      root, scene: sc, index: si,
      reveals: $$('[data-r]', root).map(el => ({ el, at: parseFloat(el.dataset.r) || 0 })),
      pops: $$('[data-pop]', root).map(el => ({ el, at: parseFloat(el.dataset.pop) || 0 })),
      shots: $$('.shot', root).map(el => ({ el, shot: +el.dataset.shot, duty: el.dataset.duty !== undefined ? +el.dataset.duty : -1 })),
      shotBase: globalShotBase,
      chip: $('.speaker-chip', root)
    };
    globalShotBase += sc.shots.length;
    refs[sc.id] = r;
  });

  /* ---------- Subtitle / teleprompter bar ---------- */
  const subsEl = $('#subs');
  const subSpeaker = $('#sub-speaker');
  const subRole = $('#sub-role');
  const subLine = $('#sub-line');
  const subActive = $('#sub-active');
  const subNextLabel = $('#sub-next-label');
  const subNext = $('#sub-next');
  let subKey = '';
  let activeSceneIdx = -1;
  let lastAudioScene = -1;
  let lastAudioShot = '';
  let lastAudioDuty = '';

  function activePart(sc, p) {
    let idx = 0;
    for (let i = 0; i < sc.parts.length; i++) if (p >= sc.parts[i].at) idx = i;
    return idx;
  }

  function updateSubs(sc, idx, p) {
    const pi = activePart(sc, p);
    const key = `${idx}:${pi}`;
    if (key === subKey) return;
    subKey = key;
    const sp = sc.speaker;
    subsEl.style.setProperty('--hc', sp.accent);
    subSpeaker.textContent = sp.name;
    subRole.textContent = sp.role;
    subLine.textContent = `Cue ${pi + 1} of ${sc.parts.length}`;
    const text = sc.parts[pi].text;
    subActive.textContent = text;
    subActive.classList.toggle('long', text.length > 74);
    if (pi + 1 < sc.parts.length) {
      subNextLabel.textContent = 'UP NEXT';
      subNext.textContent = sc.parts[pi + 1].text;
    } else if (sc.nextCue) {
      subNextLabel.textContent = 'NEXT SCENE';
      subNext.textContent = sc.nextCue;
    } else if (sc.id === 'outro') {
      subNextLabel.textContent = 'END';
      subNext.textContent = 'Student Part-Time Jobs · Any questions?';
    } else {
      subNextLabel.textContent = 'NEXT SCENE';
      subNext.textContent = 'Thank you!';
    }
  }

  /* ---------- Animation helpers ---------- */
  function applyReveal(el, p, at, o = {}) {
    const k = easeOutCubic(clamp01((p - at) / (o.span ?? 0.06)));
    const y = (1 - k) * (o.y ?? 34);
    el.style.opacity = k.toFixed(3);
    el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
  }

  function applyPop(el, p, at, o = {}) {
    if (p <= at) {
      el.style.opacity = '0';
      el.style.transform = `translate3d(0, ${o.y ?? 26}px, 0) scale(${o.s0 ?? 0.9})`;
      return;
    }
    const t = clamp01((p - at) / (o.span ?? 0.055));
    const k = easeOutBack(t);
    const op = clamp01((p - at) / 0.016);
    const y = (1 - k) * (o.y ?? 26);
    el.style.opacity = op.toFixed(3);
    el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${lerp(o.s0 ?? 0.88, 1, k).toFixed(4)})`;
  }

  function shotInfo(sc, p) {
    let si = 0;
    for (let i = 0; i < sc.shots.length; i++) if (p >= sc.shots[i].at) si = i;
    const at = sc.shots[si].at;
    const nextAt = si + 1 < sc.shots.length ? sc.shots[si + 1].at : 1;
    const q = clamp01((p - at) / (nextAt - at));
    return { si, q };
  }

  /* ---------- Render one scene ---------- */
  function renderScene(r, p) {
    const sc = r.scene;
    const { si, q } = shotInfo(sc, p);

    if (r.shots.length) {
      r.shots.forEach((s, i) => {
        const isActive = i === si;
        s.el.classList.toggle('active', isActive);
        if (isActive && s.duty >= 0) {
          $$('.duty-item', s.el).forEach((item, di) => item.classList.toggle('on', di === s.duty));
        }
      });

      const activeShot = r.shots[si] && r.shots[si].el;
      if (activeShot) {
        const gShot = r.shotBase + si;
        const dir = gShot % 2 === 0 ? 1 : -1;
        const zk = easeInOutCubic(q);
        activeShot.style.transform = `scale(${lerp(1.012, 1.042, zk).toFixed(4)}) translate3d(${(dir * lerp(-4, 4, zk)).toFixed(2)}px, ${lerp(0, -2, zk).toFixed(2)}px, 0)`;
      }
      if (!RENDER && playing) {
        const shotKey = `${sc.id}:${si}`;
        if (shotKey !== lastAudioShot) {
          if (lastAudioShot && lastAudioShot.startsWith(sc.id + ':')) window.EXPLAINER_AUDIO?.onShotCut();
          lastAudioShot = shotKey;
        }
        const sh = sc.shots[si];
        if (sh && sh.type === 'duties') {
          const dutyKey = `${sc.id}:${sh.duty}`;
          if (dutyKey !== lastAudioDuty) {
            if (lastAudioDuty) window.EXPLAINER_AUDIO?.onDutyChange();
            lastAudioDuty = dutyKey;
          }
        }
      }
    }

    const local = el => (el.closest('.shot') ? q : p);
    for (const x of r.reveals) applyReveal(x.el, local(x.el), x.at);
    for (const x of r.pops) applyPop(x.el, local(x.el), x.at);

    if (r.chip) {
      r.chip.style.opacity = clamp01(p / 0.012).toFixed(3);
      r.chip.style.transform = `translateY(${((1 - easeOutCubic(clamp01(p / 0.02))) * 10).toFixed(2)}px)`;
    }
  }

  /* ---------- Scene resolver, curtain, master render ---------- */
  function sceneAt(ms) {
    for (const s of SCENES) if (ms < s.end) return s;
    return SCENES[SCENES.length - 1];
  }

  const curtainBars = $$('#curtain i');
  const BOUNDS = SCENES.slice(1).map(s => s.start);
  const WIPE_HALF = 340;

  function renderCurtain(ms) {
    let b = null;
    for (const x of BOUNDS) if (ms >= x - WIPE_HALF && ms <= x + WIPE_HALF) { b = x; break; }
    if (b === null) {
      curtainBars.forEach((bar, i) => { bar.style.transform = `translateY(${i % 2 ? 106 : -106}%)`; });
      return;
    }
    const q = (ms - (b - WIPE_HALF)) / (2 * WIPE_HALF);
    curtainBars.forEach((bar, i) => {
      let y;
      if (q < 0.5) {
        const k = easeInOutCubic(clamp01((q - i * 0.055) / 0.27));
        y = lerp(-106, 0, k);
      } else {
        const k = easeInOutCubic(clamp01((q - 0.5 - i * 0.055) / 0.27));
        y = lerp(0, 106, k);
      }
      bar.style.transform = `translateY(${y.toFixed(2)}%)`;
    });
  }

  function renderAt(ms) {
    ms = clamp(ms, 0, DUR);
    const sc = sceneAt(ms);
    const idx = SCENES.indexOf(sc);
    const p = clamp01((ms - sc.start) / (sc.end - sc.start));

    if (idx !== activeSceneIdx) {
      activeSceneIdx = idx;
      SCENES.forEach((s, i) => refs[s.id].root.classList.toggle('active', i === idx));
      if (!RENDER && playing && idx !== lastAudioScene) {
        if (lastAudioScene !== -1) window.EXPLAINER_AUDIO?.onSceneChange(sc.id);
        lastAudioScene = idx;
      }
    }
    renderScene(refs[sc.id], p);
    renderCurtain(ms);
    updateSubs(sc, idx, p);
    if (!RENDER) updateProgress(ms, idx);
    return ms;
  }

  /* ---------- Topbar progress (preview only) ---------- */
  const stage = $('#stage');
  const segWrap = $('#tb-progress');
  const segs = SCENES.map((s, i) => {
    const b = document.createElement('button');
    b.className = 'seg';
    b.type = 'button';
    b.title = `${i + 1}. ${s.label}`;
    b.innerHTML = '<span class="bar"><i></i></span>';
    b.addEventListener('click', () => { pendingNext = null; ended = false; seek(s.start); });
    segWrap.appendChild(b);
    return { btn: b, fill: $('i', b) };
  });
  const tcNow = $('#tc-now');

  function updateProgress(ms, idx) {
    segs.forEach((s, i) => {
      const sc = SCENES[i];
      let ratio = 0;
      if (ms >= sc.end) ratio = 1;
      else if (ms > sc.start) ratio = (ms - sc.start) / (sc.end - sc.start);
      s.fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      s.btn.classList.toggle('active', i === idx);
      s.btn.classList.toggle('done', ms >= sc.end);
    });
    tcNow.textContent = fmtTime(ms);
  }

  /* ---------- Player state ---------- */
  let t = 0;
  let playing = false;
  let loop = false;
  let hold = false;
  let pendingNext = null;
  let raf = 0;
  let lastNow = 0;
  let idleTimer = 0;
  let ended = false;

  const btnPlay = $('#btn-play');
  const lblPlay = $('#lbl-play');
  const icoPlay = $('#ico-play');
  const btnLoop = $('#btn-loop');
  const btnHold = $('#btn-hold');

  function syncButtons() {
    if (!icoPlay) return;
    icoPlay.setAttribute('href', playing ? '#i-pause' : '#i-play');
    lblPlay.textContent = pendingNext !== null
      ? (pendingNext >= DUR ? 'Replay' : 'Next scene')
      : (playing ? 'Pause' : (ended ? 'Replay' : 'Play'));
    if (btnLoop) btnLoop.classList.toggle('active', loop);
    if (btnHold) btnHold.classList.toggle('active', hold);
  }

  function seek(ms) {
    t = clamp(ms, 0, DUR);
    if (t < DUR) ended = false;
    if (pendingNext !== null && t < pendingNext - 0.5) pendingNext = null;
    renderAt(t);
    if (!RENDER) {
      const idx = SCENES.indexOf(sceneAt(t));
      updateProgress(t, idx);
      syncButtons();
    }
    return t;
  }

  function kickIdle() {
    if (RENDER) return;
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    if (playing) {
      idleTimer = setTimeout(() => {
        if (playing && !document.body.classList.contains('ui-hidden')) document.body.classList.add('idle');
      }, 2600);
    }
  }

  function play() {
    if (RENDER) return;
    if (pendingNext !== null) {
      t = pendingNext >= DUR ? 0 : pendingNext;
      pendingNext = null;
      ended = false;
      renderAt(t);
    } else if (ended || t >= DUR - 1) {
      t = 0;
      ended = false;
      renderAt(t);
    }
    playing = true;
    lastNow = performance.now();
    window.EXPLAINER_AUDIO?.unlock();
    window.EXPLAINER_AUDIO?.setPlaying(true);
    syncButtons();
    kickIdle();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    clearTimeout(idleTimer);
    document.body.classList.remove('idle');
    window.EXPLAINER_AUDIO?.setPlaying(false);
    syncButtons();
  }

  function togglePlay() {
    if (playing) pause();
    else play();
  }

  function tick(now) {
    if (!playing) return;
    const dt = Math.min(80, now - lastNow);
    lastNow = now;
    const prev = t;
    const next = t + dt;

    if (hold) {
      const sc = sceneAt(prev);
      if (next >= sc.end - 0.5) {
        t = renderAt(sc.end - 0.5);
        pendingNext = sc.end;
        if (sc.end >= DUR) ended = true;
        pause();
        return;
      }
    }

    if (next >= DUR) {
      if (loop) {
        t = renderAt(0);
      } else {
        t = renderAt(DUR);
        ended = true;
        pause();
        return;
      }
    } else {
      t = renderAt(next);
    }
    raf = requestAnimationFrame(tick);
  }

  function jumpScene(dir) {
    const idx = SCENES.indexOf(sceneAt(t));
    const target = clamp(idx + dir, 0, SCENES.length - 1);
    pendingNext = null;
    ended = false;
    seek(SCENES[target].start);
    kickIdle();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function toggleUiHidden() {
    document.body.classList.toggle('ui-hidden');
    if (document.body.classList.contains('ui-hidden')) document.body.classList.remove('idle');
    else kickIdle();
  }

  function fit() {
    if (RENDER) return;
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.setProperty('--scale', s.toFixed(6));
  }

  /* ---------- Bind preview controls ---------- */
  if (!RENDER) {
    $('#btn-restart').addEventListener('click', () => { pendingNext = null; ended = false; seek(0); kickIdle(); });
    $('#btn-prev').addEventListener('click', () => jumpScene(-1));
    $('#btn-next').addEventListener('click', () => jumpScene(1));
    btnPlay.addEventListener('click', togglePlay);
    btnLoop.addEventListener('click', () => { loop = !loop; syncButtons(); });
    btnHold.addEventListener('click', () => { hold = !hold; pendingNext = null; syncButtons(); });
    $('#btn-full').addEventListener('click', toggleFullscreen);
    $('#btn-hide').addEventListener('click', toggleUiHidden);

    const btnAudio = $('#btn-audio');
    const icoAudio = $('#ico-audio');
    function syncAudioBtn() {
      const muted = window.EXPLAINER_AUDIO?.isMuted() ?? false;
      if (icoAudio) icoAudio.setAttribute('href', muted ? '#i-muted' : '#i-audio');
      if (btnAudio) {
        btnAudio.classList.toggle('muted', muted);
        btnAudio.setAttribute('aria-pressed', String(!muted));
      }
    }
    if (btnAudio) {
      btnAudio.addEventListener('click', () => {
        window.EXPLAINER_AUDIO?.unlock();
        window.EXPLAINER_AUDIO?.setMuted(!(window.EXPLAINER_AUDIO?.isMuted() ?? false));
        syncAudioBtn();
      });
    }

    const btnStudio = $('#btn-studio');
    if (btnStudio) {
      btnStudio.addEventListener('click', () => {
        if (!window.VOICE_STUDIO) return;
        if (window.VOICE_STUDIO.isOpen()) window.VOICE_STUDIO.close();
        else window.VOICE_STUDIO.open();
        btnStudio.classList.toggle('active', window.VOICE_STUDIO.isOpen());
        btnStudio.setAttribute('aria-expanded', String(window.VOICE_STUDIO.isOpen()));
      });
    }

    addEventListener('keydown', e => {
      const k = e.key;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (k === 'ArrowRight') {
        if (e.shiftKey) { pendingNext = null; seek(t + 1000); kickIdle(); }
        else jumpScene(1);
      } else if (k === 'ArrowLeft') {
        if (e.shiftKey) { pendingNext = null; seek(t - 1000); kickIdle(); }
        else jumpScene(-1);
      } else if (k === 'r' || k === 'R') {
        pendingNext = null; ended = false; seek(0);
      } else if (k === 'l' || k === 'L') {
        loop = !loop; syncButtons();
      } else if (k === 'e' || k === 'E') {
        hold = !hold; pendingNext = null; syncButtons();
      } else if (k === 't' || k === 'T') {
        document.documentElement.classList.toggle('no-tele');
      } else if (k === 'h' || k === 'H') {
        toggleUiHidden();
      } else if (k === 'f' || k === 'F') {
        toggleFullscreen();
      } else if (/^[1-6]$/.test(k)) {
        const sc = SCENES[parseInt(k, 10) - 1];
        if (sc) { pendingNext = null; ended = false; seek(sc.start); }
      }
    });

    addEventListener('mousemove', kickIdle);
    addEventListener('pointerdown', kickIdle);
    addEventListener('resize', fit);
    addEventListener('fullscreenchange', fit);
  }

  /* ---------- Boot ---------- */
  if (RENDER) {
    window.__seek = ms => { t = renderAt(ms); return t; };
    window.__duration = DUR;
    window.__ready = false;

    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const images = $$('img');
    const imagesReady = Promise.all(images.map(img => {
      if (img.complete && img.naturalWidth) {
        if (img.decode) return img.decode().catch(() => {});
        return Promise.resolve();
      }
      return new Promise(res => {
        img.addEventListener('load', () => {
          if (img.decode) img.decode().then(res, res); else res();
        }, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    }));
    Promise.all([fontsReady, imagesReady]).then(() => {
      requestAnimationFrame(() => {
        renderAt(t);
        window.__ready = true;
      });
    });
    renderAt(0);
  } else {
    window.EXPLAINER_AUDIO?.init();
    window.VOICE_STUDIO?.init({ SCENES, SPEAKERS, seek, play, pause, renderAt });
    fit();
    renderAt(0);
    const startT = params.has('t') ? parseFloat(params.get('t')) : null;
    if (startT !== null && Number.isFinite(startT)) {
      seek(startT * 1000);
      syncButtons();
    } else if (params.get('record') === '1' || params.get('studio') === '1') {
      pause();
      seek(6500);
      window.VOICE_STUDIO?.open();
      $('#btn-studio')?.classList.add('active');
      $('#btn-studio')?.setAttribute('aria-expanded', 'true');
    } else {
      syncButtons();
      play();
    }
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => renderAt(t));
  }
})();
